# Nature Trainer: design

**Why.** Three girls want to learn to identify about 50 flowers in the first months of 2027. One
of them can't read yet. The point is recognizing real flowers, in a yard or a store, not memorizing
particular pictures.

## Goals
- See each flower many ways: several colors, close up and in the garden, plus a cartoon.
- Everything a non-reader needs is spoken, with a button to hear it again. Voice and sounds can each be turned off per child.
- Several children on one device, each with their own progress, goal and goal date.
- Extra practice on the flowers each child mixes up.
- Common names treated as equals (chrysanthemum and mum).
- Works offline as an installed app. Room for birds, trees and other packs later.

## Not goals
Accounts, syncing between devices, timers, lives or losing progress.

## Approaches considered
1. **Plain JS, no build step (chosen).** Same as math-fasters. Pages serves the repo as it is.
2. React, Vite and TypeScript, as in timescaler. Better for a large app; more setup than this needs.
3. A single canvas game. More spectacle, but text, photos and accessibility all get harder.

## How it works
- **Garden (home).** Each flower goes seed, sprout, bud, bloom. A bloom needs four right first
  tries spread over at least three different photos. Blooms never disappear; one that needs
  review shows a water drop. Remembering it on a later day earns a butterfly.
- **Find It** hears a name and picks the photo. **Name It** sees a photo and picks the name.
  **Match Up** pairs two different pictures of the same flower. **Tricky Twins** sorts two lookalikes.
- **Picking questions** (`js/engine.js`): flowers due for review and recently mixed-up pairs first,
  then flowers in progress, then up to three new ones. No more than six are in progress at once.
  Wrong choices begin easy and become lookalikes as a flower is learned.
- **Field guide**: photos, names, how to spot it, how it differs from its lookalikes, a fact, read aloud.

## Media
Photos are openly licensed, from iNaturalist and (for garden varieties) Wikimedia Commons, picked by eye from contact sheets. Speech is made ahead
of time with Piper and an American voice whose recordings are CC0. Both are committed, so the game
never depends on another site. File names change when content changes, so caches stay correct.
