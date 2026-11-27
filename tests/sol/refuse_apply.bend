# Covers a call of a closure. feed, the root, takes a function as its first
# parameter and calls it. No definition of this file makes a closure, so the
# refusal can only come from the call. The Solidity writer must stop with
# exit code 1 and name feed. The JavaScript writer accepts this file.
import Base

def feed(f: Nat -> Nat, x: Nat) -> Nat:
  f(x)

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
