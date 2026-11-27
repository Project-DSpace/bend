# Covers a match's last arm, which the JavaScript writer leaves as a bare
# `else`. Colour has five constructors and none has a field. Each match
# below is written in an order that is not the type's order: rank and next
# give every constructor its own arm, warm ends in a `_` default, and calm
# ends in a default that binds the value. The cases call each root with
# every constructor, so the first, a middle and the last constructor of the
# type each reach a first arm, a middle arm and the last arm.
import Base

type Colour is Data:
  Red{}
  Orange{}
  Yellow{}
  Green{}
  Blue{}

def rank(c: Colour) -> Nat:
  match c:
    case Yellow{}:
      3n
    case Blue{}:
      5n
    case Red{}:
      1n
    case Green{}:
      4n
    case Orange{}:
      2n

def next(c: Colour) -> Colour:
  match c:
    case Blue{}:
      Red{}
    case Green{}:
      Blue{}
    case Yellow{}:
      Green{}
    case Orange{}:
      Yellow{}
    case Red{}:
      Orange{}

def warm(c: Colour) -> Bool:
  match c:
    case Yellow{}:
      True{}
    case Red{}:
      True{}
    case Orange{}:
      True{}
    case _:
      False{}

def calm(c: Colour) -> Colour:
  match c:
    case Orange{}:
      Green{}
    case Red{}:
      Blue{}
    case other:
      other

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
