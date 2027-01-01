"""Step 3: record every spoken line with Piper (needs piper-tts and lameenc; see README).

  python tools/build_audio.py VOICE.onnx

Lines come from pack.json and audio/phrases.json. Only new or changed lines are recorded.
Writes audio/*.mp3 and packs/<pack>/audio/*.mp3, each with an index.json of
line key to [file, text]. The game speaks the text itself when a child uses the device voice.
"""
import hashlib, json, multiprocessing, pathlib, re, sys
import lameenc
import onnxruntime
from piper_tts import PiperVoice, SynthesisConfig

ROOT = pathlib.Path(__file__).resolve().parent.parent
# Words the voice gets wrong: respelled, or as sounds in [[ ]].
SAY = {"coneflower": "cone flower", "mophead": "mop head", "hibiscus": "[[ haɪbˈɪskəs ]]",
       "echinacea": "[[ ˌɛkɪnˈeɪʃə ]]", "dahlia": "[[ dˈæljə ]]", "portulaca": "[[ pˌɔːɹtʃəlˈækə ]]",
       "anole": "[[ ənˈoʊli ]]", "gharial": "[[ ɡˈɛɹiəl ]]", "caiman": "[[ kˈeɪmən ]]",
       "prothonotary": "[[ pɹəθˈɑːnətˌɛɹi ]]", "merganser": "[[ mɚɡˈænsɚ ]]", "mallard": "[[ mˈælɚd ]]",
       "grosbeak": "[[ ɡɹˈoʊsbiːk ]]", "amphiuma": "[[ ˌæmfiˈuːmə ]]"}

HOMES = json.loads((ROOT / "tools/homes.json").read_text())
OUT = {"night": " It is mostly out at night.", "both": " It is out by day and by night."}


def lines(pack):
    for k, text in pack.get("say", {}).items():  # what this place says instead of audio/phrases.json
        yield f"{pack['id']}.{k}", text
    for i in pack["items"]:
        names = [i["name"], *i["aka"]]
        for n, name in enumerate(names):
            the = "the"
            yield f"{i['id']}.find{n}", f"Find {the} {name}."
            yield f"{i['id']}.name{n}", f"{name[0].upper()}{name[1:]}."
        art = i.get("article", "an " if i["name"][0] in "aeiou" else "a ")
        yield f"{i['id']}.is", f"That's {art}{i['name']}."
        yield f"{i['id']}.meet", f"Meet the {i['name']}!"
        yield f"{i['id']}.spot", i["spot"]
        aka = f" Some people call it {' or '.join(i['aka'])}." if i["aka"] else ""
        yield f"{i['id']}.intro", f"{i['name'][0].upper()}{i['name'][1:]}.{aka}"  # the guide page says intro, spot, fact
        yield f"{i['id']}.fact", i["fact"]
        yield f"{i['id']}.where", f"Where to look: {i['where']}. When: {i['when']}.{OUT.get(HOMES.get(i['id'], {}).get('time'), '')}"
        for t, tip in i["twins"].items():
            yield f"{i['id']}.vs.{t}", tip
    for pair, p in pack.get("pairs", {}).items():  # more help for the closest pairs
        if "more" in p:
            a, b = pair.split("|")
            yield f"{a}.more.{b}", p["more"]


def spoken(text):
    text = re.sub(r"\b(" + "|".join(SAY) + r")\b", lambda m: SAY[m[0].lower()], text, flags=re.I)
    # Punctuation goes inside the brackets: left outside, "!" is read aloud as "exclamation".
    return re.sub(r" \]\]([.,!?;:])", r"\1 ]]", text)


def start(path):
    global voice
    voice = PiperVoice.load(path)
    # A few threads each: by default every worker takes all the cores and they fight.
    o = onnxruntime.SessionOptions(); o.intra_op_num_threads = 4; o.inter_op_num_threads = 1
    voice.session = onnxruntime.InferenceSession(path, o, providers=["CPUExecutionProvider"])


def record(job):
    f, text = job
    enc = lameenc.Encoder(); enc.set_bit_rate(32); enc.set_in_sample_rate(voice.config.sample_rate); enc.set_channels(1); enc.set_quality(2)
    data = b"".join(bytes(enc.encode(c.audio_int16_bytes)) for c in voice.synthesize(text, SynthesisConfig(length_scale=1.12)))
    f.write_bytes(data + bytes(enc.flush()))


def main():
    model = sys.argv[1]; name = model.rsplit("/", 1)[-1]
    sets = [(ROOT / "audio", list(json.loads((ROOT / "audio/phrases.json").read_text()).items()))]
    for p in (ROOT / "packs").glob("*/pack.json"):
        sets.append((p.parent / "audio", list(lines(json.loads(p.read_text())))))
    todo = []
    for out, ls in sets:
        out.mkdir(exist_ok=True); index = {}
        for key, text in ls:
            f = out / f"{key}-{hashlib.sha1((name + spoken(text)).encode()).hexdigest()[:8]}.mp3"
            index[key] = [f.name, text]
            if not f.exists(): todo.append((f, spoken(text)))
        for f in out.glob("*.mp3"):
            if f.name not in {v[0] for v in index.values()}: f.unlink()
        (out / "index.json").write_text(json.dumps(index, indent=0, ensure_ascii=False) + "\n")
        print(out.relative_to(ROOT), len(index), "lines")
    if "--index-only" in sys.argv: return
    with multiprocessing.Pool(3, start, (model,)) as pool:
        for _ in pool.imap_unordered(record, todo, 8): pass
    print("recorded", len(todo))


if __name__ == "__main__":
    main()
