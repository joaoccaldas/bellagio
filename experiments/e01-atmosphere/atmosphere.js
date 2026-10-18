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
  E: { label: 'As D, with clear-sky airlight used for both haze and horizon', visibilityM: 120000, scaleHeightM: 1200, airlight: 0xaebdcc, background: 0xaebdcc }
};

export function applyAtmosphere(THREE, id) {
  const v = VARIANTS[id];
  if (!v) throw new Error('Unknown E01 variant ' + id);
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
