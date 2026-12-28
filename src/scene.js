// Escena WebGL: la tiara del logo oficial en oro, un abanico de uñas, la hiedra del salón y la uña que se pinta con el scroll.
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { tiaraLogo } from './logo.mjs';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const seg = (x, a, b) => ease(clamp((x - a) / (b - a)));

const SHAPES = {
  almendra: { len: 1.12, from: 0.42, f: (t) => Math.pow(1 - Math.pow(t, 2.1), 0.72) },
  ovalada: { len: 0.95, from: 0.6, f: (t) => Math.sqrt(1 - Math.pow(t, 2.3)) },
  cuadrada: { len: 0.92, from: 0.5, f: (t) => Math.pow(1 - Math.pow(t, 22), 0.5) },
  bailarina: { len: 1.18, from: 0.34, f: (t) => mix(1, 0.5, t) * Math.pow(1 - Math.pow(t, 40), 0.5) },
  stiletto: { len: 1.26, from: 0.28, f: (t) => Math.pow(1 - Math.pow(t, 1.25), 0.92) },
};
const TIARA = 3.75;
const ROWS = 84;
const RING = 44;
const V = Array.from({ length: ROWS + 1 }, (_, i) => (1 - Math.cos((Math.PI * i) / ROWS)) / 2);
const PROFILE = Object.fromEntries(Object.entries(SHAPES).map(([k, s]) => [k, {
  len: s.len,
  w: V.map((v) => (v < 0.2 ? Math.pow(1 - Math.pow(1 - v / 0.2, 2.2), 0.5) : 1) * (v > s.from ? s.f((v - s.from) / (1 - s.from)) : 1)),
}]));

