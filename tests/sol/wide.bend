# Covers a constructor with more than four fields. The Solidity runtime
# has a builder for each count of fields up to four (bend_mk0 to bend_mk4);
# for five or more the writer fills an array and calls bend_mkn. Five has
# five Nat fields. Six has six fields of three kinds: a Nat is its number, a
# Bool is 0 or 1, and a Colour is its position. make and pad build a Five
# from parameters and from literals. turn reads every field of a Row and
# builds the same constructor with its fields in another order, so a field
# written or read at a wrong place gives a wrong Row. total reads and adds.
import Base

type Colour is Data:
  Red{}
  Green{}
  Blue{}

type Row is Data:
  Blank{}
  Five{a: Nat, b: Nat, c: Nat, d: Nat, e: Nat}
  Six{n: Nat, on: Bool, c: Colour, m: Nat, off: Bool, k: Nat}

def make(a: Nat, b: Nat, c: Nat, d: Nat, e: Nat) -> Row:
  Five{a, b, c, d, e}

def pad(+a: Nat, +b: Nat) -> Row:
  Five{a, b, Nat.add(a, b), 0n, 7n}

def turn(r: Row) -> Row:
  match r:
    case Blank{}:
      Blank{}
    case Five{a, b, c, d, e}:
      Five{e, a, b, c, d}
    case Six{n, on, c, m, off, k}:
      Six{k, off, c, n, on, m}

def total(r: Row) -> Nat:
  match r:
    case Blank{}:
      0n
    case Five{a, b, c, d, e}:
      Nat.add(a, Nat.add(b, Nat.add(c, Nat.add(d, e))))
    case Six{n, on, c, m, off, k}:
      Nat.add(n, Nat.add(m, k))

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
