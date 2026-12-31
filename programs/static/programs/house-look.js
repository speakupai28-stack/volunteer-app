// How the magic house looks: surfaces, reflections, shaded corners, glow and colour grading.
// house.js builds the castle and the library, and decides what happens when you press things.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const part = v => v - Math.floor(v);

/* ==================== Surfaces, made with maths so there are no pictures to download ==================== */
const TABLE = new Float32Array(256), ORDER = new Uint8Array(512);
{ let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 256; i++) { TABLE[i] = r(); ORDER[i] = i; } for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ORDER[i], ORDER[j]] = [ORDER[j], ORDER[i]]; } for (let i = 0; i < 256; i++) ORDER[i + 256] = ORDER[i]; }
const dice = (x, y, s = 0) => TABLE[ORDER[ORDER[(x + s * 17) & 255] + (y & 255)]];
function noise(u, v, px, py, s) {                                    // smooth random bumps that repeat without a seam
  const x = u * px, y = v * py, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b);
  const x0 = ((i % px) + px) % px, x1 = (x0 + 1) % px, y0 = ((j % py) + py) % py, y1 = (y0 + 1) % py;
  return mix(mix(dice(x0, y0, s), dice(x1, y0, s), p), mix(dice(x0, y1, s), dice(x1, y1, s), p), q);
}
function rough(u, v, px, py, layers, s = 0) { let sum = 0, amp = 0.5, all = 0; for (let i = 0; i < layers; i++) { sum += noise(u, v, px, py, s + i) * amp; all += amp; amp /= 2; px *= 2; py *= 2; } return sum / all; }

/* draw(u, v, out) fills out = [red, green, blue, height, roughness] for one dot of the surface */
function bake(size, bump, draw) {
  const color = new Uint8Array(size * size * 4), normal = new Uint8Array(size * size * 4), gloss = new Uint8Array(size * size * 4), high = new Float32Array(size * size), out = [0, 0, 0, 0, 0];
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    draw(x / size, y / size, out);
    for (let c = 0; c < 3; c++) color[i * 4 + c] = clamp(out[c]) * 255;
    color[i * 4 + 3] = gloss[i * 4 + 3] = 255; high[i] = out[3]; gloss[i * 4 + 1] = clamp(out[4]) * 255;
  }
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const nx = (high[y * size + (x + size - 1) % size] - high[y * size + (x + 1) % size]) * bump, ny = (high[(y + size - 1) % size * size + x] - high[(y + 1) % size * size + x]) * bump, n = 127.5 / Math.hypot(nx, ny, 1);
    normal[i * 4] = nx * n + 127.5; normal[i * 4 + 1] = ny * n + 127.5; normal[i * 4 + 2] = n + 127.5; normal[i * 4 + 3] = 255;
  }
  const texture = (data, space) => { const t = new THREE.DataTexture(data, size, size); if (space) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  return { map: texture(color, true), normalMap: texture(normal), roughnessMap: texture(gloss) };
}

