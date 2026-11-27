# Covers a default arm on a type whose values are pointers. Find has a
# constructor without a field and two constructors with fields, so a Find
# is a pointer, and a List is one too. known ends in a default that binds
# nothing. narrow and or_else end in a default that binds the whole value
# and gives it back, so the pointer itself goes on. count_of has two named
# arms before its default. leading has a pattern inside a pattern: a match
# on the head of the list, a Colour, with a default of its own. same has a
# default over two values at once. pick_at matches its middle parameter.
import Base

type Colour is Data:
  Red{}
  Green{}
  Blue{}

type Find is Data:
  Missing{}
  Found{colour: Colour}
  Many{first: Colour, count: Nat}

def known(f: Find) -> Bool:
  match f:
    case Missing{}:
      False{}
    case _:
      True{}

def narrow(f: Find) -> Find:
  match f:
    case Many{first, count}:
      Found{first}
    case other:
      other

def count_of(f: Find) -> Nat:
  match f:
    case Many{first, count}:
      count
    case Found{c}:
      1n
    case _:
      0n

def or_else(xs: List<Colour>, d: List<Colour>) -> List<Colour>:
  match xs:
    case Nil{}:
      d
    case other:
      other

def leading(xs: List<Colour>) -> Nat:
  match xs:
    case Nil{}:
      0n
    case Con{Red{}, rest}:
      1n+leading(rest)
    case Con{other, rest}:
      0n

def pick_at(a: Colour, f: Find, b: Colour) -> Colour:
  match f:
    case Missing{}:
      a
    case _:
      b

def same(a: Find, b: Find) -> Bool:
  match a b:
    case Missing{} Missing{}:
      True{}
    case Found{x} Found{y}:
      True{}
    case _ _:
      False{}

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
