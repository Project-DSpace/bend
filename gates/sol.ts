#!/usr/bin/env bun
// Added by this fork (not in upstream Bend): the gate of the Solidity writer.
//
// Shows that `bend x.bend -o x.sol --roots a,b` gives the answers of `bend
// x.bend -o x.mjs`. For one fixture (a .bend library and its cases file) it
// writes both outputs with this checkout's bend2/main.ts, loads the .mjs
// here and computes each case's answer, then writes a Foundry project with
// no dependency under the system temp folder and runs `forge test` in it.
// There, each case builds its arguments with the Solidity runtime (bend_mk0
// to bend_mk4, bend_mkn), calls the root, and walks the result with bend_tag
// and bend_fld at the positions <out>.sol.json gives. It needs bun and forge
// on PATH; forge fetches solc the first time, and nothing else is fetched.
//
//   bun gates/sol.ts              every fixture of tests/sol
//   bun gates/sol.ts --bend <file.bend> --roots <a,b> --cases <file.json>
//                                 one file, from anywhere
//   bun gates/sol.ts --same-js <list>
//                                 each line `<file.bend> <sha256>` (a third
//                                 word `js`: of -o x.js, else of -o x.mjs)
//   --keep                        leave the temp folder in place
//
// The last line is `PASS: n / n` and the exit code 0 only when every case
// ran and matched; else each failure is named, the last line is `FAIL: p /
// n` and the exit code is 1.
//
// A cases file is a JSON list of {"fn", "args", "expect", "depth"}: fn a
// root by its book name, args and expect values as the .mjs holds them (a
// number, true, false, {"$": "Tag", "field": value}), with {"$list": [..]}
// for a List. Without expect, the .mjs answer is the expectation; with it,
// the .mjs must give it too. "expect": {"$revert": true} says both sides
// fail: the .mjs throws one of the runtime's fail-stops and the Solidity
// reverts with the error that answers it. A case with "depth": n is a probe
// of recursion depth: there the Solidity may revert (the EVM stack holds
// 1024 slots), and a wrong answer still fails; the largest depth that gave
// the right answer is printed. A fixture the writer must refuse holds, in
// place of the list, {"refuse": <definition>, "roots": [..]}: the writer
// must stop with exit code 1 and a stderr line `sol: <definition>: <feature>
// is not supported`. refuse may be a list, where the feature lies in more
// than one definition and the writer may name any of them.
//
// A value's layout follows its type, and the .mjs shape names constructors,
// not types, and <out>.sol.json holds no type of a field or a parameter. So
// a constructor is looked up by name in every type of <out>.sol.json, among
// those with exactly the value's fields; none or more than one fails the
// case. In a type where no constructor has a field the value is the
// constructor's position; in any other type it is a pointer.

import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as url from "node:url";

import * as lib from "./_lib";

// Types
// =====

type Node = { $: string; [field: string]: Value | string };

type Value = number | boolean | Node;

type Ctor = { name: string; tag: number; fields: string[] };

type Meta = {
  library: string;
  roots: Record<string, { function: string; params: number }>;
  types: Record<string, { ctors: Ctor[] }>;
};

type Case = { fn: string; args: unknown[]; expect?: unknown; depth?: number };

type Refuse = { refuse: string[]; roots: string[] };

// what a case asks of the Solidity: the value, the value or a revert (a
// depth probe), or a revert with one error
type Want = { kind: "value"; value: Value }
  | { kind: "depth"; value: Value; depth: number }
  | { kind: "revert"; error: string };

// a case's Solidity: build lines, walk lines, and what each check reads
type Gen = {
  meta: Meta;
  pre: string[];
  post: string[];
  built: number;
  walked: number;
  checks: string[];
  weight: number;
};

type Row = {
  at: number;
  fn: string;
  call: string;
  want: Want;
  text: string[];
  checks: string[];
  weight: number;
};

type Seen = { status: string; reason: string };

type Depth = { name: string; fn: string; depth: number; ok: boolean };

type Fixture = {
  name: string;
  bend: string;
  cases: string;
  roots: string[] | null;
};

type Out = {
  pass: number;
  total: number;
  fails: string[];
  depths: Depth[];
  notes: string[];
};

type Opts = {
  bend: string | null;
  roots: string | null;
  cases: string | null;
  same: string | null;
  keep: boolean;
};

// Constants
// =========

const MAIN = path.join(lib.ROOT, "bend2", "main.ts");

const FIXTURES = path.join(lib.ROOT, "tests", "sol");

const FORMAT = "bend-sol/1";

const IDENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

// The JavaScript runtime's fail-stops (bend2/comp.ts: nat_chk, an empty
// match) and the Solidity error that answers each.
const ERRORS: [string, string][] = [
  ["bend: a Nat past the largest immediate 2^48-1", "BendNatTooLarge()"],
  ["bend: runtime fail-stop", "BendUnreachable()"],
];

const TOML = `[profile.default]
src = "src"
test = "test"
out = "out"
cache_path = "cache"
libs = []
solc_version = "0.8.30"
evm_version = "cancun"
optimizer = true
optimizer_runs = 200
via_ir = false
`;

const TEST_FILE = "Cases.t.sol";

