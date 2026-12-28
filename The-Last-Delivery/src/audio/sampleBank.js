// Optional recorded sounds (MP3, OGG or WAV). Each is fetched and decoded once.
export function createSampleBank(context, files, fetcher = globalThis.fetch) {
  const buffers = new Map();
  for (const [name, url] of Object.entries(files)) {
    fetcher(url)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.arrayBuffer();
      })
      .then((data) => context.decodeAudioData(data))
      .then((buffer) => buffers.set(name, buffer))
      .catch((error) => console.warn(`Sound "${name}" uses the built-in version: ${error.message}`));
  }

  return {
    /** Plays the file for `name` into `out`; false when there is none. */
    play(name, out, done) {
      const buffer = buffers.get(name);
      if (!buffer) return false;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(out);
      source.onended = () => {
        source.disconnect();
        done?.();
      };
      source.start();
      return true;
    },
  };
}
