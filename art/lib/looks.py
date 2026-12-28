"""How each one looks. Only the features: what they wear is in their own piece."""

from lib.haircuts import brushed_up, curly, forward, long, receding, with_volume
from lib.heads import Beard, Look
from lib.works import ink

BORJA = Look(
    hair=ink("#0e0d10"),
    hair_light=ink("#2b2a30"),
    iris=ink("#7f8a74"),
    beard=Beard(ink("#211b19")),
    cut=forward,
)

# His father: hair as thick as at twenty, and white. The sun of every day
FATHER = Look(
    hair=ink("#c9c7c2"),
    hair_light=ink("#fbfaf6"),
    skin=(0.6, 0.28, 0.17),
    iris=ink("#4a3324"),
    brows=ink("#3b342f"),
    brow_thick=1.12,
    lips=ink("#b5705f"),
    jaw=1.06,
    temples=1.02,
    long=1.03,
    chin=1.1,
    nose=1.14,
    eyes=0.84,
    teeth=False,
    smile=0.8,
    years=1.0,
    blush=1.15,
    lashes=0.8,
    cut=brushed_up,
)

# His mother: she smiles with her eyes too
MOTHER = Look(
    hair=ink("#76502f"),
    hair_light=ink("#c49a68"),
    skin=(0.83, 0.5, 0.37),
    iris=ink("#5f5a3e"),
    brows=ink("#7a5a42"),
    brow_thick=0.7,
    lips=ink("#cc7068"),
    jaw=0.95,
    temples=0.98,
    long=0.96,
    chin=0.86,
    cheeks=1.04,
    nose=0.92,
    eyes=0.95,
    smile=0.95,
    years=0.45,
    glasses=ink("#8a5a48"),
    cut=with_volume,
)

# His brother, and the smile of the family
BROTHER = Look(
    hair=ink("#2c1c13"),
    hair_light=ink("#7d5836"),
    skin=(0.79, 0.45, 0.32),
    iris=ink("#4d3322"),
    brows=ink("#2b1d15"),
    brow_thick=0.95,
    lips=ink("#c8736a"),
    jaw=0.97,
    long=1.03,
    chin=0.98,
    smile=1.22,
    nose=1.04,
    eyes=0.94,
    beard=Beard(ink("#2a1c15"), thick=0.3, old=0.0, full=0.62),
    cut=curly,
)

# Who does sums on the bench
WHO_DOES_SUMS = Look(
    hair=ink("#77726b"),
    hair_light=ink("#c2beb6"),
    skin=(0.7, 0.36, 0.24),
    brows=ink("#55504a"),
    jaw=1.03,
    cheeks=1.1,
    nose=1.1,
    eyes=0.88,
    teeth=False,
    years=0.8,
    cut=receding,
)

# Who is having her hair cut
CUSTOMER = Look(
    hair=ink("#8b8680"),
    hair_light=ink("#d9d5ce"),
    skin=(0.8, 0.46, 0.34),
    brows=ink("#8d857c"),
    brow_thick=0.7,
    jaw=0.96,
    chin=0.88,
    cheeks=1.05,
    eyes=0.85,
    teeth=False,
    smile=1.1,
    years=0.7,
    cut=long,
    detail=0.7,
)
