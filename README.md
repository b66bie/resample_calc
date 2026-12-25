# Key ⇄ Tempo (Resampling Calculator)

A small web tool that converts between musical key and playback tempo when a clip is resampled (sped up or slowed down). Speeding up raises the pitch, slowing down lowers it — this calculator does the math for you.

## What it does

- Pick a **source key** and **source tempo**
- Pick a **target key** (and whether to speed up or slow down) — get the required tempo
- Or pick a **target tempo** — get the resulting key, with cents precision
- Uses the equal-temperament formula:
y = x · 2^(Δs / 12)

where `x` is the original BPM, `y` is the new BPM, and `Δs` is the pitch shift in semitones.

## Why

When you resample audio (change playback speed without pitch correction), tempo and pitch move together. This is handy for DJs, producers, and anyone matching a loop to a key or fitting a clip to a target BPM.

## Usage

Open `index.html` in a browser — no build step, no dependencies.

Or serve locally:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Or just visit https://b66bie.github.io/resample_calc/

## Controls
Wheels — drag to set key (chromatic circle) or BPM (40–240, step 1)

Text inputs — type a key (A, Am, F#m, Bb, H, C#, …) or a BPM (120, 120.5, 120,5)

Speed up / slow down — direction when the target is a key

EN / RU — interface language switch

Reset — back to defaults (C, 120 BPM)

## Notes
Key parsing is case-insensitive and accepts minor/major/min/maj/m suffixes and enharmonic spellings (C# = Db, A# = Bb, German H = B)

Cents are rounded to the nearest integer; ±100 cents is normalised to a semitone

Only equal temperament is assumed

Resampling does not change major/minor mode — only the tonic

## Tech
Vanilla HTML, CSS, JavaScript. No frameworks, no build tools.

## License
MIT