function nailGeometry() {
  const g = new THREE.BufferGeometry();
  const n = (ROWS + 1) * RING;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const uv = new Float32Array(n * 2);
  const idx = [];
  for (let r = 0; r <= ROWS; r++) {
    for (let k = 0; k < RING; k++) {
      const u = k < RING / 2 ? -1 + (4 * k) / RING : 3 - (4 * k) / RING;
      uv.set([u, V[r]], (r * RING + k) * 2);
      if (r < ROWS) {
        const a = r * RING + k, b = r * RING + ((k + 1) % RING), c = a + RING, d = b + RING;
        idx.push(a, b, c, b, d, c);
      }
    }
  }
  g.setAttribute('aNail', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// Mezcla dos formas y reescribe los vértices. y = 0 es la cutícula.
function writeNail(g, a, b, t, thick = 1) {
  const A = PROFILE[a], B = PROFILE[b], p = g.attributes.position.array;
  const L = 2.3 * mix(A.len, B.len, t), W = 0.58, spread = 1.15, sinS = Math.sin(spread), cosS = Math.cos(spread);
  for (let r = 0; r <= ROWS; r++) {
    const v = V[r], hw = W * mix(A.w[r], B.w[r], t);
    const th = 0.075 * thick * Math.sqrt(clamp(hw / W)) * Math.sqrt(clamp(v / 0.05)) * Math.sqrt(clamp((1 - v) / 0.03));
    const arch = mix(W, hw, 0.75) * 0.62, bend = -0.3 * Math.pow(v - 0.3, 2) * L * 0.5;
    for (let k = 0; k < RING; k++) {
      const top = k < RING / 2, u = top ? -1 + (4 * k) / RING : 3 - (4 * k) / RING, i = (r * RING + k) * 3;
      const lip = Math.sqrt(Math.max(0, 1 - u * u * u * u));
      p[i] = (hw * Math.sin(u * spread)) / sinS;
      p[i + 1] = v * L;
      p[i + 2] = arch * (Math.cos(u * spread) - cosS) + bend + (top ? th : -th * 0.6) * lip;
    }
  }
  g.attributes.position.needsUpdate = true;
  g.computeVertexNormals();
  g.computeBoundingSphere();
}

function nailMaterial(color, paint = 1) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide });
  const u = {
    uColor: { value: new THREE.Color(color) }, uTip: { value: new THREE.Color('#fffaf6') },
    uPaint: { value: paint }, uFrench: { value: 0 }, uGlitter: { value: 0 }, uMatte: { value: 0 }, uCoat: { value: 1 }, uCuticle: { value: 0 },
  };
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aNail; varying vec2 vNail;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvNail = aNail;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vNail;
        uniform vec3 uColor, uTip; uniform float uPaint, uFrench, uGlitter, uMatte, uCoat, uCuticle;
        float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float gPaint; float gSpark;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float u2 = vNail.x * vNail.x;
        vec3 natural = mix(vec3(.80,.35,.31), vec3(.86,.44,.39), smoothstep(-.2,.8,vNail.y));
        float moon = 1. - smoothstep(.75, 1.05, length(vec2(vNail.x / .72, (vNail.y - .02) / .17)));
        natural = mix(natural, vec3(.95,.70,.64), moon * .8 * (1. - uCuticle));
        natural = mix(natural, vec3(.95,.86,.78), smoothstep(.0, .035, vNail.y - (.8 - .12 * u2)) * .9);
        float skin = 1. - smoothstep(0., .03, vNail.y - uCuticle * (.13 + .05 * u2 + .012 * sin(vNail.x * 14.)));
        natural = mix(natural, vec3(.62,.24,.18), skin * step(.001, uCuticle));
        float edge = uPaint * 1.14 - .07 + .022 * sin(vNail.x * 8. + 1.) + .012 * sin(vNail.x * 21.);
        gPaint = 1. - smoothstep(edge - .006, edge + .006, vNail.y);
        vec3 lac = mix(uColor, uTip, uFrench * smoothstep(0., .008, vNail.y - (.79 - .15 * u2)));
        vec2 grid = vNail * vec2(62., 200.); vec2 cell = floor(grid);
        float flake = 1. - smoothstep(.3, .5, length(fract(grid) - .5 - (vec2(h21(cell + 4.), h21(cell + 5.)) - .5) * .35));
        gSpark = h21(cell) * flake * uGlitter * gPaint;
        lac = mix(lac, mix(lac, vec3(1., .93, .75), .75), step(.62, h21(cell + 7.)) * flake * uGlitter);
        lac *= 1. - .25 * smoothstep(edge - .05, edge, vNail.y) * step(uPaint, .995);
        diffuseColor.rgb = mix(natural, lac, gPaint);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(mix(.62, .3, uCoat), mix(.26, .62, uMatte), gPaint);`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = gSpark > .35 * uGlitter && uGlitter > 0. ? .8 * uGlitter * gPaint : 0.;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + (vec3(h21(cell + 1.), h21(cell + 2.), h21(cell + 3.)) - .5) * 1.2 * flake * uGlitter * gPaint);`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        material.clearcoat *= mix(uCoat, 1. - uMatte, gPaint);`);
  };
  return m;
}

// Estudio virtual: cajas de luz que dibujan los brillos sobre el esmalte.
function studio(renderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color('#16241c');
  const box = (x, y, z, w, h, color, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  box(-5, 2, 4, 1.6, 7, '#ffffff', 9);
  box(5.5, 1, 3, 0.9, 6, '#ffe9c9', 8);
  box(0, 7, 1, 7, 3, '#fff4ea', 5);
  box(0, 0, -7, 9, 5, '#e9b8a8', 1.4);
  box(0, -6, 3, 8, 3, '#d9a24a', 1);
  box(1.5, 3.4, 8, 7, 3.4, '#ffe6b8', 2.2);
  const pm = new THREE.PMREMGenerator(renderer);
  const t = pm.fromScene(s, 0.02).texture;
  pm.dispose();
  return t;
}

// Hoja de hiedra: cinco lóbulos en punta, colgando desde el pecíolo.
function leafGeometry() {
  const half = [[0.1, 0.1], [0.34, 0.16], [0.3, -0.04], [0.62, -0.14], [0.36, -0.36], [0.24, -0.62]];
  const pts = [[0, 0], ...half, [0, -1.05], ...half.map(([x, y]) => [-x, y]).reverse()];
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  for (let k = 1; k <= pts.length; k++) {
    const [px, py] = pts[k - 1], [x, y] = pts[k % pts.length];
    sh.quadraticCurveTo(((px + x) / 2) * 1.08, (py + y) / 2 + 0.02, x, y);
  }
  const g = new THREE.ShapeGeometry(sh, 4);
  const p = g.attributes.position;
  for (let n = 0; n < p.count; n++) p.setZ(n, Math.abs(p.getX(n)) * 0.4 - Math.pow(p.getY(n) + 0.3, 2) * 0.35);
  g.computeVertexNormals();
  return g;
}

// Tiara del logo: se extruye el trazo oficial y se curva como una diadema.
function tiaraGeometry(width) {
  const svg = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${tiaraLogo.d}"/></svg>`);
  const shapes = svg.paths.flatMap((p) => p.toShapes());
  const g = new THREE.ExtrudeGeometry(shapes, { depth: 26, bevelEnabled: true, bevelThickness: 9, bevelSize: 5, bevelSegments: 4, curveSegments: 10 });
  g.translate(-tiaraLogo.w / 2, -tiaraLogo.h, -13);
  g.rotateX(Math.PI);
  g.scale(width / tiaraLogo.w, width / tiaraLogo.w, width / tiaraLogo.w);
  const p = g.attributes.position, n = g.attributes.normal, R = width * 0.62;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) / R, r = R + p.getZ(i), c = Math.cos(a), s = Math.sin(a), nx = n.getX(i), nz = n.getZ(i);
    p.setX(i, s * r);
    p.setZ(i, c * r - R);
    n.setX(i, nx * c + nz * s);
    n.setZ(i, nz * c - nx * s);
  }
  return g;
}

