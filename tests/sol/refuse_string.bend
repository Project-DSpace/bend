# Covers a string reached through a helper. size, the root, takes a Colour
# and gives a Nat: no string is in its type or its body. letters holds the
# string literals and hands each to String.length. The Solidity writer must
# stop with exit code 1 and name letters (or String.length, the Base
# definition that takes the string), never size. The JavaScript writer
# accepts this file.
import Base

type Colour is Data:
  Red{}
  Green{}
  Blue{}

def letters(c: Colour) -> Nat:
  match c:
    case Red{}:
      String.length("red")
    case Green{}:
      String.length("green")
    case Blue{}:
      String.length("blue")

def size(c: Colour) -> Nat:
  letters(c)

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
