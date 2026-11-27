# Covers a definition whose body opens more lambdas than it has
# parameters. adder has one parameter and its body is a lambda, so both
# writers compile it as a function of two arguments; pick has one parameter
# and two lambdas under each arm of its match, so it is a function of three.
# add_two and choose call them with every argument, which is a plain call
# and no closure. adder and pick are roots too: the description file gives
# each its compiled count of parameters.
import Base

def adder(k: Nat) -> Nat -> Nat:
  x => Nat.add(x, k)

def add_two(n: Nat) -> Nat:
  adder(2n, n)

def pick(c: Bool) -> Nat -> Nat -> Nat:
  match c:
    case True{}:
      a => b => a
    case False{}:
      a => b => b

def choose(c: Bool, a: Nat, b: Nat) -> Nat:
  pick(c, a, b)

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
