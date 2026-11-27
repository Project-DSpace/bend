# Covers deep recursion that is not a loop. In climb, fill and measure the
# recursive call is not the last step: each call waits for the call under
# it, so the depth of the calls is the argument. climb adds one on the way
# back. span builds a list of n elements with fill and then counts it with
# measure. The cases run both roots at depths 0, 3, 10, 100 and 1000. The
# EVM stack holds 1024 slots, so at some depth the Solidity runs out of
# stack: the cases at 100 and 1000 carry "depth", which admits a failure
# with no return data and nothing else, never a wrong answer. The cases at
# depths 0, 3 and 10 carry no "depth": there any failure fails the case.
import Base

type Colour is Data:
  Red{}
  Green{}
  Blue{}

def climb(n: Nat) -> Nat:
  match n:
    case 0n:
      0n
    case 1n+p:
      1n+climb(p)

def fill(n: Nat) -> List<Colour>:
  match n:
    case 0n:
      Nil{}
    case 1n+p:
      Green{} <> fill(p)

def measure(xs: List<Colour>) -> Nat:
  match xs:
    case Nil{}:
      0n
    case Con{h, t}:
      1n+measure(t)

def span(n: Nat) -> Nat:
  measure(fill(n))

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
