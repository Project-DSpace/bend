# Covers the two layouts side by side. List has a constructor without a
# field (Nil) and a constructor with fields (Con), so every List value is a
# pointer. Colour has no field in any constructor, so a Colour is its
# position in the type. Red is at position 0 and so is Nil: a writer that
# confuses the two layouts gives a wrong list for [Red]. Find is a second
# type with both kinds of constructor, and its field holds a Colour. The
# cases send lists of length 0, 1 and 40 in, and read lists, Nats, Colours
# and Finds back.
import Base

type Colour is Data:
  Red{}
  Green{}
  Blue{}

type Find is Data:
  Missing{}
  Found{colour: Colour}

def echo(xs: List<Colour>) -> List<Colour>:
  match xs:
    case Nil{}:
      Nil{}
    case Con{h, t}:
      h <> echo(t)

def flip_onto(xs: List<Colour>, acc: List<Colour>) -> List<Colour>:
  match xs:
    case Nil{}:
      acc
    case Con{h, t}:
      flip_onto(t, h <> acc)

def flip(xs: List<Colour>) -> List<Colour>:
  flip_onto(xs, Nil{})

def count(xs: List<Colour>) -> Nat:
  match xs:
    case Nil{}:
      0n
    case Con{h, t}:
      1n+count(t)

def first(xs: List<Colour>) -> Find:
  match xs:
    case Nil{}:
      Missing{}
    case Con{h, t}:
      Found{h}

def pick(found: Find, other: Colour) -> Colour:
  match found:
    case Missing{}:
      other
    case Found{c}:
      c

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