// A contract's code may hold CODE_CAP bytes (EIP-170). The cases split into
// contracts by weight (one per value built, two per value checked, eight
// per case), a new contract past SPLIT; a case heavier than SPLIT has a
// contract of its own. The largest contract's size is printed after a run.
const CODE_CAP = 24576;

const SPLIT = 150;

// Solidity's memory below 0x80 is scratch space, the free pointer and the
// zero slot: nothing a contract allocates lies there, so no pointer does.
const HEAP = 128;

const BEND_TIME = 5 * 60 * 1000;

const FORGE_TIME = 15 * 60 * 1000;

const USAGE = `usage:
  bun gates/sol.ts [--keep]
  bun gates/sol.ts --bend <file.bend> --roots <a,b> --cases <file.json> [--keep]
  bun gates/sol.ts --same-js <list> [--keep]
`;

// Run
// ===

function bend(args: string[]): Promise<lib.Exec> {
  return lib.exec(process.execPath, [MAIN, ...args], undefined, BEND_TIME,
    { BEND_NO_TELEMETRY: "1" });
}

function sha256(file: string): string {
  return crypto.createHash("sha256").update(fs.readFileSync(file))
    .digest("hex");
}

function tail(text: string, n = 12): string {
  return text.trim().split("\n").slice(-n).join("\n");
}

