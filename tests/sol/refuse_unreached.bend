# Covers an unsupported feature that no root reaches. spare makes the
# partial application plus(n), a closure, and hands it to run, as helper
# does in refuse_closure.bend. total, the root, calls only plus, with both
# arguments. The Solidity writer must succeed and write total and plus:
# what no root reaches is not its concern.
import Base

def plus(a: Nat, b: Nat) -> Nat:
  Nat.add(a, b)

def run(f: Nat -> Nat, x: Nat) -> Nat:
  f(x)

def spare(n: Nat) -> Nat:
  run(plus(n), 2n)

def total(n: Nat) -> Nat:
  plus(n, 2n)

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
