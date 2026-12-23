// Local material study. No new textures or geometry; reuse the atlas's mipmaps.
export function applyAjolPaperGround(material, cols, rows, strength=1) {
  const mix = {value: strength};
  material.userData.paperGroundMix = mix;
  material.customProgramCacheKey = () => 'ajol-paper-ground-v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.paperGroundMix = mix;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_pars_fragment>', `#include <map_pars_fragment>
        uniform float paperGroundMix;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 cell = vec2(vMapUv.x, 1.0 - vMapUv.y) * vec2(${cols}.0, ${rows}.0) - 0.5;
        // Fade into the original ground on all sides; leave the road center intact.
        float edge = abs(cell.x - 16.5);
        float shoulder = smoothstep(1.12, 1.58, edge) * (1.0 - smoothstep(2.45, 3.08, edge));
        float span = smoothstep(5.65, 7.15, cell.y) * (1.0 - smoothstep(12.9, 14.4, cell.y));
        float paperWeight = shoulder * span * paperGroundMix;
        if (paperWeight > 0.001) {
          vec3 lowerDetail = texture2D(map, vMapUv, 2.9).rgb;
          // Warm olive-brown paper mud, with a little of the original broad color.
          float lightness = dot(lowerDetail, vec3(0.2126, 0.7152, 0.0722));
          vec3 fiberBed = vec3(lightness * 0.74) + vec3(0.024, 0.020, 0.010);
          vec3 muted = mix(lowerDetail, fiberBed, 0.47);
          diffuseColor.rgb = mix(diffuseColor.rgb, muted, 0.79 * paperWeight);
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 1.0, paperWeight * 0.76);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(mix(normal, nonPerturbedNormal, paperWeight * 0.78));`);
  };
}
