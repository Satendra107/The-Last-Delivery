# Your own sound files (optional)

The game needs no files here: every sound is generated in the browser.

To replace a one-shot sound, put an MP3, OGG or WAV file in this folder and list it in
`src/config/audio.js`:

```js
files: Object.freeze({ delivery: 'audio/delivery.ogg' }),
```

Names are the keys of `SOUNDS` in `src/audio/sounds.js`. Engine, road, wind and music are
continuous generated sound and cannot be replaced this way. Only use audio you have the right
to publish.