function why(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

// Value
// =====

// A constructor's tag drops its namespace, as the .mjs spells it.
function js_tag(k: string): string {
  return k.slice(k.indexOf(":") + 1);
}

// A value of a cases file, or an answer of the .mjs, as the .mjs holds it:
// {"$list": [..]} becomes Con and Nil, and anything that is no number, no
// boolean and no constructor is refused.
function value_plain(v: unknown, at: string): Value {
  if (typeof v === "boolean") {
    return v;
  }
  if (typeof v === "number") {
    if (!Number.isSafeInteger(v) || v < 0) {
      throw new Error(at + ": " + String(v) + " is no Nat");
    }
    return v;
  }
  if (v === null || typeof v !== "object" || Array.isArray(v)) {
    throw new Error(at + ": " + (JSON.stringify(v) ?? typeof v)
      + " is no value (a number, true, false, {\"$\": ..} or {\"$list\": ..})");
  }
  const o = v as Record<string, unknown>;
  if ("$list" in o) {
    const items = o.$list;
    if (!Array.isArray(items) || Object.keys(o).length !== 1) {
      throw new Error(at + ": \"$list\" holds a list and stands alone");
    }
    let list: Value = { $: "Nil" };
    for (let i = items.length - 1; i >= 0; i -= 1) {
      list = { $: "Con",
        head: value_plain(items[i], at + "[" + String(i) + "]"), tail: list };
    }
    return list;
  }
  if (typeof o.$ !== "string") {
    throw new Error(at + ": an object without \"$\"");
  }
  const out: Node = { $: o.$ };
  for (const k of Object.keys(o)) {
    if (k === "$") {
      continue;
    }
    if (k.startsWith("$")) {
      throw new Error(at + ": " + k + " is no field");
    }
    out[k] = value_plain(o[k], at + "." + k);
  }
  return out;
}

function value_fields(v: Node): string[] {
  return Object.keys(v).filter((k) => k !== "$");
}

function value_same(a: Value, b: Value): boolean {
  if (typeof a !== "object" || typeof b !== "object") {
    return a === b;
  }
  const ka = value_fields(a).sort();
  const kb = value_fields(b).sort();
  return a.$ === b.$ && ka.length === kb.length && ka.every((k, i) =>
    k === kb[i] && value_same(a[k] as Value, b[k] as Value));
}

function value_show(v: Value): string {
  if (typeof v !== "object") {
    return String(v);
  }
  const items: string[] = [];
  let at: Value = v;
  while (typeof at === "object" && at.$ === "Con"
    && value_fields(at).sort().join() === "head,tail") {
    items.push(value_show(at.head as Value));
    at = at.tail as Value;
  }
  if (typeof at === "object" && at.$ === "Nil"
    && value_fields(at).length === 0) {
    return "[" + items.join(", ") + "]";
  }
  const fs = value_fields(v).map((k) => value_show(v[k] as Value));
  return v.$ + (fs.length === 0 ? "" : "{" + fs.join(", ") + "}");
}

// one line of printable text, for a message or a Solidity comment
function clip(text: string, n = 160): string {
  const s = text.replace(/[^\x20-\x7e]/g, "?");
  return s.length <= n ? s : s.slice(0, n - 3) + "...";
}

// Meta
// ====

function meta_read(file: string, sol: string): Meta {
  const bad = (what: string): never => {
    throw new Error(path.basename(file) + ": " + what);
  };
  let m: any;
  try {
    m = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    bad(why(e));
  }
  const obj = (x: unknown): boolean =>
    x !== null && typeof x === "object" && !Array.isArray(x);
  const nat = (x: unknown): boolean => Number.isSafeInteger(x)
    && (x as number) >= 0;
  if (!obj(m)) {
    bad("not an object");
  }
  if (m.format !== FORMAT) {
    bad("format is " + JSON.stringify(m.format) + ", not " + FORMAT);
  }
  if (typeof m.library !== "string" || !IDENT.test(m.library)) {
    bad("library is no identifier");
  }
  if (m.solidity_sha256 !== sha256(sol)) {
    bad("solidity_sha256 is not the sha256 of " + path.basename(sol));
  }
  if (!obj(m.roots) || !obj(m.types)) {
    bad("roots and types are objects");
  }
  for (const [k, r] of Object.entries<any>(m.roots)) {
    if (!obj(r) || typeof r.function !== "string" || !IDENT.test(r.function)
      || !nat(r.params)) {
      bad("root " + k + " holds no function name and parameter count");
    }
  }
  for (const [k, t] of Object.entries<any>(m.types)) {
    if (!obj(t) || !Array.isArray(t.ctors)) {
      bad("type " + k + " holds no ctors list");
    }
    for (const c of t.ctors) {
      if (!obj(c) || typeof c.name !== "string" || !nat(c.tag)
        || !Array.isArray(c.fields)
        || c.fields.some((f: unknown) => typeof f !== "string")
        || new Set(c.fields).size !== c.fields.length) {
        bad("type " + k + " holds a constructor without name, tag and fields");
      }
    }
    if (new Set(t.ctors.map((c: Ctor) => c.tag)).size !== t.ctors.length) {
      bad("type " + k + " holds one tag twice");
    }
  }
  return m as Meta;
}

// The type and constructor of a value: by the constructor's name, among
// the constructors with exactly the value's fields. boxed: the type holds
// a field somewhere, so its values are pointers.
function ctor_find(meta: Meta, v: Node): { ctor: Ctor; boxed: boolean } {
  const key = (fs: string[]): string => [...fs].sort().join(", ");
  const named = Object.entries(meta.types).flatMap(([type, t]) =>
    t.ctors.filter((c) => js_tag(c.name) === v.$).map((ctor) => ({ type,
      ctor, boxed: t.ctors.some((c) => c.fields.length > 0) })));
  const hits = named.filter((h) =>
    key(h.ctor.fields) === key(value_fields(v)));
  if (named.length === 0) {
    throw new Error("the constructor " + v.$ + " is in no type of the"
      + " .sol.json");
  }
  if (hits.length === 0) {
    throw new Error("the constructor " + v.$ + " has the fields {"
      + key(value_fields(v)) + "} in the value and " + named.map((h) => "{"
      + key(h.ctor.fields) + "} in " + h.type).join(", ")
      + " in the .sol.json");
  }
  if (hits.length > 1) {
    throw new Error("the constructor " + v.$ + " is ambiguous: the types "
      + hits.map((h) => h.type).join(" and ") + " both hold it with these"
      + " fields");
  }
  return hits[0];
}

// Cases
// =====

function cases_read(file: string): Case[] | Refuse {
  const bad = (what: string): never => {
    throw new Error(path.basename(file) + ": " + what);
  };
  const strs = (x: unknown): x is string[] => Array.isArray(x)
    && x.every((s) => typeof s === "string" && s !== "");
  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    bad(why(e));
  }
  if (Array.isArray(raw)) {
    raw.forEach((c, i) => {
      const at = "case " + String(i);
      if (c === null || typeof c !== "object" || Array.isArray(c)) {
        bad(at + " is no object");
      }
      const extra = Object.keys(c).filter((k) =>
        !["fn", "args", "expect", "depth"].includes(k));
      if (extra.length > 0) {
        bad(at + " holds the unknown key " + extra.join(", "));
      }
      if (typeof c.fn !== "string" || !Array.isArray(c.args)) {
        bad(at + " holds no fn name and args list");
      }
      if (c.depth !== undefined && !(Number.isSafeInteger(c.depth)
        && c.depth >= 0)) {
        bad(at + ": depth is no count");
      }
    });
    if (raw.length === 0) {
      bad("no case");
    }
    return raw as Case[];
  }
  if (raw === null || typeof raw !== "object" || !("refuse" in raw)) {
    bad("neither a list of cases nor {\"refuse\": ..}");
  }
  const r = raw as Record<string, unknown>;
  const extra = Object.keys(r).filter((k) => !["refuse", "roots"].includes(k));
  if (extra.length > 0) {
    bad("the unknown key " + extra.join(", "));
  }
  const refuse = typeof r.refuse === "string" ? [r.refuse] : r.refuse;
  const roots = r.roots ?? [];
  if (!strs(refuse) || refuse.length === 0 || !strs(roots)) {
    bad("refuse is a definition or a list of them, roots a list of names");
  }
  return { refuse: refuse as string[], roots: roots as string[] };
}

