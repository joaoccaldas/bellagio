/**
 * @file materials.js
 * @governance ond.ai · Spatial Division · Bellagio & Strip Digital Twin
 * @purpose Custom GLSL shaders, lightmap decoders, interior-mapped curtain-wall glass,
 *          Chihuly Fiori di Como generator, multi-octave Lake Bellagio water shader,
 *          Mojave desert twilight dome, and Contrast-Adaptive Sharpening (CAS) grade pass.
 * @line_budget < 500 LOC (enforced by scripts/validate_governance.py)
 */

import * as THREE from 'three';

/**
 * Dual-lightmap (day/night) Cycles material with smooth quadratic decoding
 * and subtle warm micro-contrast enhancement.
 */
export function bakedMaterial(group, lm, bakedMats) {
  const m = new THREE.MeshBasicMaterial({ map: lm[group]?.day || null });
  m.userData.u = {
    uNightMap: { value: lm[group]?.night || lm[group]?.day },
    uMix: { value: 0 },
    uGain: { value: 1.04 },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, m.userData.u);
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uNightMap;
        uniform float uMix, uGain;
        vec3 dec(vec3 e){
          vec3 e2 = e * e;
          return e2 / max(vec3(1e-4), 1.0 - e2);
        }`
      )
      .replace(
        '#include <map_fragment>',
        `vec3 dayL = dec(texture2D(map, vMapUv).rgb);
         vec3 nightL = dec(texture2D(uNightMap, vMapUv).rgb);
         vec3 lit = mix(dayL, nightL, uMix) * uGain;
         // Subtle warm architectural shadow lift in interiors
         diffuseColor.rgb = max(lit, vec3(0.0035, 0.003, 0.0025));`
      );
  };
  m.name = 'baked_' + group;
  bakedMats.push(m);
  return m;
}

/**
 * Hotel curtain-wall glass: sky/environment reflection + parallax interior-mapped rooms
 * (4 rooms per window opening, bronze mullions, sheer curtains, warm night lamps).
 */
export function roomGlass(village = false) {
  const m = new THREE.MeshStandardMaterial({
    color: 0x0a0f12,
    roughness: 0.05,
    metalness: 0.08,
    envMapIntensity: 1.15,
  });
  m.userData.u = {
    uNight: { value: 0 },
    uTime: { value: 0 },
    uVillage: { value: village ? 1 : 0 },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, m.userData.u);
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec2 uv1; varying vec2 vWin; varying vec2 vR; varying vec3 vWP;'
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvWin = uv; vR = uv1; vWP = (modelMatrix * vec4(position, 1.0)).xyz;'
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uNight, uTime, uVillage;
        varying vec2 vWin; varying vec2 vR; varying vec3 vWP;
        float hh(float x){ return fract(sin(x * 127.1) * 43758.5453); }
        float frameMask(){
          vec2 w = fwidth(vWin) * 1.5;
          float arcade = step(0.64, vR.y) * (1.0 - uVillage);
          float edge = 1.0 - smoothstep(0.0, w.x + 0.018, min(vWin.x, 1.0 - vWin.x))
                           * smoothstep(0.0, w.y + 0.012, min(vWin.y, 1.0 - vWin.y));
          float bar = 1.0 - smoothstep(0.012, 0.012 + w.x, abs(vWin.x - 0.5));
          float tv = arcade > 0.5 ? 0.385 : 0.5;
          float tr = (1.0 - uVillage) * (1.0 - smoothstep(0.02, 0.02 + w.y, abs(vWin.y - tv)));
          return clamp(max(max(edge, bar), tr), 0.0, 1.0);
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float fm = frameMask();
        roughnessFactor = mix(roughnessFactor, 0.42, fm);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.04, 0.03, 0.022), fm);`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          vec2 q2 = floor(vWin * 2.0);
          float q = q2.x + 2.0 * q2.y;
          float r = hh(vR.x * 71.3 + q * 3.7);
          vec2 f = fract(vWin * 2.0) * 2.0 - 1.0;
          vec3 N = normalize(cross(dFdx(vWP), dFdy(vWP)));
          vec3 up = vec3(0.0, 1.0, 0.0);
          vec3 T = normalize(cross(up, N));
          vec3 B = up;
          vec3 V = normalize(vWP - cameraPosition);
          vec3 d = vec3(dot(V, T), dot(V, B), dot(V, -N));
          d.z = max(d.z, 0.05);
          float depth = 3.2;
          vec3 o = vec3(f, 0.0);
          vec3 tt = (sign(d) - o) / d;
          tt.z = depth / d.z;
          float t = min(min(tt.x, tt.y), tt.z);
          vec3 hit = o + d * t;
          vec3 wallCol = mix(vec3(0.58, 0.44, 0.30), vec3(0.44, 0.38, 0.32), hh(r * 9.1));
          vec3 room = t == tt.z
            ? wallCol * (0.82 + 0.18 * sin(hit.x * 3.0))
            : (t == tt.y ? (hit.y > 0.0 ? vec3(0.72, 0.64, 0.52) : vec3(0.26, 0.17, 0.11)) : wallCol * 0.76);
          float depthFade = 1.0 - hit.z / depth * 0.45;
          float lit = step(r, 0.34) * uNight;
          float curtain = smoothstep(0.55 + 0.35 * hh(r * 3.3), 0.6 + 0.35 * hh(r * 3.3), abs(f.x));
          vec3 lamp = vec3(1.0, 0.74, 0.44) * (1.15 + 0.5 * hh(r * 5.1));
          vec3 inside = room * depthFade * (lit * lamp * 1.7 + 0.04 + (1.0 - uNight) * 0.14);
          inside = mix(inside, vec3(0.86, 0.74, 0.54) * (lit * 1.25 + 0.06 + (1.0 - uNight) * 0.25), curtain * 0.8);
          totalEmissiveRadiance += inside * (1.0 - fm);
        }`
      );
  };
  return m;
}

/**
 * Procedural Las Vegas Strip resort facade materials with illuminated night windows.
 */
export function cityMaterial(kind) {
  const glass = kind === 'glass', castle = kind === 'castle', gold = kind === 'gold';
  const steel = kind === 'steel', coaster = kind === 'coaster', neon = kind === 'neon';
  const color = coaster
    ? 0xd92520
    : steel
      ? 0xd0d5da
      : neon
        ? 0xffea70
        : gold
          ? 0xd4af37
          : glass
            ? 0x14181c
            : castle
              ? 0xc4a07a
              : 0x8d8880;
  const roughness = coaster || glass ? 0.18 : gold ? 0.12 : steel ? 0.30 : 0.70;
  const metalness = gold ? 0.88 : steel ? 0.76 : glass || coaster ? 0.52 : 0.04;
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: neon ? new THREE.Color(0xffdf55) : new THREE.Color(0x000000),
    emissiveIntensity: neon ? 2.6 : 0,
  });
  if (!coaster && !steel && !neon) {
    m.userData.u = { uNight: { value: 0 } };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, m.userData.u);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCity;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCity = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uNight; varying vec3 vCity;
          float ch(float x){ return fract(sin(x * 127.1) * 43758.5453); }`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          float row = floor(vCity.y / 3.3);
          float col = floor((vCity.x - vCity.z) / 4.4);
          vec2 f = vec2(fract((vCity.x - vCity.z) / 4.4), fract(vCity.y / 3.3));
          float pane = step(0.14, f.x) * step(f.x, 0.86) * step(0.2, f.y) * step(f.y, 0.9);
          float lit = step(0.58, ch(row * 13.1 + col * 7.7)) * pane * uNight;
          totalEmissiveRadiance += vec3(1.0, 0.77, 0.44) * lit * 1.65;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.32, pane * (1.0 - uNight));`
        );
    };
  }
  return m;
}

/**
 * Dale Chihuly's Fiori di Como ceiling sculpture (ruffled Persian saucers + twisted horns).
 */
export function chihuly(pieces, W) {
  const pos = [], col = [], idx = [];
  const n = 18;
  for (const [x, y, z, R, ta, tb, r, g, b, horn] of pieces) {
    const ax = new THREE.Vector3(Math.sin(ta) * Math.cos(tb), Math.sin(ta) * Math.sin(tb), -Math.cos(ta));
    const u = new THREE.Vector3(1, 0, 0);
    if (Math.abs(ax.x) > 0.9) u.set(0, 1, 0);
    u.sub(ax.clone().multiplyScalar(u.dot(ax))).normalize();
    const v = ax.clone().cross(u).normalize();
    const base = pos.length / 3, c = new THREE.Vector3(x, y, z);
    const push = (p) => {
      const w = W(p.x, p.y, p.z);
      pos.push(w.x, w.y, w.z);
      col.push(r, g, b);
    };
    let rings;
    if (horn) {
      rings = 7;
      const Lh = R * 3.2;
      for (let k = 0; k < rings; k++) {
        const t = k / (rings - 1), rr = R * 0.35 * (1 - t) + 0.01;
        for (let j = 0; j < n; j++) {
          const a = (j / n) * 6.2832 + t * 2.5, s = rr * (1 + 0.25 * Math.sin(a * 3));
          push(c.clone().addScaledVector(ax, Lh * t).addScaledVector(u, Math.cos(a) * s).addScaledVector(v, Math.sin(a) * s));
        }
      }
    } else {
      rings = 4;
      for (let k = 0; k < rings; k++) {
        const t = (k + 1) / rings, rr = R * t;
        for (let j = 0; j < n; j++) {
          const a = (j / n) * 6.2832;
          const ruf = 0.18 * R * t * t * Math.sin(a * 7 + x * 3);
          const dep = R * 0.45 * t * t + ruf;
          push(c.clone().addScaledVector(u, Math.cos(a) * rr).addScaledVector(v, Math.sin(a) * rr).addScaledVector(ax, dep));
        }
      }
      const ci = pos.length / 3;
      push(c);
      for (let j = 0; j < n; j++) idx.push(ci, base + ((j + 1) % n), base + j);
    }
    for (let k = 0; k < rings - 1; k++) {
      for (let j = 0; j < n; j++) {
        const a = base + k * n + j, b2 = base + k * n + ((j + 1) % n);
        idx.push(a, b2, b2 + n, a, b2 + n, a + n);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.12,
    metalness: 0.02,
    side: THREE.DoubleSide,
    envMapIntensity: 0.95,
  });
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance = vColor.rgb * (1.2 + 0.65 * (1.0 - abs(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)))));'
    );
  };
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'Fiori di Como';
  return mesh;
}

/**
 * Multi-octave Lake Bellagio planar reflection water shader with capillary waves and night gold shimmer.
 */
export const WATER_SHADER = {
  name: 'LakeWater',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uTime: { value: 0 },
    uNight: { value: 0 },
    uDeep: { value: new THREE.Color(0x093c3a) },
    uSky: { value: new THREE.Color(0x88aacc) },
  },
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vW;
    void main(){
      vUv = textureMatrix * vec4(position, 1.0);
      vW = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform vec3 color, uDeep, uSky;
    uniform sampler2D tDiffuse;
    uniform float uTime, uNight;
    varying vec4 vUv;
    varying vec3 vW;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y);
    }
    void main(){
      vec2 p = vW.xz;
      vec2 w = vec2(
        n(p * 0.35 + uTime * 0.12) + n(p * 1.15 - uTime * 0.22) * 0.5 + n(p * 2.7 + uTime * 0.35) * 0.22,
        n(p * 0.33 - uTime * 0.10 + 7.0) + n(p * 1.3 + uTime * 0.17 + 3.0) * 0.5 + n(p * 2.9 - uTime * 0.31) * 0.22
      ) - 0.86;
      vec4 uv = vUv;
      uv.xy += w * 0.032 * uv.w;
      vec3 refl = texture2DProj(tDiffuse, uv).rgb;
      vec3 V = normalize(cameraPosition - vW);
      float fres = 0.05 + 0.95 * pow(1.0 - max(V.y, 0.0), 4.6);
      vec3 base = mix(uDeep, uDeep * 0.16 + vec3(0.015, 0.022, 0.028), uNight);
      float sparkle = smoothstep(0.32, 0.55, w.x * w.y) * (0.25 + 0.55 * uNight);
      vec3 col = mix(base, refl * color, clamp(fres + 0.26, 0.0, 1.0)) + vec3(1.0, 0.84, 0.55) * sparkle * 0.08;
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

/**
 * Cinema Color Grade + Contrast-Adaptive Micro-Sharpening (CAS) post-processing shader.
 */
export function makeGradeShader(coarse) {
  return {
    uniforms: {
      tDiffuse: { value: null },
      uVig: { value: coarse ? 0.24 : 0.36 },
      uTime: { value: 0 },
      uGrain: { value: coarse ? 0.04 : 0.11 },
      uSharp: { value: coarse ? 0.18 : 0.28 },
      uRes: { value: new THREE.Vector2(1, 1) },
    },
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float uVig, uTime, uGrain, uSharp;
      uniform vec2 uRes;
      varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 c = vUv - 0.5;
        float r = length(c);
        vec2 px = 1.0 / max(uRes, vec2(1.0));
        vec3 col = vec3(
          texture2D(tDiffuse, vUv + c * 0.0009 * r).r,
          texture2D(tDiffuse, vUv).g,
          texture2D(tDiffuse, vUv - c * 0.0009 * r).b
        );
        // Subtle 4-tap unsharp mask for crisp architectural details & photo frames
        vec3 blur = 0.25 * (
          texture2D(tDiffuse, vUv + vec2(px.x, 0.0)).rgb +
          texture2D(tDiffuse, vUv - vec2(px.x, 0.0)).rgb +
          texture2D(tDiffuse, vUv + vec2(0.0, px.y)).rgb +
          texture2D(tDiffuse, vUv - vec2(0.0, px.y)).rgb
        );
        col = mix(col, col + (col - blur) * 1.35, uSharp);
        col *= mix(1.0, smoothstep(0.96, 0.24, r), uVig);
        col += (h(vUv * uRes + fract(uTime * 7.0)) - 0.5) * 0.025 * uGrain;
        gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
      }`,
  };
}
