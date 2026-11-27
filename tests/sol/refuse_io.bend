# Covers IO. hello gives an IO block, which only the event loop of a
# program can run. The Solidity writer must stop with exit code 1 and name
# hello, the root. The JavaScript module of this file leaves hello out.
import Base

def hello() -> IO(Unit):
  do IO<Unit>:
    IO.print("Hello")

def one() -> Nat:
  1n

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