// What the case asks of the Solidity, from the .mjs: its answer (which an
// expect must equal), or the error of its fail-stop where the case says
// both sides fail. Any other outcome fails the case here.
function case_want(meta: Meta, defs: Record<string, unknown>,
  c: Case): { args: Value[]; want: Want } {
  const root = Object.hasOwn(meta.roots, c.fn) ? meta.roots[c.fn] : undefined;
  if (root === undefined) {
    throw new Error(c.fn + " is no root of the .sol.json");
  }
  const args = c.args.map((a, i) => value_plain(a, "args[" + String(i) + "]"));
  if (args.length !== root.params) {
    throw new Error(c.fn + " takes " + String(root.params)
      + " arguments in the .sol.json; the case gives " + String(args.length));
  }
  const f = Object.hasOwn(defs, c.fn) ? defs[c.fn] : undefined;
  if (typeof f !== "function") {
    throw new Error("the .mjs exports no " + c.fn);
  }
  const e = c.expect as Record<string, unknown> | null | undefined;
  const revert = e !== null && typeof e === "object" && "$revert" in e;
  if (revert && (e.$revert !== true || Object.keys(e).length !== 1
    || c.depth !== undefined)) {
    throw new Error("a case where both sides fail says \"expect\":"
      + " {\"$revert\": true} and holds no depth");
  }
  let got: unknown;
  let thrown: unknown;
  let threw = false;
  try {
    got = f(...structuredClone(args));
  } catch (x) {
    threw = true;
    thrown = x;
  }
  if (revert) {
    if (!threw) {
      throw new Error("the case says both sides fail; the .mjs answers "
        + clip(Bun.inspect(got)));
    }
    const hit = ERRORS.find(([text]) => thrown === text);
    if (hit === undefined) {
      throw new Error("the .mjs failed with " + clip(String(thrown))
        + ", which the runner pairs with no Solidity error");
    }
    return { args, want: { kind: "revert", error: hit[1] } };
  }
  if (threw) {
    throw new Error("the .mjs failed with " + clip(String(thrown))
      + "; a case where both sides fail says \"expect\": {\"$revert\": true}");
  }
  const value = value_plain(got, "the .mjs answer");
  if (c.expect !== undefined) {
    const told = value_plain(c.expect, "expect");
    if (!value_same(told, value)) {
      throw new Error("the cases file expects " + clip(value_show(told))
        + "; the .mjs answers " + clip(value_show(value)));
    }
  }
  return { args, want: c.depth === undefined ? { kind: "value", value }
    : { kind: "depth", value, depth: c.depth } };
}

// Sol
// ===

function sol_lit(v: number | boolean): string {
  return typeof v === "number" ? String(v) : v ? "1" : "0";
}

// Builds a value, fields first, and answers the expression that holds it:
// a literal, or the slot of v that took the pointer.
function sol_build(g: Gen, v: Value): string {
  g.weight += 1;
  if (typeof v !== "object") {
    return sol_lit(v);
  }
  const { ctor, boxed } = ctor_find(g.meta, v);
  if (!boxed) {
    return String(ctor.tag);
  }
  const L = g.meta.library;
  const fs = ctor.fields.map((f) => sol_build(g, v[f] as Value));
  const slot = "v[" + String(g.built++) + "]";
  if (fs.length <= 4) {
    g.pre.push(slot + " = " + L + ".bend_mk" + String(fs.length) + "("
      + [String(ctor.tag), ...fs].join(", ") + ");");
  } else {
    g.pre.push("{",
      "    uint256[] memory fs = new uint256[](" + String(fs.length) + ");",
      ...fs.map((f, i) => "    fs[" + String(i) + "] = " + f + ";"),
      "    " + slot + " = " + L + ".bend_mkn(" + String(ctor.tag) + ", fs);",
      "}");
  }
  return slot;
}

// Checks the word in expr against want. Each check that fails returns its
// own number (from 1), and g.checks holds what that check reads.
function sol_check(g: Gen, expr: string, want: Value, at: string): void {
  g.weight += 2;
  const miss = (what: string): string => {
    g.checks.push(at + " is not " + what);
    return "return " + String(g.checks.length) + ";";
  };
  if (typeof want !== "object") {
    g.post.push("if (" + expr + " != " + sol_lit(want) + ") "
      + miss(String(want)));
    return;
  }
  const { ctor, boxed } = ctor_find(g.meta, want);
  if (!boxed) {
    g.post.push("if (" + expr + " != " + String(ctor.tag) + ") "
      + miss(want.$));
    return;
  }
  // A position read as a pointer would read the tag from the words under
  // HEAP, which a fresh call holds as zeros: so a pointer is checked to be
  // one before its tag is read.
  const L = g.meta.library;
  const slot = "w[" + String(g.walked++) + "]";
  g.post.push(slot + " = " + expr + ";",
    "if (" + slot + " < " + String(HEAP) + ") " + miss("a pointer"),
    "if (" + L + ".bend_tag(" + slot + ") != " + String(ctor.tag) + ") "
      + miss("a " + want.$));
  ctor.fields.forEach((f, i) => sol_check(g, L + ".bend_fld(" + slot + ", "
    + String(i) + ")", want[f] as Value, at + "." + f));
}