const BAKES = {
  stone: () => bake(512, 5, (u, v, o) => {
    const wob = (rough(u, v, 9, 9, 3, 3) - 0.5) * 0.1, row = Math.floor(v * 8), fy = part(v * 8 + wob * 0.6), x = u * 5 + (row % 2) * 0.5 + wob, col = ((Math.floor(x) % 5) + 5) % 5, fx = part(x);
    const ex = Math.min(fx, 1 - fx), ey = Math.min(fy, 1 - fy) * 0.625, r = 0.09, d = ex < r && ey < r ? r - Math.hypot(r - ex, r - ey) : Math.min(ex, ey), block = smooth(0.012, 0.06, d), id = dice(col, row, 5), grain = rough(u, v, 26, 26, 4, 9), stain = rough(u, v, 3, 3, 4, 20);
    const light = mix(0.6, 0.76 + id * 0.2, block) * mix(0.72, 1.14, grain) * mix(0.82, 1.08, stain), warm = (dice(col, row, 8) - 0.5) * 0.07 * block;
    o[0] = light * (1 + warm); o[1] = light; o[2] = light * (1 - warm * 1.4); o[3] = block * (0.75 + id * 0.2) + grain * 0.42 * (0.4 + block * 0.6); o[4] = mix(0.97, 0.8, block * grain * 1.4);
  }),
  slate: () => bake(512, 5, (u, v, o) => {
    let row = Math.floor(v * 8), fy = part(v * 8), x = u * 8 + (row % 2) * 0.5, fx = part(x), side = Math.min(fx, 1 - fx);
    if (fy < 0.16 * smooth(0.22, 0, side)) { row = (row + 7) % 8; fy = 0.98; x = u * 8 + (row % 2) * 0.5; fx = part(x); side = Math.min(fx, 1 - fx); }
    const id = dice(Math.floor(x) % 8, row, 2), g = rough(u, v, 14, 30, 4, 4), gap = smooth(0.01, 0.045, side), shade = mix(0.42, 1, gap) * mix(1, 0.5, smooth(0.72, 1, fy)), l = (0.66 + id * 0.3) * shade * mix(0.75, 1.15, g);
    o[0] = l * (1 + (id - 0.5) * 0.12); o[1] = l; o[2] = l * (1 - (id - 0.5) * 0.08); o[3] = (1 - fy) * 0.85 + gap * 0.3 + g * 0.22; o[4] = 0.55 + g * 0.35;
  }),
  wood: () => bake(512, 2.4, (u, v, o) => {
    const bend = rough(u, v, 3, 1, 3, 1), ring = 0.5 + 0.5 * Math.sin(6.2832 * (u * 7 + bend * 2.6)), band = rough(u, v, 11, 1, 3, 7), fibre = rough(u, v, 70, 3, 3, 12), pore = smooth(0.7, 0.86, noise(u, v, 150, 9, 30));
    const l = 0.5 + 0.2 * ring * ring + 0.22 * band + 0.24 * fibre - pore * 0.2;
    o[0] = l * 1.03; o[1] = l * 0.98; o[2] = l * 0.92; o[3] = fibre * 0.5 + ring * 0.14 - pore * 0.5; o[4] = 0.42 + fibre * 0.22 + pore * 0.25;
  }),
  floor: () => bake(512, 4, (u, v, o) => {
    const x = u * 6, i = Math.floor(x), fx = part(x), vv = part(v + dice(i, 0, 3)), cut = Math.min(vv, 1 - vv) * 6, seam = smooth(0.006, 0.03, Math.min(fx, 1 - fx)) * smooth(0.006, 0.03, cut), id = dice(i, 1, 4), bend = rough(part(u + id), v, 6, 1, 3, 5), ring = 0.5 + 0.5 * Math.sin(6.2832 * (u * 24 + bend * 3)), fibre = rough(u, v, 90, 4, 3, 13);
    const l = (0.42 + id * 0.22 + ring * 0.12 + fibre * 0.24) * mix(0.25, 1, seam);
    o[0] = l * 1.02; o[1] = l * 0.96; o[2] = l * 0.9; o[3] = seam + fibre * 0.16 + ring * 0.05; o[4] = mix(0.9, 0.26 + fibre * 0.24, seam);
  }),
  leather: () => bake(256, 2.6, (u, v, o) => {
    const a = 1 - Math.abs(2 * rough(u, v, 34, 34, 2, 3) - 1), b = rough(u, v, 5, 5, 4, 8), l = 0.74 + a * 0.12 + b * 0.22; o[0] = o[1] = o[2] = l; o[3] = a * 0.5 + b * 0.2; o[4] = 0.42 + (1 - a) * 0.25 + b * 0.12;
  }),
  plaster: () => bake(256, 2.2, (u, v, o) => { const a = rough(u, v, 22, 22, 4, 6), b = rough(u, v, 3, 3, 4, 2), l = 0.8 + a * 0.12 + b * 0.14; o[0] = o[1] = o[2] = l; o[3] = a * 0.6; o[4] = 0.7 + a * 0.25; }),
  metal: () => bake(256, 1.7, (u, v, o) => { const a = rough(u, v, 9, 9, 3, 4), b = rough(u, v, 60, 60, 2, 8), l = 0.74 + a * 0.2 + b * 0.1; o[0] = o[1] = o[2] = l; o[3] = a * 0.8 + b * 0.12; o[4] = 0.55 + a * 0.35 + b * 0.1; }),
  grass: () => bake(512, 3, (u, v, o) => { const a = rough(u, v, 60, 60, 3, 4), b = rough(u, v, 4, 4, 4, 9), l = 0.45 + a * 0.5; o[0] = l * mix(0.8, 1.15, b); o[1] = l; o[2] = l * 0.8; o[3] = a; o[4] = 0.95; }),
  paper: () => bake(256, 0.9, (u, v, o) => { const a = rough(u, v, 60, 60, 2, 4), b = rough(u, v, 3, 3, 4, 9), l = 0.9 + a * 0.05 + b * 0.07; o[0] = l; o[1] = l * 0.985; o[2] = l * 0.95; o[3] = a; o[4] = 0.92; }),
  edges: () => bake(256, 2, (u, v, o) => { const a = noise(u, v, 2, 120, 4), b = noise(u, v, 5, 60, 6), l = 0.6 + a * 0.3 + b * 0.12; o[0] = l; o[1] = l * 0.96; o[2] = l * 0.87; o[3] = a; o[4] = 0.95; }),
};
const baked = {}, made = {};
/* A real-looking material. size = how many units wide one copy of the surface is */
export function matter(kind, color = "#fff", size = 1, more = {}) {
  const key = kind + color + size + JSON.stringify(more); if (made[key]) return made[key];
  const maps = baked[kind] ??= BAKES[kind](), [across, up] = [size].flat(), own = {}, { bump = 1, ...rest } = more;
  for (const name in maps) { own[name] = maps[name].clone(); own[name].repeat.set(1 / across, 1 / (up ?? across)); own[name].needsUpdate = true; }
  const Kind = "clearcoat" in rest ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial, m = new Kind({ color, ...own, roughness: 1, normalScale: new THREE.Vector2(bump, bump), ...rest });
  m.userData.grain = kind === "wood"; return made[key] = m;
}

