# The Little Step

A 34-second film and the worked example for [the film kit](../kit/README.md). A woman remembers the wooden step in her mother's bakery, and what it was for. The story is invented.

Run from the StorySmith checkout, after the setup in the kit guide.

```sh
mkdir -p build/little-step

# 1. The voice (local, see preview/README.md)
STORY_VOICE=af_heart uv run --python 3.12 --with soundfile --with kokoro-onnx \
  preview/voice.py production/little-step/story.json build/little-step

# 2. Room, steps, wood and music around it
uv run --with numpy,scipy python production/little-step/score.py \
  build/little-step/track.wav build/little-step/sound.wav

# 3. A quick look, then the picture
node production/kit/render.mjs production/little-step/film.js --sheet build/little-step/all.jpg
node production/kit/render.mjs production/little-step/film.js --out build/little-step/silent.mp4

# 4. Together
ffmpeg -i build/little-step/silent.mp4 -i build/little-step/sound.wav \
  -c:v copy -c:a aac -b:a 192k -movflags +faststart build/little-step/The-Little-Step.mp4
```

The cuts in `film.js` and the cues in `score.py` are timed to the `af_heart` voice. With another voice or other words, read the new `timing.json` and move them.
