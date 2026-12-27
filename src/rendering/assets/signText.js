// Block lettering built from boxes: readable signs without textures or font files.
const GLYPHS = {
  A: '111101111101101', C: '111100100100111', L: '100100100100111', D: '110101101101110', E: '111100110100111', F: '111100110100100',
  G: '111100101101111', I: '111010010010111', M: '101111111101101', N: '110101101101101',
  O: '111101101101111', P: '111101111100100', R: '110101110101101', T: '111010010010010',
  U: '101101101101111', W: '101101111111101', Y: '101101010010010',
};

/** Centred on (x, y, z), reading left to right for a viewer looking toward -Z. */
export function signText(mesh, text, x, y, z, pixel, color) {
  const advance = pixel * 4;
  const left = x - (text.length * advance - pixel) / 2;
  [...text].forEach((letter, index) => {
    const glyph = GLYPHS[letter];
    if (!glyph) throw new Error(`No glyph for "${letter}"`);
    [...glyph].forEach((bit, i) => {
      if (bit !== '1') return;
      mesh.box(
        left + index * advance + ((i % 3) + 0.5) * pixel,
        y + (2 - Math.floor(i / 3)) * pixel,
        z,
        pixel,
        pixel,
        0.12,
        color,
      );
    });
  });
}
