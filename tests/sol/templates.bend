# Covers a template: a definition with ~ parameters, which the compiler
# copies once for each set of ~ arguments, with the arguments put in. bump
# and total call List.map and List.foldl of Base with a lambda as the ~
# argument; add_four calls twice, a template of this file. Each copy holds
# its lambda's body in place of a call, so no closure is left in it.
import Base

def bump(xs: List<Nat>) -> List<Nat>:
  List.map(~Nat, ~Nat, ~(x => Nat.add(x, 1n)), xs)

def total(xs: List<Nat>) -> Nat:
  List.foldl(~&1, ~Nat, ~Nat, ~(s => x => Nat.add(s, x)), xs, 0n)

def twice(~f: Nat -> Nat, x: Nat) -> Nat:
  f(f(x))

def add_four(n: Nat) -> Nat:
  twice(~(x => Nat.add(x, 2n)), n)

def add_six(n: Nat) -> Nat:
  twice(~(x => Nat.add(x, 3n)), n)

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
