// E01 experiment only: physically motivated atmospheric extinction for
// three.js r160, injected by run.mjs. Not imported by any published world.
//
// Model: single-layer Beer–Lambert extinction with a constant airlight colour.
//   T = exp(-tau), colour = surface*T + airlight*(1-T)
// Uniform:  tau = beta0 * d
// Height:   beta(y) = beta0 * exp(-y/H) integrated along the camera ray,
//           tau = beta0 * d * H * (exp(-y0/H) - exp(-y1/H)) / (y1 - y0)
// beta0 comes from Koschmieder meteorological range: beta0 = 3.912 / V.
// y is metres above the terrain datum (the grid's minimum elevation).
// Omitted on purpose: wavelength-dependent Rayleigh/Mie terms, sun-angle phase
// function and multiple scattering. Those belong to a later variant only if
// this cheaper one shows a measurable, reviewed gain.

export const VARIANTS = {
  C: { label: 'Uniform Beer–Lambert, V=120 km, existing colour', visibilityM: 120000, scaleHeightM: 0, airlight: 0xc08f70, background: 0xb98361 },
  D: { label: 'Height-dependent Beer–Lambert, V=120 km at datum, H=1.2 km, existing colour', visibilityM: 120000, scaleHeightM: 1200, airlight: 0xc08f70, background: 0xb98361 },
  E: { label: 'As D, with clear-sky airlight used for both haze and horizon', visibilityM: 120000, scaleHeightM: 1200, airlight: 0xaebdcc, background: 0xaebdcc },
  // F isolates the world-edge defect: B's fog untouched, terrain border
  // dissolves over the outer 12% into the imagery's own mean border colour,
  // which also becomes the horizon. No geometry, no extra draw calls.
  F: { label: 'B, with terrain edge dissolving into its own border colour', keepFog: true, edgeFade: 0.12 },
  // E02: data-side fixes, each alone against B (B's fog and colours untouched).
  G: { label: 'B, with a low-resolution context ring (z10 imagery, z9 elevation) around the bbox', keepFog: true, data: 'ring' },
  H: { label: 'B, with a high-resolution patch (z15 imagery, z14 elevation) near Snow Canyon only', keepFog: true, data: 'snow-canyon' }
};

import { contextRing, canyonPatch } from './terrain-data.js';

function borderColour(THREE, image) {
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0, n, n);
  const px = g.getImageData(0, 0, n, n).data; let r = 0, gg = 0, b = 0, k = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (Math.min(x, y, n - 1 - x, n - 1 - y) > 3) continue;
    const i = (y * n + x) * 4; r += px[i]; gg += px[i + 1]; b += px[i + 2]; k++;
  }
  return new THREE.Color().setRGB(r / k / 255, gg / k / 255, b / k / 255, THREE.SRGBColorSpace);
}

export function edgeDissolve(THREE, scene, fade) {
  const mesh = scene.getObjectByName('GEO_TERRAIN');
  if (!mesh?.material?.map?.image) throw new Error('E01 F: terrain map unavailable');
  const colour = borderColour(THREE, mesh.material.map.image);
  mesh.material.onBeforeCompile = s => {
    s.uniforms.edgeColour = { value: colour };
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 edgeColour;\nvoid main() {')
      .replace('#include <map_fragment>', `#include <map_fragment>
  float edgeD = min( min( vMapUv.x, 1.0 - vMapUv.x ), min( vMapUv.y, 1.0 - vMapUv.y ) );
  diffuseColor.rgb = mix( edgeColour, diffuseColor.rgb, smoothstep( 0.0, ${fade.toFixed(3)}, edgeD ) );`);
  };
  mesh.material.needsUpdate = true;
  scene.background = colour.clone();
  return '#' + colour.getHexString(THREE.SRGBColorSpace);
}

export function applyAtmosphere(THREE, id) {
  const v = VARIANTS[id];
  if (!v) throw new Error('Unknown E01 variant ' + id);
  if (v.keepFog) return {
    variant: { id, ...v },
    fog: () => new THREE.FogExp2(0xc08f70, .000008),
    background: () => new THREE.Color(0xb98361),
    afterTerrain: v.data ? async (scene, geo) => { window.__e01.extra = await (v.data === 'ring' ? contextRing : canyonPatch)(THREE, scene, geo); }
      : scene => { window.__e01.edgeColour = edgeDissolve(THREE, scene, v.edgeFade); }
  };
  const beta0 = 3.912 / v.visibilityM;
  const H = v.scaleHeightM.toFixed(1);
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth;\n varying vec3 vFogWorld;\n#endif\n';
  C.fog_vertex = '#ifdef USE_FOG\n vFogDepth = - mvPosition.z;\n vFogWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;\n#endif\n';
  C.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor;\n varying float vFogDepth;\n varying vec3 vFogWorld;\n uniform float fogDensity;\n uniform float fogNear;\n uniform float fogFar;\n#endif\n';
  C.fog_fragment = `#ifdef USE_FOG
  float atmD = length( vFogWorld - cameraPosition );
  float atmTau = fogDensity * atmD;
  #if ${v.scaleHeightM > 0 ? 1 : 0}
    float atmH = ${H};
    float atmY0 = max( cameraPosition.y, 0.0 ), atmY1 = max( vFogWorld.y, 0.0 );
    float atmDy = atmY1 - atmY0;
    atmTau = abs( atmDy ) < 0.01 ? fogDensity * atmD * exp( - atmY0 / atmH )
      : fogDensity * atmD * atmH * ( exp( - atmY0 / atmH ) - exp( - atmY1 / atmH ) ) / atmDy;
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, 1.0 - exp( - atmTau ) );
#endif
`;
  return {
    variant: { id, ...v, beta0 },
    fog: () => new THREE.FogExp2(v.airlight, beta0),
    background: () => new THREE.Color(v.background)
  };
}
