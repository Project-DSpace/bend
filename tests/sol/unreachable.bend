# Covers a match with no arm that a call reaches. Positive(n) is Empty for
# 0n and Unit for any other Nat, so the parameter ok of before is evidence
# that n is not 0n, and the arm for 0n is closed by a match on ok with no
# case. Checked code cannot call before with 0n, but a caller outside Bend
# can: the JavaScript then throws "bend: runtime fail-stop" and the
# Solidity must revert with BendUnreachable(). before_base closes the arm
# with Empty.absurd of Base, a definition whose whole body is such a match.
# The cases give 0 for ok: the description file has a null type there, and
# no arm that returns reads it.
import Base

def Positive(n: Nat) -> Type:
  match n:
    case 0n:
      Empty
    case 1n+p:
      Unit

def before(n: Nat, ok: Positive(n)) -> Nat:
  match n:
    case 0n:
      match ok:
    case 1n+p:
      p

def before_base(n: Nat, ok: Positive(n)) -> Nat:
  match n:
    case 0n:
      Empty.absurd(Nat, ok)
    case 1n+p:
      p

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
