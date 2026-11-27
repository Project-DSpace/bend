# Covers an F32 reached through a helper. run, the root, only hands its
# F32 on to scale, which multiplies it. The Solidity writer has no F32: it
# must stop with exit code 1 and name scale, never run. The JavaScript
# writer accepts this file.
import Base

def scale(x: F32) -> F32:
  F32.mul(x, 2.5)

def run(x: F32) -> F32:
  scale(x)

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
