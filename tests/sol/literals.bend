# Covers Nat literals. A literal up to 256n is a chain of successors over
# zero, which each writer folds into one number. A literal past 256n is
# U32.to_nat of a word, which each writer writes as the number too; the
# largest is 4294967295n. A successor over a sum (near, three_up) joins the
# check of the sum, and a successor over a large literal (past) is a number.
# The cases call each root at 0, at the last argument whose result fits
# 2^48-1, and one past it, where the JavaScript throws and the Solidity must
# revert with BendNatTooLarge().
import Base

def far(n: Nat) -> Nat:
  Nat.add(n, 1000n)

def near(n: Nat) -> Nat:
  2n+Nat.add(n, 200n)

def last_small(n: Nat) -> Nat:
  Nat.add(n, 256n)

def first_large(n: Nat) -> Nat:
  Nat.add(n, 257n)

def largest(n: Nat) -> Nat:
  Nat.add(n, 4294967295n)

def three_up(n: Nat) -> Nat:
  3n+n

def past(n: Nat) -> Nat:
  Nat.add(n, 2n+1000n)

def scale(n: Nat) -> Nat:
  Nat.mul(n, 65536n)

def cap(n: Nat) -> Nat:
  Nat.min(n, 70000n)

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