// A case's two functions. case_<n> builds the arguments, calls the root and
// answers 0 when the result is the expectation, else the number of the
// check that failed; it reverts when the root does. test_c<n> calls it
// through a staticcall, so a revert is seen and not passed on, and reverts
// itself unless the outcome is the one the case asks for. A depth probe has
// test_d<n> too, which passes only on the right answer.
function sol_case(meta: Meta, at: number, c: Case, args: Value[],
  want: Want): Row {
  const g: Gen = { meta, pre: [], post: [], built: 0, walked: 0, checks: [],
    weight: 8 };
  const id = String(at);
  const xs = args.map((a) => sol_build(g, a));
  const call = meta.library + "." + meta.roots[c.fn].function + "("
    + xs.join(", ") + ")";
  const body = [...g.built === 0 ? []
    : ["uint256[] memory v = new uint256[](" + String(g.built) + ");"],
  ...g.pre];
  if (want.kind === "revert") {
    body.push("return " + call + ";");
  } else {
    sol_check(g, "r", want.value, "the result");
    body.push("uint256 r = " + call + ";", ...g.walked === 0 ? []
      : ["uint256[] memory w = new uint256[](" + String(g.walked) + ");"],
    ...g.post, "return 0;");
  }
  const run = "address(this).staticcall(abi.encodeWithSelector(this.case_"
    + id + ".selector));";
  const match = ["if (!ok) revert Reverted(" + id + ");",
    "if (out.length != 32) revert BadReturn(" + id + ");",
    "uint256 code = abi.decode(out, (uint256));",
    "if (code != 0) revert Mismatch(" + id + ", code);"];
  const tests: [string, string[]][] = want.kind === "revert"
    ? [["test_c" + id, ["(bool ok, bytes memory out) = " + run,
      "if (ok) revert Returned(" + id + ");",
      "if (keccak256(out) != keccak256(abi.encodePacked(bytes4(keccak256(\""
        + want.error + "\"))))) revert WrongRevert(" + id + ");"]]]
    : want.kind === "depth"
    ? [["test_c" + id, ["(bool ok, bytes memory out) = " + run,
      "if (!ok) return;", ...match.slice(1)]],
    ["test_d" + id, ["(bool ok, bytes memory out) = " + run, ...match]]]
    : [["test_c" + id, ["(bool ok, bytes memory out) = " + run, ...match]]];
  const said = c.fn + "(" + args.map(value_show).join(", ") + ")";
  const text = ["// " + clip(said + (want.kind === "revert"
    ? " reverts with " + want.error : " = " + value_show(want.value))),
  "function case_" + id + "() external pure returns (uint256) {",
  ...body.map((l) => "    " + l), "}", "",
  ...tests.flatMap(([name, ls]) => ["function " + name + "() external view {",
    ...ls.map((l) => "    " + l), "}", ""])];
  return { at, fn: c.fn, call: clip(said), want, text, checks: g.checks,
    weight: g.weight };
}

// The runner's reading of the runtime, checked once per fixture: bend_mk<n>
// answers a pointer into Solidity's memory (at HEAP or past it), bend_tag
// reads its position, bend_fld(p, i) reads its field i from 0, and nodes
// and Solidity's own arrays leave each other as they were.
function sol_probe(L: string): string[] {
  const is = (p: string, tag: number, fs: number[]): string => [p + " < "
    + String(HEAP), L + ".bend_tag(" + p + ") != " + String(tag),
  ...fs.map((f, i) => L + ".bend_fld(" + p + ", " + String(i) + ") != "
    + String(f))].join(" || ");
  return ["contract Probe {",
    "    function test_layout() external pure {",
    "        uint256 a = " + L + ".bend_mk0(3);",
    "        if (" + is("a", 3, []) + ") revert Layout(1);",
    "        uint256 b = " + L + ".bend_mk1(4, 11);",
    "        if (" + is("b", 4, [11]) + ") revert Layout(2);",
    "        uint256 c = " + L + ".bend_mk2(5, 12, 13);",
    "        if (" + is("c", 5, [12, 13]) + ") revert Layout(3);",
    "        uint256 d = " + L + ".bend_mk3(6, 14, 15, 16);",
    "        if (" + is("d", 6, [14, 15, 16]) + ") revert Layout(4);",
    "        uint256 e = " + L + ".bend_mk4(7, 17, 18, 19, 20);",
    "        if (" + is("e", 7, [17, 18, 19, 20]) + ") revert Layout(5);",
    "        uint256[] memory fs = new uint256[](5);",
    "        fs[0] = 21;", "        fs[1] = 22;", "        fs[2] = 23;",
    "        fs[3] = 24;", "        fs[4] = 25;",
    "        uint256 f = " + L + ".bend_mkn(8, fs);",
    "        if (" + is("f", 8, [21, 22, 23, 24, 25]) + ") revert Layout(6);",
    "        if (" + is("a", 3, []) + " || " + is("c", 5, [12, 13])
      + ") revert Layout(7);",
    "        if (fs.length != 5 || fs[0] != 21 || fs[4] != 25)"
      + " revert Layout(8);",
    "    }", "}", ""];
}

function sol_split(rows: Row[]): Row[][] {
  const groups: Row[][] = [];
  let weight = 0;
  for (const row of rows) {
    if (groups.length === 0 || weight + row.weight > SPLIT) {
      groups.push([]);
      weight = 0;
    }
    groups[groups.length - 1].push(row);
    weight += row.weight;
  }
  return groups;
}

function sol_file(meta: Meta, sol: string, groups: Row[][]): string {
  return ["// SPDX-License-Identifier: Apache-2.0",
    "pragma solidity ^0.8.20;", "",
    "import \"../src/" + path.basename(sol) + "\";", "",
    "error Reverted(uint256 id);", "error Returned(uint256 id);",
    "error WrongRevert(uint256 id);", "error BadReturn(uint256 id);",
    "error Mismatch(uint256 id, uint256 check);",
    "error Layout(uint256 check);", "", ...sol_probe(meta.library),
    ...groups.flatMap((rows, i) => ["contract T" + String(i) + " {",
      ...rows.flatMap((r) => r.text).map((l) => l === "" ? "" : "    " + l),
      "}", ""])].join("\n");
}

// Forge
// =====

