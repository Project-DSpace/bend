# Covers an array reached through a helper. fresh, the root, only calls
# fill, which makes an array of four slots. The Solidity writer has no
# array: it must stop with exit code 1 and name fill, never fresh. The
# JavaScript writer accepts this file.
import Base

def fill(x: U32) -> Array<U32>:
  [x : U32*4n]

def fresh(x: U32) -> Array<U32>:
  fill(x)

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
