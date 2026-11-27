# A small module that modules.bend imports: a type with a constructor
# without a field and a constructor with two fields, and two definitions
# over it. It is a fixture of its own too, with area and square as roots.
import Base

type Shape is Data:
  Dot{}
  Box{w: Nat, h: Nat}

def area(s: Shape) -> Nat:
  match s:
    case Dot{}:
      0n
    case Box{w, h}:
      Nat.mul(w, h)

def square(+n: Nat) -> Shape:
  Box{n, n}

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
