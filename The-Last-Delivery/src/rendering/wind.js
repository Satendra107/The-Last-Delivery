// Gentle sway for instanced vegetation, done in the vertex shader so it costs no CPU time.

export const WIND_GLSL = `
#ifdef USE_INSTANCING
  float windPhase = instanceMatrix[3].x * 0.35 + instanceMatrix[3].z * 0.27;
  float gust = 1.0 + 0.7 * sin(windTime * 0.37 + windPhase * 0.2) * sin(windTime * 0.13);
  float windBend = (sin(windTime * 1.7 + windPhase) + 0.25 * sin(windTime * 5.3 + windPhase * 3.0)) * gust * windStrength * max(position.y - 0.1, 0.0);
  transformed.x += windBend;
  transformed.z += windBend * 0.6;
#endif
`;

/** `time` is a shared uniform object; `strength` is sway in metres per metre of height. */
export function addWind(material, time, strength) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = time;
    shader.uniforms.windStrength = { value: strength };
    shader.vertexShader = `uniform float windTime;\nuniform float windStrength;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${WIND_GLSL}`);
  };
  return material;
}