// Every test of the report by its name: forge prints one JSON object, a
// suite per contract, each with test_results by signature.
function forge_read(text: string): Map<string, Seen[]> | null {
  const docs = [text.trim(), ...text.split("\n").map((l) => l.trim())
    .filter((l) => l.startsWith("{"))];
  for (const doc of docs) {
    let json: unknown;
    try {
      json = JSON.parse(doc);
    } catch {
      continue;
    }
    const seen = new Map<string, Seen[]>();
    const walk = (x: unknown): void => {
      if (x === null || typeof x !== "object") {
        return;
      }
      if (Array.isArray(x)) {
        x.forEach(walk);
        return;
      }
      const rs = (x as Record<string, unknown>).test_results;
      if (rs === null || typeof rs !== "object" || Array.isArray(rs)) {
        Object.values(x as object).forEach(walk);
        return;
      }
      for (const [sig, r] of Object.entries(rs as Record<string, any>)) {
        const name = sig.replace(/\(.*$/, "");
        seen.set(name, [...seen.get(name) ?? [], { status: String(r?.status),
          reason: r?.reason == null ? "" : String(r.reason) }]);
      }
    };
    walk(json);
    if (seen.size > 0) {
      return seen;
    }
  }
  return null;
}

// The largest deployed size among the test contracts, from forge's
// artifacts; null when they are not where this forge is known to put them.
function forge_size(dir: string, count: number): number | null {
  try {
    return Math.max(...["Probe", ...Array.from({ length: count },
      (_, i) => "T" + String(i))].map((name) => {
      const art = JSON.parse(fs.readFileSync(path.join(dir, "out", TEST_FILE,
        name + ".json"), "utf8"));
      const hex = String(art.deployedBytecode.object).replace(/^0x/, "");
      if (hex === "" || /[^0-9a-fA-F]/.test(hex)) {
        throw new Error("no code");
      }
      return hex.length / 2;
    }));
  } catch {
    return null;
  }
}

// Runs the rows' tests and judges them. Throws, and so fails every case of
// the fixture, when forge gives no report, when the report holds a test the
// runner did not write, lacks one it wrote or holds one twice, when the
// count of case tests is not the count of cases written, when the runtime
// probe fails, or when forge's exit code and its report disagree.
async function forge_judge(fx: Fixture, dir: string, rows: Row[],
  groups: number, out: Out): Promise<void> {
  const got = await lib.exec("forge", ["test", "--root", dir, "--json"],
    undefined, FORGE_TIME, { FOUNDRY_PROFILE: "default" }, dir);
  if (got.code === 255 && /ENOENT/.test(got.err)) {
    throw new Error("forge is not on PATH");
  }
  const seen = forge_read(got.out);
  if (seen === null) {
    throw new Error("forge test gave no report (exit " + String(got.code)
      + "):\n" + tail(got.err + "\n" + got.out, 40));
  }
  const names = new Set(["test_layout", ...rows.flatMap((r) => ["test_c"
    + String(r.at), ...r.want.kind === "depth" ? ["test_d" + String(r.at)]
    : []])]);
  const extra = [...seen.keys()].filter((n) => !names.has(n));
  const lost = [...names].filter((n) => !seen.has(n));
  const twice = [...seen].filter(([, l]) => l.length !== 1).map(([n]) => n);
  const ran = [...seen.keys()].filter((n) => /^test_c\d+$/.test(n)).length;
  if (extra.length + lost.length + twice.length > 0 || ran !== rows.length) {
    throw new Error("forge ran " + String(ran) + " case tests and the runner"
      + " wrote " + String(rows.length) + (lost.length === 0 ? ""
      : "; not run: " + lost.join(", ")) + (extra.length === 0 ? ""
      : "; not written: " + extra.join(", ")) + (twice.length === 0 ? ""
      : "; run twice: " + twice.join(", ")) + "\n" + tail(got.err, 20));
  }
  const at = (name: string): Seen => seen.get(name)![0];
  const ok = (name: string): boolean => at(name).status === "Success";
  if (!ok("test_layout")) {
    throw new Error("the runtime does not answer as the runner reads it"
      + " (bend_mk0 to bend_mk4 and bend_mkn give a pointer at 0x80 or past"
      + " it, bend_tag its position, bend_fld(p, i) its field i from 0): "
      + at("test_layout").status + " " + at("test_layout").reason);
  }
  if ((got.code === 0) !== [...names].every(ok)) {
    throw new Error("forge's exit code " + String(got.code)
      + " and its report disagree");
  }
  for (const r of rows) {
    const t = at("test_c" + String(r.at));
    if (t.status === "Success") {
      out.pass += 1;
      if (r.want.kind === "depth") {
        out.depths.push({ name: fx.name, fn: r.fn, depth: r.want.depth,
          ok: ok("test_d" + String(r.at)) });
      }
      continue;
    }
    const m = /Mismatch\((\d+), (\d+)\)/.exec(t.reason);
    const read = m === null ? undefined : r.checks[Number(m[2]) - 1];
    out.fails.push(fx.name + " case " + String(r.at) + " " + r.call
      + ": forge says " + t.status + (t.reason === "" ? "" : " (" + clip(
      t.reason) + ")") + (read === undefined ? "" : ": " + clip(read)));
  }
  const size = forge_size(dir, groups);
  out.notes.push(String(groups + 1) + " test contracts, the largest "
    + (size === null ? "of a size not read" : String(size) + " bytes of the "
    + String(CODE_CAP) + " a contract may hold"));
}

// Fixture
// =======

// The writer must stop: exit code 1 and the line that names a definition.
function refuse_judge(spec: Refuse, got: lib.Exec): string {
  const line = got.err.split("\n").map((l) => l.replace(/\r$/, ""))
    .find((l) => spec.refuse.some((d) => l.startsWith("sol: " + d + ": ")
      && l.endsWith(" is not supported")));
  if (got.code !== 1 || line === undefined) {
    throw new Error("the writer must stop with exit code 1 and the line"
      + " `sol: <definition>: <feature> is not supported` for "
      + spec.refuse.join(" or ") + "; it gave exit code " + String(got.code)
      + " and:\n" + tail(got.err));
  }
  return line;
}

// One fixture. A failure of the whole fixture (an output not written, a
// file not read, forge's report not usable) fails all of its cases.
async function fixture_run(fx: Fixture, tmp: string): Promise<Out> {
  const out: Out = { pass: 0, total: 1, fails: [], depths: [], notes: [] };
  try {
    const spec = cases_read(fx.cases);
    out.total = Array.isArray(spec) ? spec.length : 1;
    const dir = path.join(tmp, fx.name);
    fs.mkdirSync(path.join(dir, "src"), { recursive: true });
    fs.mkdirSync(path.join(dir, "test"), { recursive: true });
    const mjs = path.join(dir, fx.name + ".mjs");
    const sol = path.join(dir, "src", fx.name + ".sol");
    const js = await bend([fx.bend, "-o", mjs]);
    if (js.code !== 0 || !fs.existsSync(mjs)) {
      throw new Error("-o " + path.basename(mjs) + " failed (exit code "
        + String(js.code) + "):\n" + tail(js.err));
    }
    const roots = fx.roots ?? (Array.isArray(spec)
      ? [...new Set(spec.map((c) => c.fn))] : spec.roots);
    if (roots.length === 0) {
      throw new Error("no roots: give --roots, or \"roots\" beside"
        + " \"refuse\"");
    }
    const so = await bend([fx.bend, "-o", sol, "--roots", roots.join(",")]);
    if (!Array.isArray(spec)) {
      out.notes.push(clip(refuse_judge(spec, so)));
      out.pass = 1;
      return out;
    }
    if (so.code !== 0 || !fs.existsSync(sol)
      || !fs.existsSync(sol + ".json")) {
      throw new Error("-o " + path.basename(sol) + " --roots "
        + roots.join(",") + " failed (exit code " + String(so.code) + "):\n"
        + tail(so.err));
    }
    const meta = meta_read(sol + ".json", sol);
    const defs = (await import(url.pathToFileURL(mjs).href)).default as
      Record<string, unknown>;
    const rows: Row[] = [];
    spec.forEach((c, i) => {
      try {
        const { args, want } = case_want(meta, defs, c);
        rows.push(sol_case(meta, i, c, args, want));
      } catch (e) {
        out.fails.push(fx.name + " case " + String(i) + " " + c.fn + ": "
          + why(e));
      }
    });
    if (rows.length > 0) {
      const groups = sol_split(rows);
      fs.writeFileSync(path.join(dir, "foundry.toml"), TOML);
      fs.writeFileSync(path.join(dir, "test", TEST_FILE),
        sol_file(meta, sol, groups));
      await forge_judge(fx, dir, rows, groups.length, out);
    }
  } catch (e) {
    out.pass = 0;
    out.depths = [];
    out.fails.push(fx.name + ": " + why(e));
  }
  return out;
}

function fixture_of(bend_file: string, cases: string,
  roots: string[] | null): Fixture {
  return { name: path.basename(bend_file, ".bend").replace(/[^A-Za-z0-9_]/g,
    "_"), bend: path.resolve(bend_file), cases: path.resolve(cases), roots };
}

// Every .bend of tests/sol with its .cases.json; either without the other
// is a failure of its own.
function fixture_list(): [Fixture[], string[]] {
  const all = fs.existsSync(FIXTURES) ? fs.readdirSync(FIXTURES).sort() : [];
  const bends = all.filter((f) => f.endsWith(".bend"));
  const cases = all.filter((f) => f.endsWith(".cases.json"));
  const lone = [...bends.filter((f) => !cases.includes(f.slice(0, -5)
    + ".cases.json")).map((f) => f + ": no cases file"),
  ...cases.filter((f) => !bends.includes(f.slice(0, -11) + ".bend"))
    .map((f) => f + ": no .bend file")];
  return [bends.filter((f) => cases.includes(f.slice(0, -5) + ".cases.json"))
    .map((f) => fixture_of(path.join(FIXTURES, f), path.join(FIXTURES,
      f.slice(0, -5) + ".cases.json"), null)), lone];
}

// SameJs
// ======

// One line of the list: the file builds, and the bytes of -o x.mjs (or of
// -o x.js, when the line ends in the word js) have the sha256 it holds. A
// path that is not absolute is read from the working directory, else from
// this checkout, else from the list's folder.
async function same_line(row: string, at: number, list: string,
  tmp: string): Promise<string | null> {
  const words = row.split(/\s+/);
  const kind = words.length > 2 && /^m?js$/.test(words[words.length - 1])
    ? words.pop() as string : "mjs";
  const sha = (words.pop() ?? "").toLowerCase();
  const name = words.join(" ");
  if (!/^[0-9a-f]{64}$/.test(sha) || name === "") {
    return clip(row) + ": not `<path to a .bend file> <sha256>` (and `js`)";
  }
  const file = [process.cwd(), lib.ROOT, path.dirname(path.resolve(list))]
    .map((d) => path.resolve(d, name)).find((f) => fs.existsSync(f));
  if (file === undefined) {
    return name + ": no such file";
  }
  const to = path.join(tmp, "same_" + String(at) + "." + kind);
  const got = await bend([file, "-o", to]);
  if (got.code !== 0 || !fs.existsSync(to)) {
    return name + ": -o x." + kind + " failed (exit code " + String(got.code)
      + "): " + clip(tail(got.err, 3));
  }
  const have = sha256(to);
  return have === sha ? null : name + ": -o x." + kind + " has the sha256 "
    + have + "; the list holds " + sha;
}

async function same_run(list: string, tmp: string): Promise<Out> {
  if (!fs.existsSync(list)) {
    return { pass: 0, total: 1, fails: [list + ": no such list"], depths: [],
      notes: [] };
  }
  const rows = fs.readFileSync(list, "utf8").split("\n").map((l) => l.trim())
    .filter((l) => l !== "" && !l.startsWith("#"));
  const out: Out = { pass: 0, total: rows.length, fails: [], depths: [],
    notes: [] };
  let next = 0;
  const work = async (): Promise<void> => {
    for (let i = next++; i < rows.length; i = next++) {
      const bad = await same_line(rows[i], i, list, tmp);
      if (bad === null) {
        out.pass += 1;
      } else {
        out.fails.push(bad);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(8,
    os.cpus().length)) }, work));
  out.fails.sort();
  return out;
}

