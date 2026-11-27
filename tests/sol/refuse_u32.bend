# Covers a U32 reached through a helper. size, the root, takes a Nat and
# gives a Nat: no U32 is in its type or its body. wrap turns the Nat into a
# U32, adds one with U32.add, which wraps round at 2^32, and turns the sum
# back. The Solidity writer has no U32: it must stop with exit code 1 and
# name wrap, never size. The JavaScript writer accepts this file.
import Base

def wrap(n: Nat) -> Nat:
  U32.to_nat(U32.add(U32.from_nat(n), 1))

def size(n: Nat) -> Nat:
  wrap(n)

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