/* The little houses: each colour gets the surface it would have in real life */
const REAL = { metal: "#9aa5b1 #8793a1 #5b6b7e #b9bfc7", wood: "#c98d4e #7a4526 #6b4a30 #5b3219 #8a5a34 #d8a25e", grass: "#86bd7d", leather: "#3d5470", brick: "#d9573f #b8402b", varnish: "#e8a13a #7fe3cf #1fae98 #e8622c", dark: "#22344f #1c2f4a", leaf: "#3b8f5c #4da86b" };
const KIND = Object.fromEntries(Object.entries(REAL).flatMap(([kind, list]) => list.split(" ").map(c => [c, kind])));
export function finish(color, kind) {
  switch (kind ?? KIND[color] ?? "plaster") {
    case "roof": return matter("slate", color, 0.95, { bump: 1.3 });
    case "wood": return matter("wood", color, 0.9, { bump: 0.9 });
    case "metal": return matter("metal", color, 0.7, { metalness: 0.9, roughness: 0.5, bump: 0.35 });
    case "dark": return matter("metal", color, 0.5, { metalness: 0.45, roughness: 0.55, bump: 0.3 });
    case "leather": return matter("leather", color, 0.5, { bump: 1.2 });
    case "brick": return matter("stone", color, 1.1, { bump: 0.9 });
    case "grass": return matter("grass", color, 0.8, { bump: 1.2 });
    case "leaf": return matter("grass", color, 0.5, { bump: 1.4 });
    case "varnish": return matter("wood", color, 1.6, { bump: 0.15, clearcoat: 1, clearcoatRoughness: 0.12, roughness: 0.7 });
    case "gloss": return matter("plaster", color, 1, { bump: 0.06, clearcoat: 1, clearcoatRoughness: 0.08, roughness: 0.55 });
    default: return matter("plaster", color, 0.9, { bump: 0.55 });
  }
}

