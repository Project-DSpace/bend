# Covers a Nat at the limit. The JavaScript runtime's nat_chk stops at
# 2^48-1 (281474976710655): a sum, a successor or a product past it throws
# "bend: a Nat past the largest immediate 2^48-1". The cases send 2^48-2 to
# bump and step and read 2^48-1 back, then send 2^48-1, where the JavaScript
# throws and the Solidity must revert with BendNatTooLarge(). twice and
# times reach the limit from both sides the same way. minus stops at zero,
# and under compares the two largest Nats.
import Base

def bump(n: Nat) -> Nat:
  Nat.add(n, 1n)

def step(n: Nat) -> Nat:
  1n+n

def twice(+n: Nat) -> Nat:
  Nat.add(n, n)

def times(a: Nat, b: Nat) -> Nat:
  Nat.mul(a, b)

def minus(a: Nat, b: Nat) -> Nat:
  Nat.sub(a, b)

def under(a: Nat, b: Nat) -> Bool:
  Nat.is_lt(a, b)

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
