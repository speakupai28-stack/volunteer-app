// The magic house: the front page, drawn in 3D. Picks go to the normal places page.
import * as THREE from "three";

/* ---------- How each book looks: colour and a short line. The names come from the website ---------- */
const LOOKS = {
  animals: ["#c8553d", "Help care for pets and wildlife, such as feeding shelter cats."],
  arts: ["#c2407f", "Help set up festivals, shows and art projects."],
  making: ["#b9772c", "Fix, build and repair, such as getting old bikes rolling again."],
  cooking: ["#d9682b", "Chop, cook and serve meals with a team."],
  environment: ["#2f8f5b", "Clean up shorelines, plant gardens and look after nature."],
  gaming: ["#4a5fc1", "Host game nights and teach people how to play."],
  health: ["#1f8f9c", "Welcome visitors and help out around hospitals and clinics."],
  kids: ["#d49a14", "Coach, read and play with younger children."],
  need: ["#c23b3b", "Sort food, pack warm clothes and share meals."],
  history: ["#8a6a45", "Show visitors around old places and tell their stories."],
  languages: ["#2f7fb8", "Chat with people who are learning a new language."],
  music: ["#a8452f", "Help run concerts, sound checks and stages."],
  outdoors: ["#3f7f6c", "Look after trails and parks, rain or shine."],
  photo: ["#34475f", "Take photos at events, or film and edit short videos."],
  reading: ["#35679c", "Read with kids and help people love books."],
  science: ["#1a9a86", "Help kids try hands-on experiments."],
  seniors: ["#7a5a8c", "Spend time with older people and lend a hand."],
  sports: ["#3b8f3f", "Set up drills and help coach young teams."],
  tech: ["#23608f", "Help people with phones, computers and video calls."],
  other: ["#5a6b80", "Not on the shelf? Type what you like."],
};
const start = JSON.parse(document.getElementById("start").textContent);
const BOOKS = start.books.map(({ slug, name }) => {
  const [color, about] = LOOKS[slug] ?? ["#5a6b80", ""];              // a new interest still gets a plain book
  return { slug, color, name, about, k: 0, hover: 0, picked: start.picked.includes(slug) };
});

const $ = id => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (v, a = 0, b = 1) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const toward = (now, goal, by) => now < goal ? Math.min(goal, now + by) : Math.max(goal, now - by);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const canvas = renderer.domElement;
canvas.setAttribute("aria-hidden", "true");
document.body.prepend(canvas);
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);