/* ==================== Shapes ==================== */
/* Lays the surface on at its true size, instead of stretching one copy over each side */
function wrapBox(g, [w, h, d], grain, shift) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2), size = [w, h, d], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c);
    const n = [Math.abs(b.x), Math.abs(b.y), Math.abs(b.z)], axis = n.indexOf(Math.max(...n)); let [s, t] = [[2, 1], [0, 2], [0, 1]][axis];
    if (grain && size[s] > size[t]) [s, t] = [t, s];                 // wood grain runs along the length of a board
    for (let k = 0; k < 3; k++) { uv[(i + k) * 2] = p.getComponent(i + k, s) + shift; uv[(i + k) * 2 + 1] = p.getComponent(i + k, t) + shift * 1.7; }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return g;
}
let shift = 0;
export const box = (w, h, d, material, round = 0.03) => wrapBox(new RoundedBoxGeometry(w, h, d, 2, Math.min(round, Math.min(w, h, d) * 0.24)), [w, h, d], material?.userData?.grain, shift = (shift + 0.37) % 5);
export const wrapRound = (g, around, up) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * around, uv.getY(i) * up); return g; };
/* A shape cut out of a solid sheet, with softened edges */
export function cut(shape, depth, round = 0.02, curveSegments = 20) {
  const r = Math.min(round, depth * 0.3), g = new THREE.ExtrudeGeometry(shape, { depth: depth - r * 2, bevelEnabled: r > 0.002, bevelSize: r, bevelOffset: -r, bevelThickness: r, bevelSegments: 2, curveSegments });
  g.translate(0, 0, r - depth / 2); return g;
}
export const turned = (points, around = 40) => { const g = new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), around); return wrapRound(g, 2, 1.5); };   // like wood on a lathe
/* Many copies of one shape. list = [[matrix, colour]] */
export function copies(geometry, material, list, shadow = true) {
  const m = new THREE.InstancedMesh(geometry, material, list.length), c = new THREE.Color();
  list.forEach(([at, color], i) => { m.setMatrixAt(i, at); if (color) m.setColorAt(i, c.set(color)); });
  m.castShadow = shadow; m.receiveShadow = true; return m;
}
const spot = new THREE.Object3D();
export const place = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { spot.position.set(x, y, z); spot.rotation.set(rx, ry, rz, "YXZ"); spot.scale.set(sx, sy, sz); spot.updateMatrix(); return spot.matrix.clone(); };

/* Leaves, bushes and fir trees */
const leafShape = new THREE.BufferGeometry(); leafShape.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, -0.42, 0.45, 0.14, 0, 1, -0.06, 0.42, 0.45, 0.14], 3)); leafShape.setAttribute("uv", new THREE.Float32BufferAttribute([0.5, 0, 0, 0.5, 0.5, 1, 1, 0.5], 2)); leafShape.setIndex([0, 2, 1, 0, 3, 2]); leafShape.computeVertexNormals();
const leafSkin = new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide });
export const leaves = list => copies(leafShape, leafSkin, list);
export const tint = (hex, light, hue = 0) => "#" + new THREE.Color(hex).offsetHSL(hue, 0, light).getHexString();
export function bush(r, color, x, y, z, rnd, count = 420, size = 0.17) {
  const core = new THREE.Mesh(new THREE.SphereGeometry(r * 0.88, 18, 12), matter("grass", tint(color, -0.2), 0.5)), list = [], v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < count; i++) {
    v.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize(); q.setFromUnitVectors(up, v).multiply(new THREE.Quaternion().setFromEuler(e.set((rnd() - 0.5) * 2, rnd() * 6.3, (rnd() - 0.5) * 2)));
    list.push([new THREE.Matrix4().compose(v.clone().multiplyScalar(r * (0.82 + rnd() * 0.16)), q, new THREE.Vector3().setScalar(size * (0.7 + rnd() * 0.6))), tint(color, (rnd() - 0.55) * 0.16 + v.y * 0.05, (rnd() - 0.5) * 0.04)]);
  }
  const g = new THREE.Group(); core.castShadow = core.receiveShadow = true; g.add(core, leaves(list)); g.position.set(x, y, z); return g;
}
let branch;
export function fir(r, h, x, y, z, rnd, tiers = 24) {
  if (!branch) {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.lineCap = "round";
    const twig = (x0, y0, a, len, wide) => { const x1 = x0 + Math.sin(a) * len, y1 = y0 - Math.cos(a) * len; g.strokeStyle = "#5a4630"; g.lineWidth = wide; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); for (let i = 0; i < len / 2; i++) { const t = i * 2 / len, px = mix(x0, x1, t), py = mix(y0, y1, t), n = 17 * (1 - t * 0.5); for (const s of [-1, 1]) { g.strokeStyle = `hsl(${112 + rnd() * 26} ${30 + rnd() * 14}% ${36 + rnd() * 26}%)`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.sin(a + s * 0.95) * n, py - Math.cos(a + s * 0.95) * n); g.stroke(); } } };
    twig(128, 252, 0, 238, 5); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) twig(128, 236 - i * 30, s * 0.92, 112 - i * 13, 3);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const shape = new THREE.PlaneGeometry(1.15, 1, 2, 4); shape.translate(0, 0.5, 0); const p = shape.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -0.2 * p.getY(i) ** 2 - 0.14 * Math.abs(p.getX(i))); shape.computeVertexNormals();
    branch = [shape, new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.85 })];
  }
  const list = [];
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers, reach = r * (1 - t) ** 0.85 + r * 0.09, n = Math.max(4, Math.round(11 * (1 - t * 0.6)));
    for (let k = 0; k < n; k++) list.push([place(0, h * (0.13 + t * 0.86), 0, Math.PI / 2 - 0.1 - t * 0.55 + (rnd() - 0.5) * 0.25, (k + rnd() * 0.7) / n * 6.283 + i, (rnd() - 0.5) * 0.7, reach * (0.85 + rnd() * 0.35)), tint("#ffffff", -rnd() * 0.22)]);
  }
  const g = new THREE.Group(), trunk = new THREE.Mesh(wrapRound(new THREE.CylinderGeometry(r * 0.015, r * 0.11, h * 0.97, 10), 1, h), finish("#6b4a30")), dark = new THREE.Mesh(new THREE.ConeGeometry(r * 0.5, h * 0.8, 12), matter("grass", "#1c3a2c", 0.5)); trunk.position.y = h * 0.485; dark.position.y = h * 0.55; trunk.castShadow = true;
  g.add(trunk, dark, copies(...branch, list)); g.position.set(x, y, z); return g;
}

