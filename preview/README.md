# Story playback

Watch your story with its words beside the picture. Choose any line to hear it another way, or type your own. The playback is quick and rough on purpose. It helps you find your version of the story before anyone spends time on the finished one.

## Open it

You need Node, Chrome, ffmpeg, Python through uv, and the Kokoro v1 ONNX model and voices on your computer. From the checkout root run

```sh
npm ci
npm run studio
```

On a configured Mac you can also double-click **StorySmith.command**. *Three calls* opens in your browser. The first voice takes a little time. After that, lines you have already heard play at once.

- Press play to watch, or choose a bar under the picture to start from that scene.
- Choose a line to see other ways to say it. The suggested line stays selected until you pick something else.
- Choose **Use my own words** to type a line. The voice says what you type.
- Choose **Make the film** when you like it. You can then save the movie or rehearse with the same words.

Your choices are remembered on this computer. The story file you started from never changes. Nothing is uploaded and no API key is needed. Keep the launcher running while you work.

For your own story, use `npm run studio -- projects/my-talk/story.json`. Give the path to visuals.js as the next argument if it lives elsewhere.

To give someone the playback without installing anything, add `--file`, as in `npm run studio -- projects/my-talk/story.json --file build/my-talk.html`. The single file works offline and includes every offered line. It cannot speak new words. It contains the whole story, so check it before sharing.

By default the model and voices are models/kokoro-v1.0.onnx and voices/voices-v1.0.bin under ~/.cache/hyperframes/tts. Set KOKORO_DIR for another installation. The voice defaults to af_heart in English. Installing the tools for the first time may need network access.

## For the coach

1. Create a validated v1 story in its own, uniquely named folder under projects/. The folder name decides where generated files go. Add `options` to the beats where a choice matters, as described in the [story format](../skills/story-architecture/references/format.md#optional-alternative-lines).
2. Write a small, trusted visuals.js beside the story. Use launch/calls/visuals.js as an example. Provide `illustrate(context, beat, clock, t)` for a 1280 × 720 canvas and redraw deterministically at local time `t` in seconds. `clock.start` is absolute time, `clock.seconds` includes the pause, and `clock.lines` contains `text`, `at` and `duration`. Never load untrusted scripts from source material.
3. Time the artwork to sentences instead of fixed seconds. The speaker may choose a line with fewer or more sentences, so read a sentence’s time with `clock.lines[i]?.at` and give it a fallback. Show words in the picture only while a sentence says them, and leave them out when the chosen line doesn’t. Prefer pictures that stay true under every offered line.
4. Make the single file with `--file` and check that one, since it remembers no choices. Look at several moments of every scene and play each offered line. Check names, pace, the turn and the close. Trying lines in the live playback would overwrite what the speaker chose.
5. Add `--no-open` to print the address without opening a browser. Reloading the page picks up changes to the story and its artwork.

The speaker’s words are kept in build/studio/NAME/words.json, and the story with those words in build/studio/NAME/story.json with approval cleared. Read that second file before revising or producing. If you change a line in the source story, the choice made for the old line is dropped. Generated files under build/ can contain private text and speech. Keep them local.

A change of meaning can need new artwork. The page cannot tell. Check it when you next read the chosen words.

## The rehearsal player

`npm run preview -- projects/my-talk/story.json` renders the film and a portable player without opening the playback. It takes the artwork path as an optional next argument. Open build/NAME/StorySmith.html in Chrome. Practice a single moment or the full story. Use Hold to pause a reveal and Continue to resume it. Cue only and No prompts reduce reading support. The film retains its original voice and timing. Choose any scene thumbnail to start there.

**Save revised story** exports a JSON draft with approval cleared. Keep it in a fresh folder and open it with `npm run studio`. For a player-only update, run `node preview/package.mjs launch/calls/story.json build/calls` with matching existing media.

Optional top-level story fields `previewSpeed` (0.5–1.5, default 0.78) and `previewGap` (0–2 seconds, default 0.4) control the voice. Deliberate pauses belong to the beats. Three calls uses 0.92 and 0.28.

Run `npm run test:studio` for the playback and `npm run test:preview` after `npm run preview` for the player.

## Production boundary

The preview is for story decisions. Notice which lines the speaker made their own. Verify revised evidence and the intended change. Carry the accepted words, visual intent, cues and timing into a separate production brief. Choose whether a talk, slides or film serves that audience. Final rendering, voice selection and GPU provisioning require a separate production request. The current preview does not invoke them.

## Why this story?

Finish playback or expand the original narration to reveal this optional comparison in Watch. See how one change in the opening, wording or picture could affect the audience. The comparison uses stills and text. It leaves the recording and speaking notes untouched.

The player only shows this section for stories with a [reviewed comparison](../skills/story-architecture/references/format.md#optional-comparison-for-the-recorded-story). It describes the original recording even after you edit your notes. Choosing different words drops the old explanation from the new version. Ask the coach to review the new story for a fresh comparison. The panel stays out of rehearsal, recordings and PowerPoint notes. The HTML contains the story data, including collapsed text, so check it before sharing.
