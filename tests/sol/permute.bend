# Covers a loop whose call of itself hands its parameters on in another
# order. Each definition is a loop: its last step is a call of itself. turn
# swaps its two Nats at every step and spin moves three Colours round. walk
# gives the old second value as the new first value and their sum as the
# new second value. deal swaps two lists and puts an element on one of
# them. A loop that wrote a parameter and then read it for another
# parameter of the same step would give a wrong answer in each of them.
import Base

type Colour is Data:
  Red{}
  Green{}
  Blue{}

def turn(n: Nat, a: Nat, b: Nat) -> Nat:
  match n:
    case 0n:
      a
    case 1n+p:
      turn(p, b, a)

def spin(n: Nat, a: Colour, b: Colour, c: Colour) -> Colour:
  match n:
    case 0n:
      a
    case 1n+p:
      spin(p, b, c, a)

def walk(n: Nat, a: Nat, +b: Nat) -> Nat:
  match n:
    case 0n:
      a
    case 1n+p:
      walk(p, b, Nat.add(a, b))

def deal(xs: List<Colour>, a: List<Colour>, b: List<Colour>) -> List<Colour> & List<Colour>:
  match xs:
    case Nil{}:
      (a, b)
    case Con{h, t}:
      deal(t, b, h <> a)

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