/* ==================== Reflections: what shiny things see around them ==================== */
export function reflections(renderer, base, glows) {                 // glows = [[colour, strength, x, y, z, width, height]]
  const s = new THREE.Scene(), maker = new THREE.PMREMGenerator(renderer);
  const g = new THREE.SphereGeometry(20, 32, 16), at = g.attributes.position, colors = [], [low, middle, high] = base.map(c => new THREE.Color(c)), c = new THREE.Color();
  for (let i = 0; i < at.count; i++) { const y = at.getY(i) / 20; c.copy(middle).lerp(y < 0 ? low : high, Math.abs(y) ** 0.6); colors.push(c.r, c.g, c.b); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const [color, strength, x, y, z, w, h] of glows) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
  const { texture } = maker.fromScene(s, 0.03); maker.dispose(); return texture;
}

/* ==================== The camera's film: shaded corners, blur, glow, then colour grading ==================== */
const VERT = "varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const pass = (uniforms, code, more = {}) => new THREE.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), vertexShader: VERT, fragmentShader: "varying vec2 at;\n" + code, depthTest: false, depthWrite: false, toneMapped: false, ...more });
const DEPTH = `uniform sampler2D depth; uniform vec2 lens; uniform vec2 clip;
float far(vec2 p){ float z = texture2D(depth, p).x * 2. - 1.; return 2. * clip.x * clip.y / (clip.y + clip.x - z * (clip.y - clip.x)); }
vec3 spot(vec2 p){ float d = far(p); return vec3((p * 2. - 1.) * lens * d, -d); }`;

