# Covers a local: a value that a definition names with a let and then
# uses. square_sum and chain name a value and use it more than once, gap
# uses its local once, and alias names a parameter again. skip names a
# product and never uses it: neither writer computes it, so skip gives its
# argument back even where the product would pass 2^48-1. swap names a pair.
# both names two values in one let. steps names a value inside an arm of a
# loop.
import Base

def square_sum(a: Nat, b: Nat) -> Nat:
  +s = Nat.add(a, b)
  Nat.mul(s, s)

def gap(a: Nat, b: Nat) -> Nat:
  d = Nat.sub(a, b)
  Nat.add(d, 1n)

def chain(+a: Nat) -> Nat:
  +b = Nat.add(a, 1n)
  +c = Nat.mul(b, b)
  Nat.add(c, Nat.add(b, a))

def skip(+a: Nat) -> Nat:
  u = Nat.mul(a, a)
  a

def alias(a: Nat) -> Nat:
  b = a
  c = b
  c

def swap(a: Nat, b: Nat) -> Nat & Nat:
  t = {(b, a) : Nat & Nat}
  t

def both(x: Nat, y: Nat) -> Nat:
  a b = Nat.add(x, 1n) Nat.mul(y, 2n)
  Nat.sub(a, b)

def steps(n: Nat, +k: Nat) -> Nat:
  match n:
    case 0n:
      k
    case 1n+p:
      w = Nat.add(k, k)
      steps(p, Nat.sub(w, 1n))

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
