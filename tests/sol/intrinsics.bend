# Covers the Base definitions that each writer replaces with code of its
# own and that no other fixture calls. Nat.divmod and Nat.cmp build a
# constructor inside that code: a pair, which is a pointer, and a Cmp, which
# is a position. split and order give each back as it is; join opens the
# pair that rebuild hands to it; quotient and remainder reach Nat.divmod
# through Nat.div and Nat.mod of Base. least, most and clamp use Nat.min and
# Nat.max, twofold uses Nat.double, either and differ use Bool.or and
# Bool.xor. mixed gives results of such code to other such code, so each
# argument is first held in a local. all, no, unequal and at_least call
# Base definitions that stay ordinary code, and raise.to, a root whose
# name has a dot, calls Nat.pow. The cases divide by zero, divide the
# largest Nats a case can hold, and take twofold to the limit 2^48-1.
import Base

def split(a: Nat, b: Nat) -> Nat & Nat:
  Nat.divmod(a, b)

def join(qr: Nat & Nat, b: Nat) -> Nat:
  (q, r) = qr
  Nat.add(Nat.mul(q, b), r)

def rebuild(a: Nat, +b: Nat) -> Nat:
  join(Nat.divmod(a, b), b)

def quotient(a: Nat, b: Nat) -> Nat:
  Nat.div(a, b)

def remainder(a: Nat, b: Nat) -> Nat:
  Nat.mod(a, b)

def order(a: Nat, b: Nat) -> Cmp:
  Nat.cmp(a, b)

def least(a: Nat, b: Nat) -> Nat:
  Nat.min(a, b)

def most(a: Nat, b: Nat) -> Nat:
  Nat.max(a, b)

def clamp(n: Nat) -> Nat:
  Nat.max(Nat.min(n, 20n), 10n)

def twofold(n: Nat) -> Nat:
  Nat.double(n)

def either(a: Bool, b: Bool) -> Bool:
  Bool.or(a, b)

def differ(a: Bool, b: Bool) -> Bool:
  Bool.xor(a, b)

def mixed(+a: Nat, +b: Nat) -> Nat:
  Nat.max(Nat.min(Nat.add(a, 1n), Nat.double(b)), Nat.sub(a, b))

def all(a: Bool, b: Bool) -> Bool:
  Bool.and(a, b)

def no(a: Bool) -> Bool:
  Bool.not(a)

def unequal(a: Nat, b: Nat) -> Bool:
  Nat.is_ne(a, b)

def at_least(a: Nat, b: Nat) -> Bool:
  Nat.is_ge(a, b)

def raise.to(+a: Nat, b: Nat) -> Nat:
  Nat.pow(a, b)

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