export function film(renderer) {
  const V = () => new THREE.Vector2(), target = (more = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...more });
  let scene, corners = target(), corners2 = target(), soft = target(), soft2 = target(), glow = Array.from({ length: 6 }, () => target()), level = -1, w = 0, h = 0;
  const lens = V(), clip = V();
  const shade = pass({ depth: null, lens, clip, px: V(), reach: 0.6 }, `${DEPTH} uniform vec2 px; uniform float reach;
    void main(){ vec3 p = spot(at); if (-p.z > 90.) { gl_FragColor = vec4(1.); return; }
      vec3 r = spot(at + vec2(px.x, 0.)) - p, l = p - spot(at - vec2(px.x, 0.)), u = spot(at + vec2(0., px.y)) - p, d = p - spot(at - vec2(0., px.y));
      vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
      float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, size = clamp(reach / -p.z / lens.y * .5, .004, .16), sum = 0.;
      for (int i = 0; i < 14; i++) { float t = (float(i) + .5) / 14., a = turn + float(i) * 2.39996; vec3 v = spot(at + vec2(cos(a) * lens.y / lens.x, sin(a)) * size * sqrt(t)) - p; float len = length(v) + 1e-4; sum += max(0., dot(v / len, n) - .12) * smoothstep(reach * 1.6, reach * .3, len); }
      gl_FragColor = vec4(vec3(clamp(1. - sum / 14. * 2.4, 0., 1.)), 1.); }`);
  const even = pass({ from: null, depth: null, lens, clip, px: V() }, `${DEPTH} uniform sampler2D from; uniform vec2 px;
    void main(){ float d = far(at), sum = 0., all = 0.; for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) { vec2 p = at + vec2(x, y) * px; float k = exp(-abs(far(p) - d) * 6. / (1. + d * .15)); sum += texture2D(from, p).x * k; all += k; } gl_FragColor = vec4(vec3(sum / all), 1.); }`);
  const down = pass({ from: null, px: V(), first: 0, over: 1 }, `uniform sampler2D from; uniform vec2 px; uniform float first, over;
    vec3 g(float x, float y){ vec3 c = min(texture2D(from, at + vec2(x, y) * px).rgb, 24.); if (first > .5) { float b = max(c.r, max(c.g, c.b)); c *= max(0., b - over) / max(b, 1e-4); } return c; }
    void main(){ gl_FragColor = vec4(g(0., 0.) * .25 + (g(-1., -1.) + g(1., -1.) + g(-1., 1.) + g(1., 1.)) * .125 + (g(-2., 0.) + g(2., 0.) + g(0., 2.) + g(0., -2.)) * .0625, 1.); }`);
  const up = pass({ from: null, px: V() }, `uniform sampler2D from; uniform vec2 px; vec3 g(float x, float y){ return texture2D(from, at + vec2(x, y) * px).rgb; }
    void main(){ gl_FragColor = vec4((g(0., 0.) * 4. + (g(1., 0.) + g(-1., 0.) + g(0., 1.) + g(0., -1.)) * 2. + g(1., 1.) + g(-1., 1.) + g(1., -1.) + g(-1., -1.)) / 16. * .85, 1.); }`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const blur = pass({ from: null, px: V() }, `uniform sampler2D from; uniform vec2 px; void main(){ vec3 c = vec3(0.); float all = 0.; for (int i = -5; i <= 5; i++) { float k = exp(-float(i * i) / 11.); c += min(texture2D(from, at + float(i) * px).rgb, 8.) * k; all += k; } gl_FragColor = vec4(c / all, 1.); }`);
  const last = pass({ from: null, glow: null, corners: null, soft: null, depth: null, lens, clip, time: 0, shadeBy: 0, glowBy: 0.5, blurBy: 0, focus: 10, light: 1, cool: new THREE.Vector3(), warm: new THREE.Vector3(1, 1, 1), rich: 1, punch: 0.2, edge: 0.3, grain: 0.02, shape: 1 }, `${DEPTH}
    uniform sampler2D from, glow, corners, soft; uniform float time, shadeBy, glowBy, blurBy, focus, light, rich, punch, edge, grain, shape; uniform vec3 cool, warm;
    vec3 aces(vec3 v){ v = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * v; v = (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .432951) + .238081); return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * v, 0., 1.); }
    void main(){
      vec3 c = texture2D(from, at).rgb;
      if (blurBy > 0.) c = mix(c, texture2D(soft, at).rgb, blurBy * smoothstep(focus, focus + 2.6, far(at)));
      float b = dot(c, vec3(.2126, .7152, .0722)); c *= mix(1., texture2D(corners, at).x, shadeBy * (1. - smoothstep(.8, 2.4, b)));
      c = aces((c + texture2D(glow, at).rgb * glowBy) * light);
      b = dot(c, vec3(.2126, .7152, .0722));
      c = c + cool * (1. - smoothstep(0., .45, b)) * (.25 + b); c *= mix(vec3(1.), warm, smoothstep(.15, .9, b));
      c = max(mix(vec3(b), c, rich), 0.); c = mix(c, c * c * (3. - 2. * c), punch);
      vec2 q = (at - .5) * vec2(min(shape, 1.5), 1.); c *= 1. - edge * smoothstep(.25, 1.05, length(q) * 1.25);
      c = mix(12.92 * c, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c));
      c += (fract(sin(dot(gl_FragCoord.xy + fract(time) * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5) * grain;
      gl_FragColor = vec4(c, 1.); }`);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), last), stage = new THREE.Scene(), eye = new THREE.Camera(); screen.frustumCulled = false; stage.add(screen);
  const run = (material, to, clear = true) => { screen.material = material; renderer.setRenderTarget(to); renderer.autoClear = clear; renderer.render(stage, eye); renderer.autoClear = true; };
  function setLevel(next) {                                            // 2 = everything, 1 = no shaded corners, 0 = lightest
    level = next; scene?.dispose(); scene?.depthTexture.dispose();
    scene = target({ depthBuffer: true, samples: [0, 2, 4][level], depthTexture: new THREE.DepthTexture(4, 4) }); w = 0;
  }
  function size(width, height) {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.max(0.8, Math.sqrt([0.9e6, 1.4e6, 2e6][level] / (width * height))))); renderer.setSize(width, height);   // big windows do not get more dots than the device can draw smoothly
    const real = renderer.getDrawingBufferSize(V()); if (real.x === w && real.y === h) return; w = real.x; h = real.y;
    const small = (t, by) => t.setSize(Math.max(2, Math.round(w / by)), Math.max(2, Math.round(h / by)));
    scene.setSize(w, h); [corners, corners2, soft, soft2].forEach(t => small(t, 2)); glow.forEach((t, i) => small(t, 2 ** (i + 1)));
  }
  function draw(world, camera, mood, time) {
    renderer.setRenderTarget(scene); renderer.render(world, camera);
    lens.set(Math.tan(camera.fov * Math.PI / 360) * camera.aspect, Math.tan(camera.fov * Math.PI / 360)); clip.set(camera.near, camera.far);
    const u = last.uniforms, depth = scene.depthTexture; for (const m of [shade, even, last]) m.uniforms.depth.value = depth;
    if (level > 1) { shade.uniforms.px.value.set(1 / w, 1 / h); shade.uniforms.reach.value = mood.reach; run(shade, corners); even.uniforms.from.value = corners.texture; even.uniforms.px.value.set(2 / w, 2 / h); run(even, corners2); }
    glow.forEach((t, i) => { const s = i ? glow[i - 1] : scene; down.uniforms.from.value = s.texture; down.uniforms.px.value.set(1 / s.width, 1 / s.height); down.uniforms.first.value = i ? 0 : 1; down.uniforms.over.value = mood.over; run(down, t); });
    for (let i = glow.length - 1; i > 0; i--) { up.uniforms.from.value = glow[i].texture; up.uniforms.px.value.set(1 / glow[i].width, 1 / glow[i].height); run(up, glow[i - 1], false); }
    const blurBy = level ? mood.blurBy : 0;
    if (blurBy > 0) { blur.uniforms.from.value = scene.texture; blur.uniforms.px.value.set(1.6 / w * h / 900, 0); run(blur, soft2); blur.uniforms.from.value = soft2.texture; blur.uniforms.px.value.set(0, 1.6 / 900); run(blur, soft); }
    u.from.value = scene.texture; u.glow.value = glow[0].texture; u.corners.value = corners2.texture; u.soft.value = soft.texture; u.time.value = time; u.shape.value = w / h;
    u.shadeBy.value = level > 1 ? mood.shadeBy : 0; u.blurBy.value = blurBy; for (const k of ["glowBy", "focus", "light", "rich", "punch", "edge", "grain"]) u[k].value = mood[k]; u.cool.value.set(...mood.cool); u.warm.value.set(...mood.warm);
    run(last, null);
  }
  setLevel(matchMedia("(pointer: coarse)").matches || Math.min(innerWidth, innerHeight) < 600 ? 1 : 2);
  /* If the device struggles, use a lighter picture instead of a jerky one */
  let slow = 0, seen = 0;
  const watch = ms => { if (ms > 150 || !level) return false; seen++; slow += ms; if (seen < 90) return false; const average = slow / seen; seen = slow = 0; if (average < 26) return false; setLevel(level - 1); return true; };
  const ready = (what, camera, world) => { renderer.setRenderTarget(scene); const done = renderer.compileAsync(what, camera, world); renderer.setRenderTarget(null); return done.catch(() => {}); };   // prepares something before it is first shown
  return { draw, size, watch, ready, setLevel, get level() { return level; } };
}
