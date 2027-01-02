# 0030. The base of the world in the repository

**Status:** Accepted [B] · **Date:** 2 January 2027

## Context

The map was made with a recipe that anybody could read, and with pieces that were on one computer. Whoever cloned the repository could change a house made by script, but not a river, a street or a town: `world:amend` and `world:light` began with something that was not there. And if that computer was lost, the map could be shown and never made again. Borja asked for the opposite: everything that is needed to make the world again and to change it, and almost nothing private.

## Decision

**What the recipe begins with is in [`art/base`](../../../art/base), already clean**, and the sounds as they came in [`art/sounds/takes`](../../../art/sounds/takes).

- **Clean, and not raw.** 854 names of parts that the recipe does not use have been taken out, and its two photographs are in WebP with nothing lost. The map that comes out is the same, byte for byte
- **Each file was looked at before it was pushed**: what is written inside, its pictures and how it looks when it is drawn. What is pushed here is public for ever
- **Git, without LFS.** They are 67 MB once and hardly ever change. LFS would ask for one more tool and for a quota, and would make a clone that is not complete
- **Nobody else pays for them.** They are not in the image, and GitHub leaves them out of what each job downloads: `export-ignore`, in [`.gitattributes`](../../../.gitattributes)

## Consequences

- In a clean clone every task `world:*` works: [`art/README.md`](../../../art/README.md) has the order
- The sounds can be made ready again, with another loudness or in another format, without paying for them twice
- A whole clone is a tenth bigger. Who only wants the website can bring it [without the past](../../contributing/getting-started.md#first-time)
- **What is still private is private because of what it is**, and not because nobody has put it in its place: people who never asked to be here, voice notes, keys, and what only served to choose. See [0016](0016-private-material-outside-the-repository.md)
- `vehicles.glb`, `routes.json`, `christmas.json` and `cornfield.json`, in `apps/web/public/world`, have no recipe: they are their own source, and are changed there

## Alternatives

**The pieces as they were:** 52 MB instead of 36, with names that say nothing to anybody else. **The base packed with meshopt:** 5 MB less, and the triangles come in another order, so nobody could say any more that the map is the same. **What comes out of `world:amend`:** smaller, and then the rivers, the quays and the streets could not be changed. **A second repository for what is heavy:** two places to keep in step, and the one that is forgotten is the one that is needed.