/* ---------- Helpers for making pieces. y is the bottom of the piece ---------- */
const INK = new THREE.LineBasicMaterial({ color: "#22344f" });
const paints = {};
const paint = (color, glow = 0) => paints[color + glow] ??= new THREE.MeshStandardMaterial({ color, roughness: 0.8, emissive: color, emissiveIntensity: glow, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
let inked = false;   // thin outlines: only on the floating houses
function mesh(geometry, color, x = 0, y = 0, z = 0, line = true, glow = 0) {
  const m = new THREE.Mesh(geometry, color.isMaterial ? color : paint(color, glow));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  if (line && inked) { const ink = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 32), INK); ink.raycast = () => {}; m.add(ink); }   // outlines must not catch clicks
  return m;
}
const group = (...things) => { const g = new THREE.Group(); g.add(...things.flat(9)); return g; };
const spin = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const B = (w, h, d, c, x = 0, y = 0, z = 0, glow = 0) => mesh(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, true, glow);
const C = (top, bottom, h, c, x = 0, y = 0, z = 0) => mesh(new THREE.CylinderGeometry(top, bottom, h, 36), c, x, y + h / 2, z);
const S = (r, c, x = 0, y = 0, z = 0, glow = 0) => mesh(new THREE.SphereGeometry(r, 32, 20), c, x, y, z, false, glow);
const T = (r, tube, c, x = 0, y = 0, z = 0, arc = Math.PI * 2) => mesh(new THREE.TorusGeometry(r, tube, 10, 36, arc), c, x, y, z, false);
const D = (r, d, c, x = 0, y = 0, z = 0, glow = 0) => spin(mesh(new THREE.CylinderGeometry(r, r, d, 36), c, x, y, z, true, glow), Math.PI / 2);
const flat = (shape, depth, c, x = 0, y = 0, z = 0, line = true) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 20 }); g.translate(0, 0, -depth / 2); return mesh(g, c, x, y, z, line); };
const poly = points => new THREE.Shape(points.map(p => new THREE.Vector2(...p)));
const P = (w, h, d, c, x = 0, y = 0, z = 0) => flat(poly([[-w / 2, 0], [w / 2, 0], [0, h]]), d, c, x, y, z);
const door = (x, y, z, c = "#e4572e", h = 0.62) => [B(h * 0.58, h, 0.07, c, x, y, z), S(0.035, "#ffd877", x + h * 0.18, y + h * 0.48, z + 0.05)];
const win = (x, y, z, s = 0.3) => [B(s + 0.09, s + 0.09, 0.05, "#fff", x, y - 0.045, z), B(s, s, 0.08, "#ffe39a", x, y, z, 0.45), B(0.03, s, 0.1, "#fff", x, y, z), B(s, 0.03, 0.1, "#fff", x, y + s / 2 - 0.015, z)];
const sideWin = (x, y, z, s) => { const g = group(win(0, y, 0, s)); g.position.set(x, 0, z); g.rotation.y = Math.PI / 2; return g; };
function picture(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const sign = (text, w, h, back, front, x, y, z) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: picture(256, Math.round(256 * h / w), (g, W, H) => { g.fillStyle = back; g.fillRect(0, 0, W, H); g.fillStyle = front; g.font = `700 ${H * 0.62}px system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, W / 2, H * 0.54, W * 0.9); }) }));
  m.position.set(x, y, z); return m;
};
const softDot = picture(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "#fff"); r.addColorStop(0.35, "rgba(255,235,170,.8)"); r.addColorStop(1, "rgba(255,210,110,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
function dust(count, size, place) {
  const at = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) at.set(place(i), i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(at, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ map: softDot, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
}

/* ==================== OUTSIDE: the big house and its doors ==================== */
const outside = new THREE.Scene();
const R = 2, UP = 3.1;                                   // half the doorway's width, and where the arch starts
const archTop = x => UP + Math.sqrt(Math.max(0, R * R - x * x));
outside.add(new THREE.HemisphereLight("#bcd3f5", "#6d7f63", 1.75));
const moon = new THREE.DirectionalLight("#ffe6c2", 2.3);
moon.position.set(-9, 13, 14); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.normalBias = 0.05; moon.shadow.radius = 5;
Object.assign(moon.shadow.camera, { left: -17, right: 17, top: 15, bottom: -12, far: 50 });
outside.add(moon);

/* Drawn surfaces: stone blocks, roof tiles and wood */
function surface(w, h, across, up, draw) {                 // across and up = how many world units one picture covers
  const map = picture(w, h, draw); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(1 / across, 1 / up);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.9 });
}
const shade = (hex, by) => "#" + new THREE.Color(hex).offsetHSL(0, 0, by).getHexString();
const drawStone = (base, by, joint = 0.09) => (g, w, h) => {
  g.fillStyle = shade(base, -joint); g.fillRect(0, 0, w, h);
  for (let row = 0; row < 8; row++) for (let i = -1; i < 5; i++) { g.fillStyle = shade(base, ((row * 7 + ((i + 5) % 5) * 13) % 6 - 2.5) * by); g.beginPath(); g.roundRect(i * w / 5 + (row % 2) * w / 10 + 2, row * h / 8 + 2, w / 5 - 4, h / 8 - 4, 5); g.fill(); if (row % 2) { g.beginPath(); g.roundRect(i * w / 5 + w / 10 + w + 2, row * h / 8 + 2, w / 5 - 4, h / 8 - 4, 5); g.fill(); } }
};
const drawTiles = (base = "#3b70a8") => (g, w, h) => {
  g.fillStyle = shade(base, -0.1); g.fillRect(0, 0, w, h);
  for (let row = 0; row < 8; row++) for (let i = -1; i < 9; i++) { g.fillStyle = shade(base, ((row * 5 + i * 3 + 30) % 5 - 2) * 0.014); g.beginPath(); g.roundRect((i + (row % 2) / 2) * w / 8 + 1.5, row * h / 8 - 10, w / 8 - 3, h / 8 + 6, [0, 0, 16, 16]); g.fill(); }
};
const drawWood = base => (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { g.strokeStyle = shade(base, i % 2 ? -0.05 : 0.035); g.lineWidth = 1 + i % 3; const x = (i * 37) % w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 7, h * 0.3, x - 7, h * 0.7, x, h); g.stroke(); }
};
const wallStone = surface(640, 640, 5, 5, drawStone("#ead6b2", 0.011)), towerStone = surface(640, 640, 0.52, 0.6, drawStone("#e3cda6", 0.011));
const footStone = surface(640, 640, 5, 4, drawStone("#a3abb5", 0.014)), coneTiles = surface(512, 512, 0.34, 0.5, drawTiles()), roofTiles = surface(512, 512, 2.4, 2.4, drawTiles());

const G = -0.54;                                           // the ground. The doors stand at the top of three steps
const front = poly([[-6, G], [6, G], [6, 6.6], [0, 11.2], [-6, 6.6]]);
const hole = new THREE.Path(); hole.moveTo(-R, G); hole.lineTo(-R, UP); hole.absarc(0, UP, R, Math.PI, 0, true); hole.lineTo(R, G); hole.closePath();
front.holes.push(hole);
outside.add(flat(front, 0.4, wallStone, 0, 0, -0.3));
const chevron = (low, high, out, slope = 0.7667) => poly([[-out, low - out * slope], [0, low], [out, low - out * slope], [out, high - out * slope], [0, high], [-out, high - out * slope]]);
outside.add(flat(chevron(11.22, 11.9, 6.9), 2.6, roofTiles, 0, 0, -0.5), flat(chevron(10.95, 11.24, 6.6), 0.34, "#fff3dc", 0, 0, 0.02));

const arched = (w, h) => { const q = new THREE.Shape(); q.moveTo(-w / 2, 0); q.lineTo(w / 2, 0); q.lineTo(w / 2, h - w / 2); q.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); q.closePath(); return q; };
const windowLight = new THREE.MeshBasicMaterial({ map: picture(64, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, "#ffd37a"); l.addColorStop(1, "#fff0b8"); g.fillStyle = l; g.fillRect(0, 0, w, h); }) });
const archWin = (x, y, z, w = 0.95, h = 1.6) => {
  const pane = flat(arched(w, h), 0.06, windowLight, 0, 0, 0.08); pane.castShadow = false;
  const g = group(flat(arched(w + 0.36, h + 0.18), 0.12, "#b9bfc7", 0, -0.02, 0), pane, B(0.06, h, 0.05, "#5a3a22", 0, 0, 0.13), B(w, 0.06, 0.05, "#5a3a22", 0, h * 0.42, 0.13), B(w + 0.55, 0.14, 0.32, "#cdd2d8", 0, -0.15, 0.08));
  g.position.set(x, y, z); return g;
};
const lampGlow = (x, y, z, size) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot, color: "#ffcf87", transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); q.position.set(x, y, z); q.scale.setScalar(size); return q; };
for (const s of [-1, 1]) {
  const tx = s * 7.3, tz = -1.5;
  outside.add(B(0.5, 7, 3, wallStone, s * 5.75, G, -1.7));                                                               // side walls
  outside.add(C(1.45, 1.55, 8.9, towerStone, tx, G, tz), C(1.72, 1.72, 0.3, "#c3c9d0", tx, 8.2, tz), C(0, 2.05, 3.7, coneTiles, tx, 8.5, tz), C(1.72, 1.78, 0.7, footStone, tx, G, tz));
  outside.add(C(0.05, 0.05, 0.6, "#4a5564", tx, 12.1, tz), S(0.18, "#ffc94d", tx, 12.75, tz, 0.5));
  outside.add(archWin(tx, 4.1, 0.02, 0.7, 1.35), archWin(tx, 1.5, 0.04, 0.7, 1.35), archWin(s * 4.35, 4.9, -0.04), archWin(s * 4.35, 1.5, -0.04));
  outside.add(B((6 - R) - 0.1, 0.75, 0.2, footStone, s * (R + 6) / 2, G, 0));                                                // stone foot of the wall
  outside.add(B(0.1, 0.5, 0.1, "#2b3440", s * 3.25, 3.75, 0), B(0.1, 0.1, 0.5, "#2b3440", s * 3.25, 4.15, 0.2), B(0.3, 0.42, 0.3, "#ffdf94", s * 3.25, 3.6, 0.42, 0.8), C(0.03, 0.28, 0.2, "#2b3440", s * 3.25, 4.02, 0.42), B(0.36, 0.06, 0.36, "#2b3440", s * 3.25, 3.55, 0.42), lampGlow(s * 3.25, 3.8, 0.75, 1.9));
  outside.add(S(0.8, "#3b8f5c", s * 5.3, G + 0.45, 0.9), S(0.6, "#4da86b", s * 6.3, G + 0.35, 1.2), S(0.55, "#4da86b", s * 4.35, G + 0.3, 1.0));
  for (const [x, z, h] of [[11, -2, 6], [13.4, -4, 7.4], [15.8, -2, 5.6]]) outside.add(C(0.2, 0.28, 1.1, "#6b4a30", s * x, G, z), C(0, 1.6, h * 0.5, "#2b6553", s * x, G + 0.9, z), C(0, 1.3, h * 0.44, "#32725d", s * x, G + 0.9 + h * 0.24, z), C(0, 0.95, h * 0.36, "#3a8069", s * x, G + 0.9 + h * 0.48, z));
}
outside.add(D(0.95, 0.14, "#b9bfc7", 0, 8.1, -0.06), D(0.74, 0.18, windowLight, 0, 8.1, -0.04), B(0.07, 1.46, 0.06, "#5a3a22", 0, 7.37, 0.08), B(1.46, 0.07, 0.06, "#5a3a22", 0, 8.065, 0.08));
outside.add(spin(mesh(new THREE.CircleGeometry(70, 64), "#4f8a58", 0, G, 0, false), -Math.PI / 2));
for (let i = 0; i < 3; i++) outside.add(B(6.6 - i * 0.6, 0.18, 2.5 - i * 0.6, ["#949da8", "#a4adb7", "#b4bcc5"][i], 0, G + i * 0.18, (2.5 - i * 0.6) / 2 - 0.1));
for (let i = 0; i < 10; i++) { const one = B(1.05 + rnd() * 0.25, 0.06, 0.8, i % 2 ? "#aab3bd" : "#98a2ad", -0.62 + rnd() * 0.1, G, 3 + i * 0.95), two = B(1.05 + rnd() * 0.25, 0.06, 0.8, i % 2 ? "#98a2ad" : "#a3acb6", 0.66 - rnd() * 0.1, G, 3.12 + i * 0.95); outside.add(one, two); }
[["#6ea3c4", -40, 12, 0.6], ["#4b7ea6", -33, 8.5, 2.1]].forEach(([c, z, h, o]) => { const q = [[-90, -4]]; for (let x = -90; x <= 90; x += 1.5) q.push([x, h * (0.55 + 0.25 * Math.sin(x * 0.11 + o) + 0.16 * Math.sin(x * 0.27 + o * 3) + 0.05 * Math.sin(x * 0.9))]); q.push([90, -4]); const m = new THREE.Mesh(new THREE.ShapeGeometry(poly(q)), new THREE.MeshBasicMaterial({ color: c })); m.position.z = z; outside.add(m); });

/* Stone arch around the doors */
const GREY = ["#a9afb7", "#949ba4", "#b6bcc3", "#9da4ad"];
const ringShape = new THREE.Shape(); ringShape.moveTo(R + 0.05, G); ringShape.lineTo(R + 0.75, G); ringShape.lineTo(R + 0.75, UP); ringShape.absarc(0, UP, R + 0.75, 0, Math.PI, false); ringShape.lineTo(-R - 0.75, G); ringShape.lineTo(-R - 0.05, G); ringShape.lineTo(-R - 0.05, UP); ringShape.absarc(0, UP, R + 0.05, Math.PI, 0, true); ringShape.closePath();
outside.add(flat(ringShape, 0.4, "#5d656f", 0, 0, -0.08));                                                                // the darker joints
const stone = (shape, i) => mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.34, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.07, bevelSegments: 3, curveSegments: 8 }), GREY[i % 4], 0, 0, -0.06);
for (let i = 0; i < 9; i++) {
  const a = i / 9 * Math.PI + 0.03, b = (i + 1) / 9 * Math.PI - 0.03, far = R + (i === 4 ? 1.02 : 0.84), q = new THREE.Shape();
  q.absarc(0, UP, far, a, b, false); q.absarc(0, UP, R + 0.08, b, a, true); q.closePath();
  outside.add(stone(q, i * 3 + 1));
}
for (const s of [-1, 1]) [0.78, 0.6, 0.7, 0.52, 0.5].reduce((y, h, i) => {
  const a = s * (R + 0.08), b = s * (R + (i % 2 ? 0.74 : 0.9));
  outside.add(stone(poly([[a, y + 0.055], [b, y + 0.055], [b, y + h - 0.055], [a, y + h - 0.055]]), i + (s > 0 ? 2 : 0)));
  return y + h;
}, 0);

/* The two doors. Each one turns around its own hinge, and nothing else moves */
const IRON = new THREE.MeshStandardMaterial({ color: "#2b3440", roughness: 0.55, metalness: 0.3 });
const PLANKS = ["#f59a2a", "#ee8d20", "#fba63b"].map(c => { const m = surface(128, 512, 0.5, 5, drawWood(c)); m.emissive.set(c); m.emissiveIntensity = 0.12; return m; });
function leaf(side) {
  const g = new THREE.Group(), at = x => side * (x - R);          // x = distance from the middle, turned into distance from the hinge
  const strip = (x0, x1, y0, gap, depth, colour, z = 0) => {
    const q = [[at(x0), y0], [at(x1), y0]];
    for (let i = 0; i <= 12; i++) { const x = lerp(x1, x0, i / 12); q.push([at(x), archTop(x) - gap]); }
    return flat(poly(q), depth, colour, 0, 0, z);
  };
  g.add(strip(0.02, 1.95, 0.03, 0.05, 0.1, "#7a4312"));                                                                    // dark wood seen between the planks
  for (let i = 0; i < 5; i++) g.add(strip(0.04 + i * 0.382, 0.022 + (i + 1) * 0.382, 0.05, 0.09, 0.16, PLANKS[(i * 2 + (side > 0 ? 1 : 0)) % 3]));
  g.add(strip(0.015, 0.13, 0.03, 0.05, 0.22, IRON), strip(1.83, 1.95, 0.03, 0.03, 0.22, IRON));
  const rim = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI / 2; rim.push([side * (Math.cos(a) * (R - 0.04) - R), UP + Math.sin(a) * (R - 0.04)]); } for (let i = 20; i >= 0; i--) { const a = i / 20 * Math.PI / 2; rim.push([side * (Math.cos(a) * (R - 0.17) - R), UP + Math.sin(a) * (R - 0.17)]); }
  g.add(flat(poly(rim), 0.22, IRON));
  const across = (y, h) => g.add(B(R - 0.08, h, 0.215, IRON, at(R / 2), y, 0));
  across(0.04, 0.42); across(0.72, 0.1); across(UP + 0.5, 0.1);
  const ornament = (y, k) => {                                     // strap hinge with curls and a pointed tip
    const z = 0.115, x = d => at(R - d * k);
    g.add(B(1.05 * k, 0.09, 0.05, IRON, x(0.6), y - 0.045, z), flat(poly([[-0.2 * k, 0], [0, 0.13 * k], [0.26 * k, 0], [0, -0.13 * k]]), 0.05, IRON, x(1.2), y, z));
    for (const v of [-1, 1]) for (const [d, q] of [[0.42, 0.19], [0.78, 0.25]]) {
      const curl = T(q * k, 0.038 * k, IRON, x(d), y + v * q * k * 1.05, z, 4.3); curl.rotation.z = v > 0 ? -1.2 : -3.1; if (side > 0) curl.scale.x = -1;
      g.add(curl, S(0.065 * k, IRON, x(d + 0.12), y + v * q * k * 1.15, z));
    }
  };
  ornament(2.7, 1.1); ornament(1.4, 0.8);
  const ring = T(0.17, 0.035, IRON, at(0.36), 1.95, 0.17); ring.scale.y = 1.15;
  g.add(B(0.2, 0.26, 0.08, IRON, at(0.36), 2.07, 0.1), ring);
  g.position.set(side * R, 0, -0.18);
  outside.add(g);
  return g;
}
const leftDoor = leaf(-1), rightDoor = leaf(1);

/* The light behind the doors */
const glowPic = picture(256, 256, g => { const r = g.createRadialGradient(128, 128, 8, 128, 128, 128); r.addColorStop(0, "#ffffff"); r.addColorStop(0.4, "#fff2c4"); r.addColorStop(1, "#ffb63d"); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
const behind = new THREE.Mesh(new THREE.PlaneGeometry(11, 9), new THREE.MeshBasicMaterial({ map: glowPic })); behind.position.set(0, 3, -3.15); outside.add(behind);
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot, color: "#ffc27a", transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); halo.position.set(0, 2.7, 0.6); outside.add(halo);
const rayPic = picture(8, 128, g => { const r = g.createLinearGradient(0, 128, 0, 0); r.addColorStop(0, "rgba(255,226,140,.75)"); r.addColorStop(1, "rgba(255,226,140,0)"); g.fillStyle = r; g.fillRect(0, 0, 8, 128); });
const rays = new THREE.Group(); rays.position.set(0, 2.4, 0.5); outside.add(rays);
for (let i = 0; i < 11; i++) {
  const g = new THREE.BufferGeometry(), w = 0.5 + rnd() * 0.7;
  g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, -w, 9, 0, w, 9, 0], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0.5, 0, 0, 1, 1, 1], 2));
  const ray = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: rayPic, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  ray.rotation.z = (i - 5) * 0.3; ray.position.z = i * 0.01; rays.add(ray);
}
const spill = new THREE.PointLight("#ffd27a", 0, 26, 1.4); spill.position.set(0, 2.6, 0.9); outside.add(spill);
const flies = dust(90, 0.26, () => [(rnd() - 0.5) * 24, rnd() * 11 + 0.3, rnd() * 9 + 0.5]); outside.add(flies);
const stars = dust(160, 0.55, () => [(rnd() - 0.5) * 120, 12 + rnd() * 45, -45]); outside.add(stars);

/* ==================== INSIDE: the library and its lectern ==================== */
const inside = new THREE.Scene();
inside.background = new THREE.Color("#1a1410");
const roomLight = new THREE.HemisphereLight("#ffe9c9", "#5a4636", 1.5);
const lamp = new THREE.DirectionalLight("#ffe0ae", 1.9);
lamp.position.set(-5, 11, 10); lamp.target.position.set(0, 2, -2); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.normalBias = 0.03;
Object.assign(lamp.shadow.camera, { left: -12, right: 12, top: 12, bottom: -9, far: 45 });
const spot = new THREE.SpotLight("#fff0d0", 0, 30, 0.42, 0.7, 2); spot.position.set(-2.5, 8, 8.5); spot.target.position.set(0, 2.8, 0);
inside.add(roomLight, lamp, lamp.target, spot, spot.target);
const warm = [-1, 1].map(() => { const q = new THREE.PointLight("#ffb561", 26, 12, 1.8); inside.add(q); return q; });

const wood = surface(256, 256, 1, 1, drawWood("#8f5a30")), darkWood = surface(256, 256, 1, 1, drawWood("#6a3f20")), caseBack = surface(256, 512, 0.25, 1, drawWood("#4c2d18"));
const floorWood = surface(512, 512, 1, 1, (g, w, h) => { for (let i = 0; i < 4; i++) { g.save(); g.beginPath(); g.rect(i * w / 4, 0, w / 4 - 3, h); g.clip(); drawWood(["#8a5732", "#7d4d2b", "#935f38", "#845230"][i])(g, w, h); g.restore(); g.fillStyle = "#4a2c17"; g.fillRect((i + 1) * w / 4 - 3, 0, 3, h); g.fillRect(i * w / 4, (i * 0.37 % 1) * h, w / 4, 3); } }); floorWood.map.repeat.set(22, 11);
const roomStone = surface(640, 640, 1, 1, drawStone("#b59d79", 0.01, 0.06)); roomStone.map.repeat.set(8, 4);
inside.add(mesh(new THREE.PlaneGeometry(40, 20), roomStone, 0, 8, -5.1), spin(mesh(new THREE.PlaneGeometry(44, 24), floorWood, 0, 0, 5), -Math.PI / 2));

const spines = ["#7b2f2a", "#9a4a34", "#2f5a4a", "#3f6f5c", "#2d4a73", "#42658f", "#8a6a34", "#b08a48", "#5b3a5e", "#6b4a30", "#8c7a62", "#274052"];
/* Plain books that fill a row. They only decorate the room */
function fillRow(list, from, to, y, z, turn = 0, x0 = 0, z0 = 0, most = 0.88) {
  const spot = new THREE.Matrix4().compose(new THREE.Vector3(x0, 0, z0), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(1, 1, 1));
  const put = (w, h, d, x, up, colour) => list.push([new THREE.Matrix4().multiplyMatrices(spot, new THREE.Matrix4().makeTranslation(x, up, z).scale(new THREE.Vector3(w, h, d))), colour]);
  for (let at = from; at < to - 0.2;) {
    if (rnd() < 0.05) { at += 0.1; continue; }
    const t = 0.09 + rnd() * 0.11, h = (0.68 + rnd() * 0.32) * most, x = at + t / 2;
    put(t, h, 0.6, x, y + h / 2, spines[Math.floor(rnd() * spines.length)]);
    if (rnd() < 0.6) for (const f of [0.18, 0.82]) put(t * 1.02, 0.03, 0.612, x, y + h * f, "#d9b25f");
    at += t + 0.008;
  }
}
function fillers(list) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.75 }), list.length), c = new THREE.Color();
  list.forEach(([at, colour], i) => { m.setMatrixAt(i, at); m.setColorAt(i, c.set(colour)); });
  m.receiveShadow = true; m.frustumCulled = false; return m;
}
const frame = (w, h) => [B(w, h, 0.08, caseBack, 0, 0, -0.42), B(0.16, h, 0.92, wood, -w / 2, 0, 0), B(0.16, h, 0.92, wood, w / 2, 0, 0), B(w + 0.5, 0.24, 1.15, wood, 0, h, 0), B(w + 0.3, 0.14, 1.02, darkWood, 0, h - 0.14, 0), B(w + 0.2, 0.26, 1.0, darkWood, 0, 0, 0)];

/* The night outside the windows */
const night = [true, false].map(moonlit => new THREE.MeshBasicMaterial({ map: picture(256, 512, (g, w, h) => {
  const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, "#12294d"); l.addColorStop(0.6, "#2f6098"); l.addColorStop(1, "#6fa3cc"); g.fillStyle = l; g.fillRect(0, 0, w, h);
  g.fillStyle = "#fff"; for (let i = 0; i < 46; i++) { g.globalAlpha = 0.4 + rnd() * 0.6; g.beginPath(); g.arc(rnd() * w, rnd() * h * 0.7, 0.8 + rnd() * 1.3, 0, 7); g.fill(); } g.globalAlpha = 1;
  if (moonlit) { g.fillStyle = "#fff6d8"; g.beginPath(); g.arc(w * 0.62, h * 0.24, 26, 0, 7); g.fill(); }
}) }));
const paneShape = new THREE.ShapeGeometry(arched(1.7, 4.4), 24); { const uv = paneShape.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.7 + 0.5, uv.getY(i) / 4.4); }

/* The two sides of the room. They move apart to make space for the shelf */
const sides = [-1, 1].map(q => {
  const list = [], view = new THREE.Mesh(paneShape, night[q > 0 ? 1 : 0]); view.position.set(q * 1.6, 2.6, -4.86);
  const g = group(flat(arched(2.15, 4.68), 0.2, "#cfc3ab", q * 1.6, 2.44, -5), view, B(0.07, 4.35, 0.08, "#4c2d18", q * 1.6, 2.6, -4.82), [1.1, 2.2, 3.3].map(y => B(1.7, 0.06, 0.08, "#4c2d18", q * 1.6, 2.6 + y, -4.82)), B(2.45, 0.18, 0.55, "#ded3bd", q * 1.6, 2.32, -4.75));
  const low = group(B(2.3, 1.7, 0.08, caseBack, 0, 0, -0.4), [-1.15, 1.15].map(x => B(0.12, 1.7, 0.85, wood, x, 0, 0)), B(2.5, 0.14, 0.98, wood, 0, 1.7, 0), B(2.3, 0.09, 0.8, wood, 0, 0.92, 0), B(2.4, 0.14, 0.9, darkWood, 0, 0, 0)); low.position.set(q * 1.6, 0, -4.5); g.add(low);
  for (const y of [0.14, 1.01]) fillRow(list, q * 1.6 - 1.05, q * 1.6 + 1.05, y - (y > 1 ? 0 : 0), -4.5);
  for (const z of [-3.0, -0.5]) {
    const c = group(frame(2.4, 8.4), Array.from({ length: 7 }, (_, i) => B(2.4, 0.09, 0.85, wood, 0, 1.22 + i * 1.05, 0))); c.position.set(q * 3.4, 0, z); c.rotation.y = -q * Math.PI / 2; g.add(c);
    for (let i = 0; i < 8; i++) fillRow(list, -1.08, 1.08, 0.26 + i * 1.05, 0, -q * Math.PI / 2, q * 3.4, z);
  }
  g.add(fillers(list)); inside.add(g); return g;
});
const ladder = group([-0.32, 0.32].map(x => B(0.08, 6.6, 0.1, wood, x, 0, 0)), Array.from({ length: 11 }, (_, i) => B(0.6, 0.06, 0.08, wood, 0, 0.45 + i * 0.56, 0))); ladder.position.set(-2.55, 0, -3.5); ladder.rotation.x = -0.14; sides[0].add(ladder);
const globe = group(C(0.42, 0.5, 0.1, darkWood), C(0.06, 0.09, 0.95, darkWood, 0, 0.1), S(0.52, "#3f7fae", 0, 1.62), spin(T(0.6, 0.035, "#c99a4b", 0, 1.62, 0), 0, 0.5, 0.35), [[0.3, 1.8, 0.3, 0.2], [-0.25, 1.6, 0.4, 0.17], [0.1, 1.35, 0.4, 0.15]].map(([x, y, z, q]) => S(q, "#6fa86a", x, y, z))); globe.position.set(1.2, 0, -2.6); sides[1].add(globe);
inside.add(C(2.35, 2.35, 0.03, "#7a2f35", 0, 0, 0.1), C(2.12, 2.12, 0.035, "#c99a4b", 0, 0, 0.1), C(2.02, 2.02, 0.04, "#8f3a3f", 0, 0, 0.1));
for (const [q, x, z, n] of [[0, -0.6, -1.9, 5], [0, 0.5, -2.6, 3], [1, -0.5, -2.9, 4], [1, 1.9, -1.2, 5], [0, -1.9, -1.2, 4]]) for (let i = 0; i < n; i++) sides[q].add(spin(B(0.95 - i * 0.04, 0.17, 0.7, spines[(i * 5 + Math.round(x * 3) + 30) % 12], x, i * 0.172, z), 0, (rnd() - 0.5) * 0.9, 0));

/* The big shelf with all the books you can open. It is rebuilt when the screen changes shape */
const SHELF_Z = -4.3, SLOT = 1.36, ROW = 1.74, ONSHELF = 1.06;
let shelf, built = "";
function buildShelf(columns, bottom) {
  const key = columns + "/" + bottom.toFixed(2); if (key === built) return; built = key;
  if (shelf) { inside.remove(shelf); shelf.traverse(o => { if (o.geometry && !o.isSprite) o.geometry.dispose(); }); }
  const rows = Math.ceil(BOOKS.length / columns), w = columns * SLOT + 0.35, top = bottom + rows * ROW, list = [];
  shelf = group(frame(w, top + 0.2));
  for (let i = 0; i <= rows; i++) shelf.add(B(w, 0.11, 0.9, wood, 0, bottom + i * ROW - 0.11, 0));
  const below = Math.max(0, Math.round((bottom - 0.26) / 0.95)), step = below ? (bottom - 0.26) / below : 0;
  for (let i = 0; i < below; i++) { if (i) shelf.add(B(w, 0.09, 0.85, wood, 0, 0.26 + i * step - 0.09, 0)); fillRow(list, -w / 2 + 0.12, w / 2 - 0.1, 0.26 + i * step, 0, 0, 0, 0, Math.min(0.88, step - 0.16)); }
  if (list.length) shelf.add(fillers(list));
  shelf.position.z = SHELF_Z - 0.12; inside.add(shelf);
  BOOKS.forEach((b, i) => {
    const row = Math.floor(i / columns), inRow = Math.min(columns, BOOKS.length - row * columns), gap = inRow < columns ? Math.min(SLOT * 1.17, (w - 0.35) / inRow) : SLOT;
    b.home.set((i % columns - (inRow - 1) / 2) * gap, bottom + (rows - 1 - row) * ROW + BH * ONSHELF / 2 + 0.01, SHELF_Z);
  });
  sides.forEach((g, i) => { g.position.x = (i ? 1 : -1) * w / 2; });
  warm.forEach((q, i) => { q.position.set((i ? 1 : -1) * (w / 2 + 0.4), top - 1.2, -2.2); });
  candles.forEach((c, i) => { const q = i % 2 ? 1 : -1, n = i >> 1; c.userData.at = [q * (w / 2 + [0.55, 1.9, 1.0, 2.5][n]), [top - 0.5, top - 1.5, bottom + 1.6, bottom + 0.6][n], [-2.6, -2.2, -2.9, -1.8][n]]; });
}

/* The lectern. TILT is how far its top leans back */
const TILT = 0.95, TOP = new THREE.Vector3(0, 1.95, 0.1), GOLD = new THREE.MeshStandardMaterial({ color: "#d9ab4c", roughness: 0.4, metalness: 0.35 });
const desk = group(B(3.05, 2.0, 0.12, wood, 0, -1.0, -0.06), B(3.17, 0.1, 0.18, GOLD, 0, 0.98, -0.06), [-1, 1].map(q => B(0.08, 2.0, 0.18, GOLD, q * 1.55, -1.0, -0.06)), B(3.17, 0.12, 0.42, darkWood, 0, -1.08, 0.08)); desk.position.copy(TOP); desk.rotation.x = -TILT;
const post = (top, bottom, h, c, y, n = 8) => mesh(new THREE.CylinderGeometry(top, bottom, h, n), c, 0, y + h / 2, -0.1);
const PANEL = { w: 3.4, h: 0.6, y: 0.96, z: 1.2 };                  // its flat front holds the four buttons
const panel = group(B(PANEL.w, PANEL.h, 0.24, wood, 0, PANEL.y, PANEL.z - 0.12), [0, PANEL.h].map(y => B(PANEL.w + 0.06, 0.035, 0.27, GOLD, 0, PANEL.y + y - 0.0175, PANEL.z - 0.12)));
inside.add(panel, desk, post(0.95, 1.05, 0.16, darkWood, 0.03), post(0.72, 0.85, 0.14, wood, 0.19), post(0.3, 0.55, 0.22, darkWood, 0.33), post(0.2, 0.27, 0.95, wood, 0.5), post(0.33, 0.33, 0.07, GOLD, 0.8, 24), post(0.34, 0.2, 0.26, darkWood, 1.38));

const motes = dust(90, 0.09, () => [(rnd() - 0.5) * 12, rnd() * 6.5 + 0.3, rnd() * 5 - 3]); inside.add(motes);
const candles = Array.from({ length: 8 }, () => [0, 0, 0]).map(at => { const g = group(C(0.08, 0.08, 0.38, "#fff6e6"), S(0.06, "#ffc94d", 0, 0.46, 0, 1)); const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot, color: "#ffc27a", transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.y = 0.46; glow.scale.setScalar(1.1); g.add(glow); g.traverse(o => { o.castShadow = false; }); g.userData.at = at; inside.add(g); return g; });

/* Covers use your site's own 2D drawings */
function drawing(slug) {                                              // the same building pictures the rest of the website uses
  const svg = document.querySelector(`template[data-art="${slug}"]`).content.querySelector("svg").cloneNode(true), style = document.createElementNS(svg.namespaceURI, "style");
  svg.setAttribute("width", 320); svg.setAttribute("height", 300); style.textContent = ".win{fill:#d8f1fb}"; svg.prepend(style);
  return new XMLSerializer().serializeToString(svg);
}
function cover(book) {
  const W = 320, H = 435;
  const t = picture(W, H, g => {
    g.fillStyle = book.color; g.fillRect(0, 0, W, H);
    g.strokeStyle = "#ffd877"; g.lineWidth = 6; g.strokeRect(15, 15, W - 30, H - 30);
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
    const lines = [], most = 260; let size = 50; g.font = `700 ${size}px "Avenir Next", system-ui, sans-serif`;
    for (const word of book.name.split(" ")) { const last = lines.at(-1); if (last && g.measureText(last + " " + word).width <= most) lines[lines.length - 1] += " " + word; else lines.push(word); }
    while (Math.max(...lines.map(l => g.measureText(l).width)) > most) g.font = `700 ${--size}px "Avenir Next", system-ui, sans-serif`;
    const gap = Math.min(52, size * 1.08), start = 92 - (lines.length - 1) * gap / 2 + (lines.length > 2 ? 18 : 0);
    lines.forEach((l, i) => g.fillText(l, W / 2, start + i * gap));
    g.fillStyle = "#fff6e6"; g.beginPath(); g.roundRect(38, 192, W - 76, 205, 16); g.fill();
  });
  const image = new Image();
  image.onload = () => { t.image.getContext("2d").drawImage(image, 60, 203, 200, 187.5); t.needsUpdate = true; };
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(drawing(book.slug));
  return t;
}
const BW = 1, BH = 1.36, BD = 0.24;
const beamPic = picture(4, 128, g => { const r = g.createLinearGradient(0, 128, 0, 0); r.addColorStop(0, "rgba(255,225,140,0)"); r.addColorStop(0.3, "rgba(255,225,140,.55)"); r.addColorStop(1, "rgba(255,225,140,0)"); g.fillStyle = r; g.fillRect(0, 0, 4, 128); });
const leafPaper = paint("#fffaf0"), LEAVES = 5;
BOOKS.forEach(b => {
  const edge = paint(b.color), face = new THREE.MeshStandardMaterial({ map: cover(b), roughness: 0.75 }), page = "#fff6e0";
  const lid = mesh(new THREE.BoxGeometry(BW, BH, 0.04), edge, BW / 2, 0, 0); lid.material = [edge, edge, edge, edge, face, edge];
  const leftPages = B(BW * 0.92, BH * 0.93, 0.07, page, BW / 2, -BH * 0.465, -0.055);
  b.lid = group(lid, leftPages); b.lid.position.set(-BW / 2, 0, BD / 2);
  b.ribbon = flat(poly([[-0.065, 0], [0, 0.06], [0.065, 0], [0.065, 0.29], [-0.065, 0.29]]), 0.03, "#ffc94d", 0.41, BH / 2 - 0.26, BD / 2 + 0.05); b.ribbon.visible = false;
  b.body = group(B(BW, BH, 0.04, edge, 0, -BH / 2, -BD / 2), B(0.04, BH, BD, edge, -BW / 2, -BH / 2, 0), B(BW * 0.92, BH * 0.93, BD * 0.62, page, 0, -BH * 0.465, -0.03), b.lid, b.ribbon);
  b.leaves = Array.from({ length: LEAVES }, (_, i) => { const g = group(B(BW * 0.9, BH * 0.91, 0.006, leafPaper, BW * 0.45, -BH * 0.455, 0)); g.position.set(-BW / 2, 0, 0.055 + i * 0.008); b.body.add(g); return g; });
  b.beam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.75, 2.9, 40, 1, true), new THREE.MeshBasicMaterial({ map: beamPic, transparent: true, opacity: 0, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending })); b.beam.position.y = 1.35;
  b.holder = new THREE.Group();
  b.all = group(b.body, b.beam, b.holder); b.home = new THREE.Vector3(); b.body.userData.book = b;
  inside.add(b.all);
});
const sparks = dust(46, 0.17, () => [0, 0, 0]); sparks.visible = false; inside.add(sparks);
const sparkSeeds = Array.from({ length: 46 }, () => [rnd() * 6.28, 0.3 + rnd() * 1.2, rnd(), 0.25 + rnd() * 0.35]);

/* ==================== The floating houses, one for each book ==================== */
const heart = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(-0.5, 0.45, -1.25, 0.8, -1.25, 1.45); s.bezierCurveTo(-1.25, 2.15, -0.35, 2.3, 0, 1.7); s.bezierCurveTo(0.35, 2.3, 1.25, 2.15, 1.25, 1.45); s.bezierCurveTo(1.25, 0.8, 0.5, 0.45, 0, 0); return s; };
const glass = (color, opacity) => new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.15, depthWrite: false });
const HOUSES = {
  photo: () => [B(2.2, 1.25, 0.95, "#3d5470"), B(2.24, 0.2, 0.99, "#e9b872", 0, 1.05), P(2.55, 0.8, 1.2, "#e4572e", 0, 1.25),
    D(0.53, 0.25, "#fff", 0.28, 0.6, 0.52), D(0.45, 0.5, "#1c2f4a", 0.28, 0.6, 0.6), D(0.34, 0.54, "#6fc0ec", 0.28, 0.6, 0.6, 0.25), D(0.09, 0.56, "#fff", 0.15, 0.74, 0.6),
    door(-0.72, 0, 0.5, "#ffc94d", 0.72), D(0.17, 0.1, "#fff", 0, 1.55, 0.6), D(0.12, 0.13, "#ffe39a", 0, 1.55, 0.6, 0.8), C(0.16, 0.16, 0.42, "#d9573f", 0.72, 1.5), sideWin(1.1, 0.45, 0, 0.32), sideWin(-1.1, 0.45, 0, 0.32),
    [[-0.62, 0], [-1.12, 0.05]].map(([x, y], i) => D(0.27 + i * 0.03, 0.12, "#22344f", x, 2.0 - i * 0.35 + y, -0.1))],
  animals: () => [B(1.9, 1.4, 1.4, "#e39a5a"), P(2.3, 0.85, 1.7, "#c8553d", 0, 1.4), [-1, 1].map(s => [spin(mesh(new THREE.ConeGeometry(0.3, 0.62, 4), "#e39a5a", s * 0.72, 2.12, 0.35), 0, 0.78, -s * 0.2), D(0.2, 0.08, "#fff", s * 0.45, 1.02, 0.71), D(0.1, 0.12, "#1c2f4a", s * 0.45, 1.02, 0.72),
      [0, 1].map(i => spin(B(0.5, 0.025, 0.025, "#22344f", s * 0.95, 0.68 - i * 0.14, 0.75), 0, 0, s * (0.12 - i * 0.25)))]), S(0.1, "#e0567a", 0, 0.8, 0.74), door(0, 0, 0.71, "#7a4526", 0.6), spin(T(0.42, 0.1, "#e39a5a", 0.95, 0.5, -0.75, 3.6), 0, 1.2, 0), sideWin(-0.96, 0.6, 0, 0.36)],
  arts: () => [C(1, 0.88, 1.5, "#fdf3e3"), C(1.05, 1.05, 0.14, "#dfe5ec", 0, 1.45), C(0.94, 0.94, 0.05, "#c2407f", 0, 1.58), [[0.5, 0.5, 0.86], [-0.62, 0.34, 0.78], [0.86, 0.3, 0.5], [-0.9, 0.6, 0.42]].map(([x, l, z]) => [C(0.12, 0.12, l, "#c2407f", x, 1.52 - l, z), S(0.12, "#c2407f", x, 1.52 - l, z)]),
    [["#3a7bd5", -0.35, 0.28], ["#ffc94d", 0.12, -0.05], ["#4da86b", 0.5, -0.38]].map(([c, x, a]) => { const g = group(C(0.06, 0.06, 1.1, "#c98d4e"), C(0.09, 0.09, 0.18, "#9aa5b1", 0, 1.1), C(0.02, 0.12, 0.34, c, 0, 1.28)); g.position.set(x, 1.5, 0); g.rotation.z = a; return g; }), door(0, 0, 0.9, "#3a7bd5", 0.75), win(0, 0.95, 0.95, 0.26)],
  making: () => [B(2.2, 1, 1.1, "#d9573f"), P(2.4, 0.6, 1.25, "#b8402b", 0, 1), T(0.36, 0.07, "#22344f", 0, 1.5, 0, Math.PI), door(0, 0, 0.56, "#ffc94d", 0.7), win(-0.72, 0.4, 0.56), win(0.72, 0.4, 0.56),
    (() => { const g = group(B(0.14, 1.25, 0.14, "#c98d4e"), B(0.62, 0.26, 0.26, "#8793a1", 0, 1.2)); g.position.set(0.72, 0.95, -0.2); g.rotation.z = -0.2; return g; })(), (() => { const g = group(B(0.15, 1.1, 0.08, "#8793a1"), T(0.17, 0.075, "#8793a1", 0, 1.24, 0, 4.7)); g.position.set(-0.75, 0.95, -0.2); g.rotation.z = 0.2; return g; })()],
  cooking: () => [C(1.05, 0.95, 1.2, "#e8622c"), C(1.12, 1.12, 0.12, "#f2f4f7", 0, 1.18), (() => { const m = mesh(new THREE.SphereGeometry(1.02, 36, 14, 0, 6.3, 0, Math.PI / 2), "#f7a233", 0, 1.3, 0, false); m.scale.y = 0.55; return m; })(), S(0.14, "#22344f", 0, 1.95),
    [-1, 1].map(s => spin(T(0.25, 0.07, "#22344f", s * 1.1, 0.85, 0), Math.PI / 2)), door(0, 0, 0.97, "#fff6e6", 0.72), win(-0.55, 0.5, 0.86, 0.26), win(0.55, 0.5, 0.86, 0.26), [[0, 2.35, 0.13], [0.15, 2.65, 0.17], [-0.05, 3.0, 0.2]].map(([x, y, r]) => S(r, glass("#ffffff", 0.75), x + 0.45, y, 0))],
  environment: () => [C(0.24, 0.42, 1.25, "#8a5a34"), [[0, 2.35, 0, 0.72], [-0.75, 1.75, -0.15, 0.62], [0.75, 1.8, -0.15, 0.64], [0, 1.75, -0.6, 0.66]].map(([x, y, z, r], i) => S(r, i % 2 ? "#3b8f5c" : "#4da86b", x, y, z)), B(1.5, 0.08, 1, "#c98d4e", 0, 1.1, 0.35), B(0.95, 0.72, 0.65, "#fff6e6", 0, 1.18, 0.4), P(1.25, 0.48, 0.85, "#e4572e", 0, 1.9, 0.4), door(-0.2, 1.18, 0.74, "#35679c", 0.5), win(0.24, 1.4, 0.74, 0.2),
    [-0.13, 0.13].map(x => B(0.04, 1.1, 0.04, "#6b4a30", 0.45 + x, 0, 0.92)), [0.2, 0.45, 0.7, 0.95].map(y => B(0.3, 0.04, 0.05, "#6b4a30", 0.45, y, 0.92)), C(0.95, 0.75, 0.16, "#86bd7d", 0, -0.12)],
  gaming: () => [B(1.7, 2, 0.7, "#5b6fd6"), P(2, 0.6, 0.95, "#ffc94d", 0, 2), B(1.3, 0.85, 0.06, "#1c2f4a", 0, 0.98, 0.36), B(1.14, 0.7, 0.08, "#9be28a", 0, 1.055, 0.36, 0.35), [[-0.3, 1.2], [-0.15, 1.2], [0, 1.2], [0, 1.35], [0.15, 1.35], [0.3, 1.35]].map(([x, y]) => B(0.14, 0.14, 0.1, "#2f6b3a", x, y, 0.37)), S(0.07, "#e4572e", 0.42, 1.57, 0.42),
    B(0.42, 0.14, 0.12, "#22344f", -0.52, 0.55, 0.36), B(0.14, 0.42, 0.12, "#22344f", -0.52, 0.41, 0.36), D(0.11, 0.12, "#e4572e", 0.45, 0.52, 0.38), D(0.11, 0.12, "#ffc94d", 0.68, 0.72, 0.38), door(0, 0, 0.36, "#c2407f", 0.55), C(0.03, 0.03, 0.5, "#22344f", 0.6, 2.15), S(0.13, "#e4572e", 0.6, 2.7)],
  health: () => [B(2.2, 1.35, 1, "#fdfdfd"), B(2.3, 0.14, 1.1, "#1f9aa8", 0, 1.35), spin(T(0.42, 0.09, "#1f9aa8", 0, 1.48, 0, Math.PI)), D(0.36, 0.06, "#e4572e", 0, 0.98, 0.52), B(0.12, 0.42, 0.08, "#fff", 0, 0.77, 0.54), B(0.42, 0.12, 0.08, "#fff", 0, 0.92, 0.54), door(0, 0, 0.52, "#1f9aa8", 0.56), [-1, 1].map(s => [win(s * 0.74, 0.85, 0.51, 0.28), win(s * 0.74, 0.25, 0.51, 0.28), sideWin(s * 1.11, 0.55, 0, 0.36)])],
  kids: () => [B(0.95, 0.95, 0.95, "#e4572e", -0.55), B(0.95, 0.95, 0.95, "#3a7bd5", 0.55), B(0.95, 0.95, 0.95, "#ffc94d", 0, 0.95), P(1.3, 0.65, 1.15, "#4da86b", 0, 1.9), sign("A", 0.6, 0.6, "#fff6e6", "#e4572e", -0.55, 0.52, 0.49), sign("B", 0.6, 0.6, "#fff6e6", "#3a7bd5", 0.55, 0.52, 0.49), win(0, 1.25, 0.48, 0.38), sideWin(1.03, 0.3, 0, 0.36), sideWin(-1.03, 0.3, 0, 0.36), S(0.26, "#c2407f", 1.25, 0.26, 0.55), C(0.02, 0.02, 0.6, "#22344f", 0, 2.45), flat(poly([[0, 0], [0.42, 0.14], [0, 0.28]]), 0.03, "#e4572e", 0, 2.75)],
  need: () => [flat(heart(), 1, "#e4574f"), door(0, 0.35, 0.51, "#fff6e6", 0.72), win(-0.62, 1.25, 0.51, 0.36), win(0.62, 1.25, 0.51, 0.36), B(0.26, 0.55, 0.26, "#fff6e6", 0.75, 1.95, -0.1), B(1.5, 0.1, 1.2, "#c98d4e", 0, -0.02, 0), B(0.42, 0.3, 0.36, "#d8a25e", 0.48, 0.08, 0.35), S(0.1, "#ffc94d", 0.4, 0.43, 0.35), S(0.1, "#6bbf59", 0.56, 0.43, 0.38)],
  history: () => [[0, 1, 2].map(i => B(2.7 - i * 0.22, 0.12, 1.7 - i * 0.2, "#d8cdb8", 0, i * 0.12)), B(1.9, 1.25, 0.8, "#c9b48c", 0, 0.36, -0.15), [-0.9, -0.36, 0.36, 0.9].map(x => [C(0.13, 0.15, 1.2, "#fff6e6", x, 0.4, 0.5), B(0.38, 0.08, 0.38, "#fff6e6", x, 1.58, 0.5)]), B(2.4, 0.16, 1.5, "#fff6e6", 0, 1.64), P(2.55, 0.68, 1.55, "#c8553d", 0, 1.8), D(0.24, 0.06, "#fff6e6", 0, 2.05, 0.79), B(0.03, 0.16, 0.05, "#22344f", 0, 2.05, 0.82), B(0.12, 0.03, 0.05, "#22344f", 0.05, 2.04, 0.82), door(0, 0.36, 0.27, "#6b4a30", 0.85), sideWin(0.96, 0.8, -0.15, 0.34), sideWin(-0.96, 0.8, -0.15, 0.34)],
  languages: () => [B(1.7, 1.15, 0.8, "#3a8fd0", -0.35, 0.55), flat(poly([[-0.3, 0.05], [0.3, 0.05], [-0.25, -0.5]]), 0.5, "#3a8fd0", -0.75, 0.55), P(1.95, 0.5, 0.95, "#ffc94d", -0.35, 1.7), sign("Hello", 0.95, 0.42, "#ffffff", "#1c2f4a", -0.6, 1.3, 0.41), door(0.16, 0.55, 0.41, "#e4572e", 0.6), B(1.15, 0.78, 0.7, "#e4572e", 0.72, 0.42, 0.62), flat(poly([[-0.25, 0.05], [0.25, 0.05], [0.25, -0.4]]), 0.4, "#e4572e", 0.95, 0.42, 0.62), P(1.35, 0.36, 0.85, "#fff6e6", 0.72, 1.2, 0.62), sign("你好", 0.8, 0.42, "#ffffff", "#1c2f4a", 0.72, 0.84, 0.98), win(-0.75, 0.68, 0.41, 0.26), sign("Salut", 0.9, 0.42, "#ffffff", "#1c2f4a", -0.35, 1.1, -0.41)].map((o, i, a) => (i === a.length - 1 ? spin(o, 0, Math.PI) : o)),
  music: () => [D(0.95, 0.55, "#e8a13a", 0, 0.9), D(0.7, 0.55, "#e8a13a", 0, 1.85), D(0.3, 0.05, "#22344f", 0, 1.62, 0.28), D(0.24, 0.07, "#ffe39a", 0, 1.62, 0.28, 0.5), B(0.26, 1.7, 0.18, "#7a4526", 0, 1.95, 0.22), B(0.46, 0.5, 0.18, "#5b3219", 0, 3.6, 0.22), [-1, 1].map(s => [0, 1].map(i => S(0.06, "#f2f4f7", s * 0.28, 3.72 + i * 0.22, 0.22))), [-0.06, 0, 0.06].map(x => B(0.012, 2.6, 0.012, "#fff", x, 1.15, 0.33)), B(0.6, 0.09, 0.1, "#5b3219", 0, 1.08, 0.3), door(0, 0.12, 0.29, "#e4572e", 0.62), win(-0.5, 0.75, 0.29, 0.26), win(0.5, 0.75, 0.29, 0.26), P(0.72, 0.28, 0.3, "#35679c", 0, 0.74, 0.35)],
  outdoors: () => [C(1.6, 1.4, 0.16, "#86bd7d", 0, -0.16), P(2, 1.5, 1.7, "#f08c2e", -0.2, 0), P(0.85, 1.05, 0.04, "#22344f", -0.2, 0, 0.87), flat(poly([[-0.5, 0], [-0.24, 0], [-0.02, 1.02]]), 0.05, "#ffd28a", -0.2, 0, 0.9), flat(poly([[0.5, 0], [0.24, 0], [0.02, 1.02]]), 0.05, "#ffd28a", -0.2, 0, 0.9), C(0.03, 0.03, 0.5, "#6b4a30", -0.2, 1.4), flat(poly([[0, 0], [0.4, 0.13], [0, 0.26]]), 0.03, "#e4572e", -0.2, 1.62), C(0.09, 0.12, 0.4, "#6b4a30", 1.12, 0, -0.45), C(0, 0.48, 0.9, "#3b8f5c", 1.12, 0.35, -0.45), C(0, 0.36, 0.75, "#4da86b", 1.12, 0.9, -0.45), spin(C(0.05, 0.05, 0.42, "#8a5a34", 1.02, -0.12, 0.75), 0, 0.5, 1.5), spin(C(0.05, 0.05, 0.42, "#8a5a34", 1.02, -0.12, 0.75), 0, -0.6, 1.5), mesh(new THREE.ConeGeometry(0.15, 0.4, 12), "#ff9b2e", 1.02, 0.3, 0.75, false, 0.8), sideWin(0.42, 0.35, 0, 0.3)],
  reading: () => [B(1.7, 1.15, 1.3, "#fff6e6"), [-1, 1].map(s => { const g = group(B(1.5, 0.08, 1.75, "#35679c", 0, 0.13), B(1.4, 0.13, 1.6, "#fffaf0", 0, 0)); g.position.set(s * 0.62, 1.5, 0); g.rotation.z = -s * 0.68; return g; }), door(0, 0, 0.66, "#e4572e", 0.72), win(-0.55, 0.45, 0.66, 0.28), win(0.55, 0.45, 0.66, 0.28), sideWin(0.86, 0.45, 0, 0.36), sideWin(-0.86, 0.45, 0, 0.36), (() => { const g = group(C(0.11, 0.11, 0.9, "#ffc94d"), mesh(new THREE.ConeGeometry(0.11, 0.24, 24), "#f3d2a2", 0, 1.02, 0), S(0.035, "#22344f", 0, 1.12)); g.position.set(0.72, 1.35, -0.25); return g; })(), flat(poly([[-0.09, 0], [0, 0.1], [0.09, 0], [0.09, 0.7], [-0.09, 0.7]]), 0.03, "#e4572e", -0.55, 0.95, 0.92)],
  science: () => [C(0.34, 1.05, 1.5, glass("#c9f0ee", 0.45)), C(0.66, 1.0, 0.8, "#1fae98", 0, 0.03), C(0.34, 0.34, 0.6, glass("#c9f0ee", 0.45), 0, 1.5), C(0.44, 0.44, 0.1, "#f2f4f7", 0, 2.08), door(0, 0, 0.98, "#ffc94d", 0.66), win(-0.5, 0.32, 0.74, 0.24), win(0.5, 0.32, 0.74, 0.24), [[0.15, 1.0, 0.11], [-0.12, 1.25, 0.09], [0.05, 1.6, 0.12], [-0.05, 2.35, 0.15], [0.22, 2.65, 0.11]].map(([x, y, r], i) => S(r, i % 2 ? "#ffc94d" : "#7fe3cf", x, y, 0, 0.3)), P(0.62, 0.26, 0.22, "#e4572e", 0, 0.68, 0.95)],
  seniors: () => [(() => { const m = S(1, "#8fa8dc", 0, 0.9); m.scale.y = 0.88; return m; })(), C(0.6, 0.7, 0.12, "#6d83b8", 0, -0.02), C(0.45, 0.55, 0.14, "#fff6e6", 0, 1.68), S(0.13, "#ffc94d", 0, 1.94), spin(C(0.11, 0.24, 0.95, "#8fa8dc", 1.15, 0.6), 0, 0, -0.85), spin(T(0.42, 0.09, "#8fa8dc", -1.02, 0.95, 0, 3.9), 0, 0, 1.15), door(0, 0.12, 0.94, "#e4572e", 0.72), win(-0.52, 0.85, 0.86, 0.26), win(0.52, 0.85, 0.86, 0.26), [[1.6, 1.55, 0.09], [1.72, 1.8, 0.12]].map(([x, y, r]) => S(r, glass("#ffffff", 0.75), x, y, 0)), [[-0.3, 1.45], [0.3, 1.45], [0, 1.35]].map(([x, y]) => S(0.08, "#e0567a", x, y, 0.72))],
  sports: () => { const f = (1 + Math.sqrt(5)) / 2, spots = []; for (const a of [-1, 1]) for (const b of [-f, f]) spots.push([0, a, b], [a, b, 0], [b, 0, a]);
    return [S(1, "#fdfdfd", 0, 1.1), spots.map(p => { const v = new THREE.Vector3(...p).normalize().applyAxisAngle(new THREE.Vector3(1, 0, 0), 0.55), m = mesh(new THREE.CylinderGeometry(0.3, 0.33, 0.05, 5), "#22344f", v.x * 0.985, 1.1 + v.y * 0.985, v.z * 0.985); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); return m; }),
      B(0.62, 0.8, 0.5, "#fff6e6", 0, 0.1, 0.82), P(0.85, 0.36, 0.65, "#e4572e", 0, 0.9, 0.82), door(0, 0.1, 1.08, "#35679c", 0.62), C(1.25, 1.15, 0.14, "#4da86b", 0, 0), C(0.025, 0.025, 0.6, "#22344f", 0, 2.05), flat(poly([[0, 0], [0.46, 0.15], [0, 0.3]]), 0.03, "#ffc94d", 0, 2.34)]; },
  tech: () => [B(1.9, 1.35, 1, "#dfe5ec", 0, 0.35), P(2.2, 0.6, 1.2, "#35679c", 0, 1.7), B(1.55, 0.78, 0.06, "#1c2f4a", 0, 0.82, 0.51), [-1, 1].map(s => [D(0.12, 0.08, "#7fe3ff", s * 0.38, 1.3, 0.54, 0.7), C(0.13, 0.13, 0.35, "#8793a1", s * 0.5, 0), B(0.42, 0.12, 0.7, "#5b6b7e", s * 0.5, -0.08, 0.1), D(0.2, 0.12, "#8793a1", s * 1.0, 1.0).rotateZ(Math.PI / 2)]), spin(T(0.2, 0.035, "#7fe3ff", 0, 1.1, 0.55, Math.PI), 0, 0, Math.PI), door(0, 0.35, 0.51, "#ffc94d", 0.42), C(0.03, 0.03, 0.45, "#22344f", 0, 2.2), S(0.11, "#e4572e", 0, 2.7, 0, 0.6)],
  other: () => [S(1, "#e4572e", 0, 2.3), [0, 1, 2, 3].map(i => spin(T(1.0, 0.055, i % 2 ? "#ffc94d" : "#fff6e6", 0, 2.3), 0, i * Math.PI / 4)), [[-0.38, -0.3], [0.38, -0.3], [-0.38, 0.3], [0.38, 0.3]].map(([x, z]) => C(0.02, 0.02, 0.75, "#6b4a30", x, 0.85, z)), B(1, 0.65, 0.8, "#fff6e6"), P(1.25, 0.36, 1, "#35679c", 0, 0.65), door(-0.2, 0, 0.41, "#e4572e", 0.46), win(0.25, 0.22, 0.41, 0.2)],
};
function makeHouse(b) {
  inked = true; const g = group((HOUSES[b.slug] ?? HOUSES.other)().flat(9).filter(Boolean)); inked = false;
  const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
  g.position.set(-mid.x, -box.min.y, -mid.z);
  const fit = group(g); fit.scale.setScalar(Math.min(2.35 / size.y, 2.5 / Math.hypot(size.x, size.z)));
  b.turner = group(fit); b.holder.add(b.turner);
}

/* ==================== What happens when you press things ==================== */
/* wanted = the book you asked for. chosen = the book that is out of the shelf right now */
let mode = "door", since = 0, wanted = null, chosen = null, hovered = null, W = 1, H = 1, time = 0, looked = 0, startZ = 20, look = 0;
const eye = new THREE.Vector3(), near = new THREE.Vector3();

function setMode(next) {
  mode = next; since = 0;
  const within = next === "shelf";
  document.body.classList.toggle("in", within);
  $("list").hidden = $("tools").hidden = !within;
  $("enter").hidden = $("links").hidden = next !== "door";
  wanted = chosen = hovered = null; look = 0; BOOKS.forEach(b => { b.k = 0; });
  if (within) looked = 0;
  tell(); resize(); remember();
}
function goIn() { if (mode === "door") setMode("entering"); }
function choose(b) { wanted = b; hovered = null; tell(); resize(); }     // the book that is out goes home before the new one comes
function tell() {
  const picks = BOOKS.filter(b => b.picked).length;
  $("hint").textContent = mode === "door" ? "Press the doors to go in." : mode === "shelf" ? "What are you most interested in? Press a book." : "";
  $("show").hidden = !picks; $("show").textContent = `Show my places (${picks})`;
  $("card").hidden = $("controls").hidden = !wanted; BOOKS.forEach(b => { b.button.textContent = b.name + (b.picked ? ", picked" : ""); });
  if (!wanted) return;
  $("else").hidden = wanted.slug !== "other";
  $("name").textContent = wanted.name; $("about").textContent = wanted.about;
  $("pick").textContent = wanted.picked ? "Picked \u2713" : "Pick this"; $("pick").setAttribute("aria-pressed", wanted.picked);
}
BOOKS.forEach(b => {
  const li = document.createElement("li"), button = document.createElement("button");
  button.type = "button"; b.button = button;
  button.addEventListener("focus", () => { if (button.matches(":focus-visible")) hovered = b; });
  button.addEventListener("blur", () => { if (hovered === b) hovered = null; });
  button.addEventListener("click", () => { choose(b); $("pick").focus({ focusVisible: false }); });
  li.append(button); $("list").append(li);
});
const beside = by => choose(BOOKS[(BOOKS.indexOf(wanted) + by + BOOKS.length) % BOOKS.length]);
const putBack = () => { const b = wanted; if (!b) return; choose(null); b.button.focus({ focusVisible: false }); };
$("enter").addEventListener("click", goIn);
$("back").addEventListener("click", () => beside(-1));
$("next").addEventListener("click", () => beside(1));
$("home").addEventListener("click", putBack);
$("pick").addEventListener("click", () => {
  if (wanted.slug === "other" && !wanted.picked && !typed.value.trim()) return typed.focus();   // it needs a word first
  wanted.picked = !wanted.picked; tell(); resize(); remember();
});

/* ---------- Picks: the same ones the website already understands ---------- */
const ask = $("ask"), questions = $("questions"), typed = $("id_q"), other = BOOKS.find(b => b.slug === "other");
typed.addEventListener("input", () => { other.picked = !!typed.value.trim(); tell(); remember(); });
typed.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("pick").focus(); } });
function answers() {
  const all = new URLSearchParams([...new FormData(questions)].filter(([, value]) => value));
  for (const b of BOOKS) if (b.picked && b !== other) all.append("interest", b.slug);
  if (other.picked && typed.value.trim()) { all.set("other", "on"); all.set("q", typed.value.trim()); }
  return all;
}
function remember() {                                                 // so the browser's Back button brings the picks back
  const all = answers(); all.delete("house");
  history.replaceState(null, "", location.pathname + (all.toString() && "?" + all) + (mode === "door" ? "" : "#library"));
}
const places = () => { const all = answers(); all.set("show", "places"); return questions.getAttribute("action") + "?" + all; };
let request;
async function count() {                                              // asks the website how many places fit
  request?.abort(); request = new AbortController();
  $("go").textContent = "Show my places";
  try {
    const reply = await fetch(places(), { signal: request.signal });
    if (!reply.ok) return;
    const page = new DOMParser().parseFromString(await reply.text(), "text/html");
    $("go").textContent = page.querySelector("#pick button").textContent;
  } catch { /* The button still works without the number. */ }
}
$("show").addEventListener("click", () => {
  $("chosen").textContent = "Your books: " + BOOKS.filter(b => b.picked).map(b => b === other ? `\u201c${typed.value.trim()}\u201d` : b.name).join(", ");
  ask.showModal(); count();
});
questions.addEventListener("change", () => { remember(); count(); });
questions.addEventListener("submit", e => { e.preventDefault(); location.assign(places()); });
$("not-yet").addEventListener("click", () => ask.close());
/* Sign-up and the simple version bring the picks along. */
for (const id of ["simple", "sign-up"]) $(id)?.addEventListener("click", e => { const all = answers(); all.delete("house"); e.currentTarget.search = all; });
$("out").addEventListener("click", () => setMode("door"));
addEventListener("keydown", e => { if (e.key === "Escape" && !ask.open) putBack(); });

const ray = new THREE.Raycaster();
function under(e) {
  ray.setFromCamera(new THREE.Vector2(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2), camera);
  if (mode === "door") return ray.intersectObjects([leftDoor, rightDoor]).length ? "door" : null;
  if (mode !== "shelf") return null;
  const things = [desk, panel, ...BOOKS.map(b => b.body)]; if (chosen?.turner) things.push(chosen.turner);
  let o = ray.intersectObjects(things)[0]?.object;
  while (o && !o.userData.book) o = o.parent;
  const b = o?.userData.book; return b && b !== chosen ? b : null;
}
canvas.addEventListener("pointermove", e => { const hit = under(e); canvas.style.cursor = hit ? "pointer" : "default"; if (e.pointerType === "mouse") hovered = hit === "door" ? null : hit; });
canvas.addEventListener("click", e => { const hit = under(e); if (hit === "door") goIn(); else if (hit) { choose(hit); $("pick").focus({ focusVisible: false }); } });

/* ==================== Fitting the screen ==================== */
function resize() {
  W = innerWidth; H = innerHeight; if (!W || !H) return;
  const tan = Math.tan(camera.fov * Math.PI / 360), shape = W / H;
  renderer.setSize(W, H); camera.aspect = shape; camera.updateProjectionMatrix();
  startZ = Math.max(17 / (2 * tan), 8.6 / (2 * tan * shape));
  if (mode !== "shelf") return;
  /* First view: the whole shelf, with the lectern just below it */
  const head = document.querySelector("header").offsetHeight - 14, columns = shape < 0.8 ? 4 : shape < 1.15 ? 5 : 7, rows = Math.ceil(BOOKS.length / columns);
  const size = (z, far) => 2 * tan * (far - z) / H, tall = rows * ROW + 0.35, wide = columns * SLOT + 0.7, foot = columns === 4 ? 1.25 : 2.35;
  let far = 5; while (far < 60 && (tall / size(SHELF_Z, far) + foot / size(0, far) + 8 > H - head || wide / size(SHELF_Z, far) > W - 8)) far *= 1.01;
  const line = head + tall / size(SHELF_Z, far);                       // where the shelf ends on the screen
  eye.set(0, 2.62 + (line + 8 - H / 2) * size(-0.7, far), far);
  buildShelf(columns, eye.y - (line - H / 2) * size(SHELF_Z, far));
  /* Second view: closer to the lectern, only when the card sits at the bottom */
  near.copy(eye);
  if (W < 1000) {
    const low = ($("card").offsetHeight || 205) + 22, back = Math.max(4.3 / Math.max(140, H - head - low) * H / (2 * tan), PANEL.z + (PANEL.w + 0.06) / (W - 14) * H / (2 * tan)), unit = back * 2 * tan / H;
    near.set(0, 2.9 + (head - low) / 2 * unit, back);
  }
}
addEventListener("resize", resize);

/* ==================== Movement ==================== */
const FLIGHT = 0.6, OPENING = 3, CLOSING = 1.8;                     // seconds to fly between shelf and lectern, to open, and to close
const LANDED = 0.4;                                                // the point in the animation where the book reaches the lectern
const clock = new THREE.Clock(), above = new THREE.Vector3(), rest = TOP.clone().add(new THREE.Vector3(0, Math.sin(TILT), Math.cos(TILT)).multiplyScalar(0.2));
function moveOutside() {
  /* The doors swing open, light pours out, and then you walk in */
  const quick = calm.matches, low = W / H < 0.8 ? 5.6 : 6.5;
  const open = mode === "door" ? 0 : ease(since, 0.1, quick ? 0.6 : 2.1), walk = mode === "door" || quick ? 0 : ease(since, 1.2, 3.5) ** 1.4;
  leftDoor.rotation.y = open * 1.75; rightDoor.rotation.y = -open * 1.75;
  halo.material.opacity = open * 0.5; halo.scale.setScalar(5 + open * 9);
  spill.intensity = open * 34;
  rays.children.forEach((q, i) => { q.material.opacity = open * (0.4 + 0.25 * Math.sin(time * 1.3 + i * 2)); });
  rays.rotation.z = open * Math.sin(time * 0.3) * 0.05;
  flies.material.opacity = 0.75;
  camera.position.set(0, lerp(low - 1.2, 2.5, walk), lerp(startZ, 0.9, walk));
  camera.lookAt(0, lerp(low, 2.6, walk), -4);
  if (mode === "entering") {
    const end = quick ? 1.1 : 3.4;
    $("flash").style.opacity = ease(since, end - 1, end - 0.05);
    if (since >= end) setMode("shelf");
  }
}
const corner = new THREE.Vector3();
function placeControls() {
  if (!wanted) return;
  camera.updateMatrixWorld();
  const at = (x, y) => { corner.set(x, y, PANEL.z).project(camera); return [(corner.x + 1) / 2 * W, (1 - corner.y) / 2 * H]; };
  const [x0, y0] = at(-PANEL.w / 2, PANEL.y + PANEL.h), [x1, y1] = at(PANEL.w / 2, PANEL.y), w = Math.max(x1 - x0 - 16, 320), h = Math.max(y1 - y0, 44);
  Object.assign($("controls").style, { width: w + "px", height: h + "px", transform: `translate(${(x0 + x1 - w) / 2}px, ${(y0 + y1 - h) / 2}px)` });
}
function moveInside(step) {
  const quick = calm.matches;
  looked += step; $("flash").style.opacity = 1 - ease(looked, 0.1, 1.2);
  if (chosen !== wanted && (!chosen || chosen.k === 0)) {              // the lectern is free, so the next book can leave the shelf
    chosen = wanted; if (chosen) { if (!chosen.turner) makeHouse(chosen); chosen.turner.rotation.y = -0.6; }
  }
  look = quick ? +!!wanted : toward(look, wanted ? 1 : 0, step / 0.9);
  camera.position.lerpVectors(eye, near, ease(look)); camera.rotation.set(0, 0, 0); placeControls();
  for (const b of BOOKS) {
    const goal = b === chosen && b === wanted ? 1 : 0;
    b.k = quick ? goal : toward(b.k, goal, b.k < LANDED ? step * LANDED / FLIGHT : step * (1 - LANDED) / (goal ? OPENING : CLOSING));
    b.hover = toward(b.hover, b === hovered && b !== chosen ? 1 : 0, step / 0.25);
    const fly = ease(b.k, 0, LANDED), lid = ease(b.k, 0.41, 0.62), rise = ease(b.k, 0.72, 1);
    above.set(b.home.x * 0.7, Math.max(b.home.y, 4.2) + 0.3, -0.9);  // it floats forward out of the shelf, then down
    b.all.position.set(0, 0, 0).addScaledVector(b.home, (1 - fly) ** 2).addScaledVector(above, 2 * fly * (1 - fly)).addScaledVector(rest, fly * fly);
    b.all.position.z += b.hover * 0.4;
    const size = lerp(ONSHELF, 1.3, fly);
    b.body.scale.setScalar(size); b.body.position.x = lid * 0.5 * size;
    b.body.rotation.set(-TILT * ease(fly, 0.4, 1), Math.sin(fly * Math.PI) * -0.35 - b.hover * 0.12, 0);
    b.lid.rotation.y = -lid * 3.27; b.ribbon.visible = b.picked && lid < 0.02;
    b.leaves.forEach((q, i) => { const t = ease(b.k, 0.52 + (LEAVES - 1 - i) * 0.035, 0.7 + (LEAVES - 1 - i) * 0.035); q.visible = lid > 0.02; q.rotation.y = -t * (3.2 - i * 0.012); });
    b.beam.visible = b.holder.visible = rise > 0;
    b.beam.material.opacity = rise * (0.7 + 0.12 * Math.sin(time * 1.4));
    b.holder.position.set(0, lerp(0.05, 0.72, rise) + (quick ? 0 : Math.sin(time * 1.1) * 0.07 * rise), -0.1);
    b.holder.scale.setScalar(Math.max(0.001, rise * 0.86));
    if (b.turner && !quick) { b.turner.rotation.y += step * (0.38 + (1 - rise) * 0.8); b.turner.rotation.z = Math.sin(time * 0.8) * 0.03; }
  }
  const out = chosen ? chosen.k : 0, glow = ease(out, 0.4, 1);
  roomLight.intensity = lerp(1.55, 0.42, glow); lamp.intensity = lerp(2, 0.5, glow); spot.intensity = 60 + glow * 230; warm.forEach(q => { q.intensity = lerp(26, 7, glow); });
  sparks.visible = out > 0.72 && !quick;
  if (sparks.visible) {
    const at = sparks.geometry.attributes.position;
    sparkSeeds.forEach(([a, r, o, v], i) => { const t = (time * v * 0.5 + o) % 1, w = r * (0.5 + t * 0.6); at.setXYZ(i, Math.cos(a + t * 1.6) * w, t * 3, Math.sin(a + t * 1.6) * w); });
    at.needsUpdate = true; sparks.position.set(0, 2.1, 0.1); sparks.material.opacity = ease(out, 0.72, 1);
  }
  motes.position.y = quick ? 0 : Math.sin(time * 0.3) * 0.25;
  candles.forEach((c, i) => { const [x, y, z] = c.userData.at; c.position.set(x, y + (quick ? 0 : Math.sin(time * 0.7 + i * 1.7) * 0.1), z); });
}
setMode(location.hash === "#library" ? "shelf" : "door");
$("wait").remove();
renderer.setAnimationLoop(() => {
  const step = Math.min(clock.getDelta(), 0.05);
  time += calm.matches ? 0 : step; since += step;
  if (mode === "shelf") { moveInside(step); renderer.render(inside, camera); }
  else { if (mode === "door") $("flash").style.opacity = 0; moveOutside(); renderer.render(outside, camera); }
});