export function createScene(canvas, { calm }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.environment = studio(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.z = 14;
  const key = new THREE.DirectionalLight('#fff1e2', 1.6);
  key.position.set(-3, 5, 6);
  scene.add(key);

  // Tiara
  const gold = new THREE.MeshStandardMaterial({ color: '#f3cd74', metalness: 1, roughness: 0.27, emissive: '#6b4710', emissiveIntensity: 0.55 });
  const crown = new THREE.Group();
  scene.add(crown);
  const tiara = new THREE.Mesh(tiaraGeometry(TIARA), gold);
  scene.add(tiara);
  // Abanico de uñas detrás de la tiara. La del centro es la protagonista.
  const R = 1.42, N = 9, tones = ['#eeb0a8', '#c9246d', '#d9a437', '#0f5a3a'];
  const nails = [];
  for (let i = 0; i < N; i++) {
    const from = i - (N - 1) / 2;
    if (!from) continue;
    const a = Math.PI / 2 - from * 0.335, t = Math.abs(from) - 1;
    const g = nailGeometry();
    writeNail(g, 'almendra', 'almendra', 0);
    const mesh = new THREE.Mesh(g, nailMaterial(tones[t]));
    const paint = mesh.material.userData.u;
    paint.uFrench.value = +(t === 0);
    paint.uGlitter.value = +(t === 2);
    mesh.scale.setScalar(0.6 - t * 0.035);
    crown.add(mesh);
    nails.push({ mesh, a, k: (i * 7) % 5, z: -0.38 - (t % 2 ? 0.02 : 0.16) });
  }

  // Uña protagonista: es la central de la tiara
  const heroG = nailGeometry();
  const heroM = nailMaterial('#8f1026');
  const hero = new THREE.Mesh(heroG, heroM);
  scene.add(hero);
  const U = heroM.userData.u;

  // Hiedra y pétalos
  const STR = 22, PER = 17, leaves = new THREE.InstancedMesh(leafGeometry(), new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide, envMapIntensity: 0.6 }), STR * PER);
  leaves.frustumCulled = false;
  scene.add(leaves);
  const rnd = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
  const strands = Array.from({ length: STR }, (_, i) => {
    const x = (i / (STR - 1)) * 2 - 1;
    return { x: x + (rnd(i) - 0.5) * 0.06, len: 0.8 + 3.1 * Math.pow(Math.abs(x), 1.6) + rnd(i + 40) * 0.9, z: -1.6 + rnd(i + 9) * 3.4, ph: rnd(i + 70) * 6 };
  });
  const tint = new THREE.Color();
  for (let i = 0; i < STR * PER; i++) {
    const flower = rnd(i + 200) > 0.9;
    leaves.setColorAt(i, flower ? tint.set(rnd(i) > 0.5 ? '#e0357f' : '#f48ab4') : tint.setHSL(0.33 + rnd(i) * 0.06, 0.55, 0.07 + rnd(i + 5) * 0.13));
  }
  const PET = 46;
  const petalG = new THREE.SphereGeometry(0.13, 10, 8);
  petalG.scale(1, 1.35, 0.12);
  const petals = new THREE.InstancedMesh(petalG, new THREE.MeshStandardMaterial({ color: '#df3d86', roughness: 0.6, side: THREE.DoubleSide }), PET);
  petals.frustumCulled = false;
  scene.add(petals);

  const O = new THREE.Object3D(), a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), E = new THREE.Euler(), sc = new THREE.Vector3();
  let halfW = 5, halfH = 3.75, wide = true, vh = 1, spin = 0, spinV = 0, burst = 0, last = '', time = 0;
  const cur = { shapeA: 'almendra', shapeB: 'almendra', t: 1 };
  const look = { x: 0, y: 0 };
  const pick = { color: new THREE.Color('#c9246d'), french: 0, glitter: 0, matte: 0 };

  function resize() {
    const w = innerWidth, h = innerHeight;
    vh = h;
    renderer.setPixelRatio(Math.min(devicePixelRatio, w < 800 ? 1.6 : 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    halfW = halfH * camera.aspect;
    wide = w / h > 0.95;
  }
  resize();

  // s: { hero: 0..1, step: 0..5, exit: px recorridos tras el configurador, px, py: puntero -1..1 }
  function render(s, dt) {
    time += calm ? 0 : dt;
    spinV *= Math.exp(-dt * 2.2);
    spin += spinV * dt;
    if (Math.abs(spinV) < 0.4 && s.hero < 0.02) spin *= Math.exp(-dt * 1.2); // vuelve a mirar de frente
    look.x += (s.px - look.x) * (1 - Math.exp(-dt * 5));
    look.y += (s.py - look.y) * (1 - Math.exp(-dt * 5));
    burst = Math.max(0, burst - dt * 0.35);

    const out = ease(clamp(s.hero)), k = wide ? 1 : clamp(halfW / 2.95, 0.5, 1);
    crown.visible = s.hero < 0.995;
    crown.position.set(0, wide ? -0.02 : 0.72, 0);
    crown.scale.setScalar(k * 0.98);
    crown.rotation.set(0.04 + look.y * 0.1, spin + look.x * 0.32 + Math.sin(time * 0.5) * 0.14, 0);
    for (const n of nails) {
      const r = R + out * (5 + n.k * 0.8);
      n.mesh.position.set(Math.cos(n.a) * r, Math.sin(n.a) * r, n.z + out * (2 + n.k));
      n.mesh.rotation.set(-0.08 + out * (1.5 + n.k * 0.5), out * n.k, n.a - Math.PI / 2 + out * (n.k - 2));
    }
    // La tiara vuela hasta el logo de la cabecera
    const fly = ease(clamp(s.hero * 1.25)), dock = s.dock;
    tiara.visible = fly < 0.995;
    tiara.position.set(mix(0, dock.x * halfW, fly), mix(crown.position.y - 0.74 * k, dock.y * halfH, fly) + Math.sin(fly * Math.PI) * 0.5, 0.35 * (1 - fly));
    tiara.scale.setScalar(k * mix(1, (dock.w * halfW * 2) / (TIARA * k), fly));
    tiara.rotation.set(crown.rotation.x * (1 - fly), crown.rotation.y * (1 - fly) + fly * Math.PI * 2, 0);

    // Uña central: de la tiara al primer plano
    crown.updateMatrixWorld();
    a3.set(0, R, -0.3).applyMatrix4(crown.matrixWorld);
    qa.setFromEuler(crown.rotation).multiply(qb.setFromEuler(E.set(-0.08, 0, 0)));
    const t = ease(s.panel), big = wide ? 1.75 : mix(1.12, 0.74, t), x = wide ? halfW * 0.24 : 0, y = (wide ? -2.25 : mix(-0.55, 0.95, t)) + (s.exit / vh) * halfH * 2;
    b3.set(x, y, 1);
    const st = s.step, wob = Math.sin(time * 0.7) * 0.06;
    qb.setFromEuler(E.set(-0.05 + look.y * 0.15, -0.35 + look.x * 0.45 + wob + seg(st, 1, 2) * 0.5 - seg(st, 3, 4) * 0.35, 0.06 + seg(st, 0.6, 1.4) * -0.12));
    hero.position.lerpVectors(a3, b3, out);
    hero.position.z += Math.sin(out * Math.PI) * 1.6;
    hero.quaternion.slerpQuaternions(qa, qb, out);
    hero.scale.setScalar(mix(0.62 * k * 0.98, big, out));

    // Ritual: 0 retirar, 1 limar, 2 cutícula, 3 base, 4 color
    const inTuya = st >= 4.98;
    U.uPaint.value = st < 3.9 ? 1 - seg(st, 0.05, 0.8) : seg(st, 4, 4.85);
    if (U.uPaint.value < 0.001) U.uPaint.value = -0.1;
    U.uColor.value.set('#8f1026');
    if (st > 3) U.uColor.value.copy(pick.color);
    U.uCuticle.value = s.hero < 0.5 ? 0 : 1 - seg(st, 2.05, 2.8);
    U.uCoat.value = s.hero < 0.3 ? 1 : seg(st, 3.05, 3.7);
    const on = inTuya ? 1 : 0, f = 1 - Math.exp(-dt * 7);
    U.uFrench.value += (pick.french * on - U.uFrench.value) * f;
    U.uGlitter.value += (pick.glitter * on - U.uGlitter.value) * f;
    U.uMatte.value += (pick.matte * on - U.uMatte.value) * f;
    let A = 'almendra', B = 'cuadrada', T = seg(s.hero, 0.3, 0.9);
    if (st > 0.9) { A = 'cuadrada'; B = 'almendra'; T = seg(st, 1.05, 1.8); }
    if (inTuya) { cur.t = Math.min(1, cur.t + dt * 2.6); A = cur.shapeA; B = cur.shapeB; T = ease(cur.t); }
    const thick = 0.75 + seg(st, 3.05, 3.7) * 0.75, sig = A + B + T.toFixed(3) + thick.toFixed(2);
    if (sig !== last) { writeNail(heroG, A, B, T, thick); last = sig; }

    // Hiedra
    leaves.visible = s.hero < 0.98;
    if (leaves.visible) {
      let i = 0;
      for (const g of strands) {
        const X = g.x * (halfW + 0.3), len = g.len * (wide ? 1 : 0.72);
        for (let j = 0; j < PER; j++, i++) {
          const v = j / (PER - 1), sway = Math.sin(time * 0.8 + g.ph + v * 2.2) * 0.16 * v + look.x * 0.12 * v * (g.z + 2);
          O.position.set(X + sway + (j % 2 ? 0.13 : -0.13), halfH + 0.35 - v * len + out * (5 + g.z), g.z);
          O.rotation.set(0.25 + rnd(i) * 0.5, (j % 2 ? 0.5 : -0.5) + sway, (j % 2 ? 0.7 : -0.7) + sway);
          O.scale.setScalar((0.36 + rnd(i + 90) * 0.26) * (1 - v * 0.4));
          O.updateMatrix();
          leaves.setMatrixAt(i, O.matrix);
        }
      }
      leaves.instanceMatrix.needsUpdate = true;
    }
    petals.visible = burst > 0 || (!calm && s.hero < 0.98);
    if (petals.visible) {
      const amount = burst > 0 ? PET : 14, H = halfH * 2 + 1.4;
      for (let i = 0; i < PET; i++) {
        const sp = (0.35 + rnd(i) * 0.5) * (burst > 0 ? 3 : 1), yy = (rnd(i + 8) * H + time * sp) % H;
        O.position.set((rnd(i + 3) * 2 - 1) * halfW + Math.sin(time + i) * 0.3, halfH + 0.7 - yy, -1 + rnd(i + 4) * 4);
        O.rotation.set(time * 0.9 + i, time * 0.6 + i * 2, i);
        O.scale.setScalar(i < amount ? 0.6 + rnd(i + 6) * 0.7 : 0);
        O.updateMatrix();
        petals.setMatrixAt(i, O.matrix);
      }
      petals.instanceMatrix.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }

  return {
    render, resize,
    push(v) { spinV = clamp(spinV + v, -14, 14); },
    burst() { burst = 1; },
    color(hex) { pick.color.set(hex); },
    shape(name) { if (name !== cur.shapeB) { cur.shapeA = cur.shapeB; cur.shapeB = name; cur.t = 0; } },
    finish(name) { pick.french = +(name === 'francesa'); pick.glitter = +(name === 'purpurina'); pick.matte = +(name === 'mate'); },
  };
}
