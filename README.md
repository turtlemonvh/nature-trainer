# Nature Trainer

A game for learning to identify real flowers by growing a garden. Made for kids, including ones who can't read yet.

**Play:** https://turtlemonvh.github.io/nature-trainer/

Works on tablets, phones and computers. Add it to the home screen to install it; once loaded it plays offline.

## How it plays

- **Find It**: hear a name, tap the right photo. **Name It**: see a photo, pick the name.
- **Match Up**: pair two different pictures of the same flower, photos and cartoons mixed.
- **Tricky Twins**: sort two lookalikes, starting with the pairs each child mixes up. A hint shows
  the cartoons and says how they differ; hinted answers are practice and don't grow the flower.
- **Field Guide**: photos, every common name, how to spot it, and how it differs from its lookalikes. All of it is read aloud.

Every flower grows from seed to sprout to bud to bloom. A bloom takes four right first tries on at least three
different photos, and is never lost. A bloom that needs review shows a water drop. Remembering it on a later day
brings a butterfly.

The gear opens the grown-up screen for that child: flower badge, voice, sounds, reading level, goal and date, most common
mix-ups, results for every flower, and backups. The voice can be the recorded one or any voice the device offers.

An About page, linked from the first screen and the bottom of the grown-up screen, tells families what the game is and links here.

Progress is saved in the browser on each device. Nothing is sent anywhere.

## Development

No build step and no dependencies.

    npm start   # http://localhost:8080
    npm test    # learning rules, and a check that every flower has its text, photos, credits and voice clips

To play through every game in a real browser, on a local or the live copy, point it at any folder with Playwright installed
(it takes about 20 seconds; add `--shots DIR` for screenshots, or name single checks such as `twins offline`):

    PLAYWRIGHT=/path/to/project node tools/browser_check.mjs https://turtlemonvh.github.io/nature-trainer/

- `js/engine.js`: learning rules (pure functions). `js/main.js`: screens. `js/audio.js`: voice and sounds.
- `js/cartoon.js`: the drawn flowers. `js/store.js`: saved profiles. `sw.js`: offline support.
- `packs/flowers/`: everything about the flowers. The rules know nothing about flowers, so other packs can follow;
  the garden and the "Find the ..." wording would need a small change.
- `docs/design.md`: goals and choices.

### Adding a flower

1. Add its scientific names to `tools/species.json`, then get a numbered sheet of freely licensed photos:
   `python3 tools/fetch_candidates.py WORKDIR new-id` (`--random` gives more variety);
   `tools/fetch_commons.py` searches Wikimedia Commons, which is better for garden varieties).
2. Look at `WORKDIR/new-id.jpg`. List six to eight good, varied ones in `tools/picks.json`, best first. Numbers refer
   to that sheet, so pick and build from the same WORKDIR: `python3 tools/build_photos.py WORKDIR new-id`.
3. Describe it in `packs/flowers/pack.json` and draw it in `js/cartoon.js`.
4. Record its lines: `pip install piper-tts lameenc`, download the `en_US-kathleen-medium` Piper voice, then
   `python tools/build_audio.py en_US-kathleen-medium.onnx`.
5. `npm test`.

## Credits and license

Code is [MIT](LICENSE). Photos are public domain, CC0, CC BY or CC BY-SA, from iNaturalist and Wikimedia Commons; our crops of
them keep the same license. Each is credited on the
[credits page](https://turtlemonvh.github.io/nature-trainer/credits.html) and in `packs/flowers/photos.json`.
