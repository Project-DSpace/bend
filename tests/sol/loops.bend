# Covers a fold over a list with an accumulator. tally is a loop (its
# recursive call is its last step) that walks a list of Colours and carries
# a Tally: a Lead, which is one of four constructors without a field, beside
# two Nat counts. Each step adds one to a count with Nat.add and picks the
# Lead again from the counts with Nat.is_lt and Nat.is_eq. finish then asks
# with Nat.is_le whether the two counts together reach a goal. A Tally also
# goes in as an argument, so the cases build one with the runtime and read
# one back field by field.
import Base

type Colour is Data:
  Red{}
  Green{}
  Blue{}

type Lead is Data:
  Unset{}
  Warm{}
  Cool{}
  Level{}

type Tally is Data:
  Sum{lead: Lead, warm: Nat, cool: Nat}

def lead_pick(less: Bool, same: Bool) -> Lead:
  match less same:
    case False{} False{}:
      Warm{}
    case False{} True{}:
      Level{}
    case True{} False{}:
      Cool{}
    case True{} True{}:
      Unset{}

def tally_of(+warm: Nat, +cool: Nat) -> Tally:
  Sum{lead_pick(Nat.is_lt(warm, cool), Nat.is_eq(warm, cool)), warm, cool}

def tally_step(c: Colour, acc: Tally) -> Tally:
  match c:
    case Red{}:
      Sum{lead, warm, cool} = acc
      tally_of(Nat.add(warm, 1n), cool)
    case Green{}:
      acc
    case Blue{}:
      Sum{lead, warm, cool} = acc
      tally_of(warm, Nat.add(cool, 1n))

def tally(xs: List<Colour>, acc: Tally) -> Tally:
  match xs:
    case Nil{}:
      acc
    case Con{h, t}:
      tally(t, tally_step(h, acc))

def count(xs: List<Colour>) -> Tally:
  tally(xs, Sum{Unset{}, 0n, 0n})

def enough_pick(ok: Bool, lead: Lead) -> Lead:
  match ok:
    case False{}:
      Unset{}
    case True{}:
      lead

def enough(acc: Tally, goal: Nat) -> Lead:
  Sum{lead, warm, cool} = acc
  enough_pick(Nat.is_le(goal, Nat.add(warm, cool)), lead)

def finish(xs: List<Colour>, goal: Nat) -> Lead:
  enough(count(xs), goal)

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