// Main
// ====

function usage(msg: string): never {
  process.stderr.write("gates/sol.ts: " + msg + "\n" + USAGE);
  process.exit(1);
}

function opts_read(argv: string[]): Opts {
  const o: Opts = { bend: null, roots: null, cases: null, same: null,
    keep: false };
  const keys = new Map<string, "bend" | "roots" | "cases" | "same">([
    ["--bend", "bend"], ["--roots", "roots"], ["--cases", "cases"],
    ["--same-js", "same"]]);
  for (let i = 0; i < argv.length; i += 1) {
    const key = keys.get(argv[i]);
    if (argv[i] === "--keep") {
      o.keep = true;
    } else if (key === undefined) {
      usage("unknown argument " + argv[i]);
    } else if (argv[i + 1] === undefined || o[key] !== null) {
      usage(argv[i] + " takes one value, once");
    } else {
      i += 1;
      o[key] = argv[i];
    }
  }
  const one = [o.bend, o.roots, o.cases].filter((x) => x !== null).length;
  if (one !== 0 && one !== 3) {
    usage("--bend, --roots and --cases go together");
  }
  if (o.same !== null && one !== 0) {
    usage("--same-js stands alone");
  }
  return o;
}

function depth_say(depths: Depth[]): void {
  const fns = [...new Set(depths.map((d) => d.name + " " + d.fn))];
  for (const fn of fns) {
    console.log("depth " + fn + ": " + depths.filter((d) => d.name + " "
      + d.fn === fn).sort((a, b) => a.depth - b.depth).map((d) =>
      String(d.depth) + (d.ok ? " right" : " reverted")).join(", "));
  }
  const best = Math.max(-1, ...depths.filter((d) => d.ok).map((d) =>
    d.depth));
  if (depths.length > 0) {
    console.log("largest recursion depth that passed: " + (best < 0 ? "none"
      : String(best)));
  }
}

