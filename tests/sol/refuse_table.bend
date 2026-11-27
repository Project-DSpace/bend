# Covers a lookup table reached through a helper. Every arm of the Nat
# match in days is a constant Nat, so the JavaScript writer makes a table
# of the three numbers and reads it at the argument. The Solidity writer
# has no table: it must stop with exit code 1 and name days, never span,
# the root. The JavaScript writer accepts this file.
import Base

def days(m: Nat) -> Nat:
  match m:
    case 0n:
      31n
    case 1n:
      28n
    case 2n+k:
      30n

def span(m: Nat) -> Nat:
  days(m)

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
