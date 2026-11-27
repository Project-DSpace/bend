# Covers a tail-call cycle of several definitions. is_even ends in a call
# of is_odd and is_odd ends in a call of is_even, so the JavaScript writer
# makes one loop of the two. Only @unsafe definitions may call each other
# this way. start, the root, is outside the cycle. The Solidity writer must
# stop with exit code 1 and name is_even, the member of the cycle that
# start calls, never start. The JavaScript writer accepts this file.
import Base

@unsafe
def is_even(n: Nat) -> Bool:
  match n:
    case 0n:
      True{}
    case 1n+p:
      is_odd(p)

@unsafe
def is_odd(n: Nat) -> Bool:
  match n:
    case 0n:
      False{}
    case 1n+p:
      is_even(p)

def start(n: Nat) -> Bool:
  is_even(n)

#|SOME PROOFS FAIL
#|Error: 3 defs rely on unsafe or foreign code:
#|defs that depend on @unsafe: is_even, is_odd, start
#|exit 1
