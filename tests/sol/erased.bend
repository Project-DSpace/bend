# Covers what is erased, and a value whose type the description file
# cannot name. Tag has an erased field before its two live fields: a Tag
# holds the live fields only, so v is field 0 and w is field 1 in both
# outputs. second has a type parameter A that is erased: the compiled
# function takes two arguments, and the description gives a null type for
# each and for the result. second_colour calls it with a type. keep has a
# type parameter that is not erased: its caller hands over a word that
# nothing reads. total, bump_all, first and count_true work on lists whose
# elements are Nats and Bools, which are plain words under the null type of
# a list's element. count_true is a loop that also calls itself where the
# call is not its last step.
import Base

type Colour is Data:
  Red{}
  Green{}
  Blue{}

type Tagged is Data:
  Tag{-n: Nat, v: Nat, w: Colour}

def retag(t: Tagged) -> Tagged:
  match t:
    case Tag{n, v, w}:
      Tag{n, Nat.add(v, 1n), w}

def second(-A: Data, x: A, y: A) -> A:
  y

def second_colour(a: Colour, b: Colour) -> Colour:
  second(Colour, a, b)

def keep(T: Data, x: T) -> T:
  x

def keep_colour(c: Colour) -> Colour:
  keep(Colour, c)

def total(xs: List<Nat>, acc: Nat) -> Nat:
  match xs:
    case Nil{}:
      acc
    case Con{h, t}:
      total(t, Nat.add(acc, h))

def bump_all(xs: List<Nat>) -> List<Nat>:
  match xs:
    case Nil{}:
      Nil{}
    case Con{h, t}:
      Nat.add(h, 1n) <> bump_all(t)

def first(xs: List<Nat>) -> Maybe<Nat>:
  match xs:
    case Nil{}:
      None{}
    case Con{h, t}:
      Some{h}

def count_true(xs: List<Bool>) -> Nat:
  match xs:
    case Nil{}:
      0n
    case Con{True{}, t}:
      1n+count_true(t)
    case Con{False{}, t}:
      count_true(t)

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
