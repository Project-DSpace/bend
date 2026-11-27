# Covers an unsupported feature that a root reaches only through a helper.
# total, the root, holds no closure: it only calls helper. helper makes the
# partial application plus(n), a closure, and hands it to run, which calls
# it. The Solidity writer must stop with exit code 1 and name a definition
# the closure passes through (helper, which makes it, or run, which takes
# it), never total. The JavaScript writer accepts this file.
import Base

def plus(a: Nat, b: Nat) -> Nat:
  Nat.add(a, b)

def run(f: Nat -> Nat, x: Nat) -> Nat:
  f(x)

def helper(n: Nat) -> Nat:
  run(plus(n), 2n)

def total(n: Nat) -> Nat:
  helper(n)

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
