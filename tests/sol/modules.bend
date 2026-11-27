# Covers a second module. shapes.bend is imported under the alias Shapes,
# so the book names of its type, constructors and definitions carry a
# namespace (shapes:Shape, shapes:Dot, shapes:area), while the JavaScript
# module writes a constructor's tag without it (Dot). Mark, a type of this
# file, has a constructor Dot too: both are {"$": "Dot"} in JavaScript, but
# shapes:Dot is a pointer at position 0 of its type and Dot is position 1 of
# Mark. mark and unmark turn one into the other. shapes_area, a definition
# of this file, takes the same Solidity name as shapes:area once the colon
# is replaced, so one of the two gets a suffix. The roots are definitions
# of both files.
import Base
import ./shapes.bend as Shapes

type Mark is Data:
  Dash{}
  Dot{}

def twice(s: Shapes.Shape) -> Nat:
  Nat.double(Shapes.area(s))

def grow(s: Shapes.Shape) -> Shapes.Shape:
  match s:
    case Shapes.Dot{}:
      Shapes.Box{1n, 1n}
    case Shapes.Box{w, h}:
      Shapes.Box{1n+w, 1n+h}

def mark(s: Shapes.Shape) -> Mark:
  match s:
    case Shapes.Dot{}:
      Dot{}
    case Shapes.Box{w, h}:
      Dash{}

def unmark(m: Mark) -> Shapes.Shape:
  match m:
    case Dash{}:
      Shapes.square(2n)
    case Dot{}:
      Shapes.Dot{}

def shapes_area(n: Nat) -> Nat:
  Nat.add(n, 1n)

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
