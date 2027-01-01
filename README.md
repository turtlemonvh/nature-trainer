# Nature Trainer

A game for learning to recognize real plants and animals of the Southeast US: 50 flowers in the Garden, and 78 snakes, frogs,
turtles, lizards, salamanders and crocodiles in the Herp house, a few of them lookalikes from farther away.
The Aviary has 78 birds. Made for kids, including ones who can't read yet.

**Play:** https://turtlemonvh.github.io/nature-trainer/

Works on tablets, phones and computers. Add it to the home screen to install it; once loaded it plays offline.

## How it plays

Pick a player, then a place on the map. The place played last is always on top. Each place has the same four activities:

- **Find It**: hear a name, tap the right photo. **Name It**: see a photo, pick the name.
- **Match Up**: pair two different pictures of the same thing, photos and cartoons mixed.
- **Tricky Twins**: sort two lookalikes, starting with the pairs each child mixes up. The pictures are ones
  where the difference can be seen. A hint shows the cartoons and says how they differ, asking again brings
  another clue, and hinted answers are practice and don't count. The dice bring a different pair.
- **Who Lives Here?** (animals): a pin on the map, a kind of place and a time of day. Who might be there?
- **What's Blooming?** (flowers): a month and a spot. What might be in bloom? The first question is about the month it is now.
- **Field Guide**: photos, every common name, how to spot it, where it lives, and how it differs from its lookalikes. All of it is read aloud.

Every flower grows from seed to sprout to bud to bloom. A bloom takes four right first tries on at least three
different photos, and is never lost. A bloom that needs review shows a water drop. Remembering it on a later day
brings a butterfly.

In the Herp house the steps are an empty home, tracks, an animal peeking out, and an animal that has moved in. Venomous snakes
carry a clear mark and a spoken warning. No text ever says an animal is safe to touch.

The gear opens the grown-up screen for that child: badge, voice, sounds, reading level, goal and date, most common
mix-ups, results for every flower or animal, and backups. Each place has its own goal and results. The voice can be the recorded one or any voice the device offers.

An About page, linked from the first screen and the bottom of the grown-up screen, tells families what the game is and links here.

The Garden is saved for offline play right away. Other places (about 23 MB each) are saved the first time somebody opens them.

Progress is saved in the browser on each device. Nothing is sent anywhere.

## Development

No build step and no dependencies.

    npm start   # http://localhost:8080
    npm test    # learning rules, and a check that every flower and animal has its text, photos, credits and voice clips

To play through every game in a real browser, on a local or the live copy, point it at any folder with Playwright installed
(it takes about a minute; add `--shots DIR` for screenshots, or name single checks such as `twins offline`):

    PLAYWRIGHT=/path/to/project node tools/browser_check.mjs https://turtlemonvh.github.io/nature-trainer/

- `js/engine.js`: learning rules (pure functions). `js/main.js`: screens. `js/audio.js`: voice and sounds.
- `js/cartoon.js`: the drawn flowers. `js/herps.js` and `js/birds.js`: the drawn animals and birds, and their homes. `js/store.js`: saved profiles. `sw.js`: offline support.
- `packs/<place>/`: everything about one place: its entries, wording (`words`), spoken lines (`say`), photos and clips.
  To add a place, make its pack and drawings, then add its id to `PLACES` in `js/main.js`, its colors to `css/style.css`,
  and its id to the lists in `credits.html`, `test/engine.test.js` and `tools/browser_check.mjs`.
- `docs/design.md`: goals and choices.

### Adding a flower or an animal

1. Add its scientific names to `tools/species.json`, then get a numbered sheet of freely licensed photos:
   `python3 tools/fetch_candidates.py WORKDIR new-id` (`--random` gives more variety; for animals use
   `--animals --southeast`, since many change color from place to place);
   `tools/fetch_commons.py` searches Wikimedia Commons, which is better for garden varieties).
2. Describe it in `packs/<place>/pack.json` and draw it in `js/cartoon.js`, `js/herps.js` or `js/birds.js`.
3. Look at `WORKDIR/new-id.jpg`. List six to eight good, varied ones in `tools/picks.json`, best first. Numbers refer
   to that sheet, so pick and build from the same WORKDIR: `python3 tools/build_photos.py WORKDIR new-id`.
   To choose the crop, write `[number, x, y, size]` in place of a number.
4. For a flower, add its months (in the Southeast) and spots to `packs/flowers/blooms.json`. For an animal, add its kinds of places and time of day to `tools/homes.json`, then run `tools/fetch_ranges.py WORKDIR`
   and `tools/build_maps.py WORKDIR` to map where people see it.
5. Record its lines: `pip install piper-tts lameenc`, download the `en_US-kathleen-medium` Piper voice, then
   `python tools/build_audio.py en_US-kathleen-medium.onnx`.
6. `npm test`.

## Credits and license

Code is [MIT](LICENSE). Photos are public domain, CC0, CC BY or CC BY-SA, from iNaturalist and Wikimedia Commons; our crops of
them keep the same license. Each is credited on the
[credits page](https://turtlemonvh.github.io/nature-trainer/credits.html) and in `packs/<place>/photos.json`.
