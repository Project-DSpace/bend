# Covers a definition without parameters. Each of seven, large, flag,
# shade, start and none is a function with no argument in both outputs, and
# a root: a Nat from a small literal and from a large one, a Bool, a
# position, a pointer that the function builds at each call, and an empty
# list. above and sum call such definitions; start calls two of them for
# its fields.
import Base

type Colour is Data:
  Red{}
  Green{}
  Blue{}

type Cell is Data:
  Cell{shade: Colour, count: Nat}

def seven() -> Nat:
  7n

def large() -> Nat:
  100000n

def flag() -> Bool:
  True{}

def shade() -> Colour:
  Green{}

def start() -> Cell:
  Cell{shade(), seven()}

def none() -> List<Colour>:
  Nil{}

def above(n: Nat) -> Nat:
  Nat.add(n, seven())

def sum() -> Nat:
  Nat.add(seven(), Nat.add(large(), 1n))

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
