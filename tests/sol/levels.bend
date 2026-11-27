# Covers a Nat match past its first level. grade has an arm for 0n, an arm
# for 1n and an arm 2n+p that binds what is left of the number, so the
# writers compare the number with 0 and with 1 and give the last arm the
# number less 2. rung has arms for 0n, 1n and 4n and a default that binds
# the whole number: the default also answers for 2 and 3. near_zero has
# constant arms and a Bool result. halve calls itself under 2n+p, and monus
# matches two Nats at once. far_arm has one arm, for 300n, and a default:
# both writers compare the number with each Nat from 0 to 299 on the way, a
# chain of 300 tests. No match here has only constant Nat arms: such a
# match is a lookup table in the JavaScript (see refuse_table.bend).
import Base

def grade(n: Nat) -> Nat:
  match n:
    case 0n:
      7n
    case 1n:
      9n
    case 2n+p:
      p

def rung(n: Nat) -> Nat:
  match n:
    case 0n:
      5n
    case 1n:
      3n
    case 4n:
      1n
    case other:
      Nat.add(other, 100n)

def near_zero(n: Nat) -> Bool:
  match n:
    case 0n:
      True{}
    case 1n:
      True{}
    case 2n+p:
      False{}

def halve(n: Nat) -> Nat:
  match n:
    case 0n:
      0n
    case 1n:
      0n
    case 2n+p:
      1n+halve(p)

def far_arm(n: Nat) -> Nat:
  match n:
    case 300n:
      7n
    case other:
      Nat.add(other, 1n)

def monus(a: Nat, b: Nat) -> Nat:
  match a b:
    case 0n _:
      0n
    case 1n+ap 0n:
      1n+ap
    case 1n+ap 1n+bp:
      monus(ap, bp)

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
