# Covers code of the Base library that works on lists, options, pairs and
# Bools: definitions that this fork's writers did not write the source of.
# Each root hands its arguments to one Base definition. The list
# definitions match a list and a Nat at once (get, set, take, drop), two
# lists at once (zip), or build lists of lists (concat). evens, sum and
# sort call templates with a lambda; List.sort is a merge sort of several
# definitions that pass a triple of lists round a loop. The description
# file has a null type for a list's element, so the cases use lists of
# Nats, of Bools, of Colours, of pairs and of lists.
import Base

type Colour is Data:
  Red{}
  Green{}
  Blue{}

def length(xs: List<Colour>) -> Nat:
  List.length(&1, Colour, xs)

def append(xs: List<Nat>, ys: List<Nat>) -> List<Nat>:
  List.append(&1, Nat, xs, ys)

def concat(xss: List<List<Nat>>) -> List<Nat>:
  List.concat(&1, Nat, xss)

def reverse(xs: List<Nat>) -> List<Nat>:
  List.reverse(&1, Nat, xs)

def head(xs: List<Nat>) -> Maybe<Nat>:
  List.head(&1, Nat, xs)

def tail(xs: List<Nat>) -> List<Nat>:
  List.tail(&1, Nat, xs)

def last(xs: List<Nat>) -> Maybe<Nat>:
  List.last(&1, Nat, xs)

def get(xs: List<Nat>, n: Nat) -> Maybe<Nat>:
  List.get(&1, Nat, xs, n)

def set(xs: List<Nat>, n: Nat, x: Nat) -> List<Nat>:
  List.set(&1, Nat, xs, n, x)

def take(xs: List<Nat>, n: Nat) -> List<Nat>:
  List.take(&1, Nat, xs, n)

def drop(xs: List<Nat>, n: Nat) -> List<Nat>:
  List.drop(&1, Nat, xs, n)

def zip(xs: List<Nat>, ys: List<Bool>) -> List<(Nat & Bool)>:
  List.zip(&1, Nat, &1, Bool, xs, ys)

def range(n: Nat) -> List<&2, Nat>:
  List.range(n)

def replicate(n: Nat, c: Colour) -> List<&2, Colour>:
  List.replicate(Colour, n, c)

def evens(xs: List<&2, Nat>) -> List<&2, Nat>:
  List.filter(~Nat, ~(x => Nat.is_eq(Nat.mod(x, 2n), 0n)), xs)

def sum(xs: List<Nat>) -> Nat:
  List.foldr(~&1, ~Nat, ~Nat, ~(x => acc => Nat.add(x, acc)), xs, 0n)

def sort(xs: List<&2, Nat>) -> List<&2, Nat>:
  List.sort(~Nat, ~(a => b => Nat.is_le(a, b)), xs)

def or_else(m: Maybe<Nat>, d: Nat) -> Nat:
  Maybe.default(&1, Nat, m, d)

def first_some(m: Maybe<Nat>, n: Maybe<Nat>) -> Maybe<Nat>:
  Maybe.or(&1, Nat, m, n)

def carry(a: Bool, b: Bool, c: Bool) -> Bool & Bool:
  Bool.full_add(a, b, c)

def bool_order(a: Bool, b: Bool) -> Cmp:
  Bool.cmp(a, b)

def pick(c: Bool, a: Nat, b: Nat) -> Nat:
  Bool.pick(Nat, c, a, b)

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