// PASS: n / n only when every case passed, there is a case, and nothing
// failed; anything else is FAIL and exit code 1.
function verdict(outs: Out[]): never {
  const pass = outs.reduce((n, o) => n + o.pass, 0);
  const total = outs.reduce((n, o) => n + o.total, 0);
  const fails = outs.flatMap((o) => o.fails);
  for (const f of fails) {
    console.log("FAIL " + f);
  }
  depth_say(outs.flatMap((o) => o.depths));
  const ok = total > 0 && pass === total && fails.length === 0;
  console.log((ok ? "PASS: " : "FAIL: ") + String(pass) + " / "
    + String(total));
  process.exit(ok ? 0 : 1);
}

if (import.meta.main) {
  const opts = opts_read(process.argv.slice(2));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bend-sol-"));
  const outs: Out[] = [];
  try {
    if (opts.same !== null) {
      outs.push(await same_run(opts.same, tmp));
    } else {
      const [fixtures, lone] = opts.bend === null ? fixture_list()
        : [[fixture_of(opts.bend, opts.cases as string,
          (opts.roots as string).split(",").filter((r) => r !== ""))], []];
      for (const what of lone) {
        outs.push({ pass: 0, total: 1, fails: [what], depths: [],
          notes: [] });
      }
      for (const fx of fixtures) {
        const out = await fixture_run(fx, tmp);
        console.log(fx.name + ": " + String(out.pass) + " / "
          + String(out.total));
        for (const note of out.notes) {
          console.log("  " + note);
        }
        outs.push(out);
      }
    }
  } finally {
    if (opts.keep) {
      console.log("kept " + tmp);
    } else {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
  verdict(outs);
}
