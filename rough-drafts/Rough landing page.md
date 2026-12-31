# Rough landing page

**Section of the website:** the landing page, the first thing a student sees.

**What it does:** a stone castle at night. Students press the doors, walk into a library, and press a book to choose an interest. After that they answer two questions, their age and city, and go on to their places.

**Status:** first rough draft, saved 30 December 2026. It still says "Find a place that takes you", which is the old promise.

**Back to:** [Rough drafts](README.md)

*This is a copy of the draft, kept for reading. The working code is in the files linked below. It needs the rest of the website to run.*

## The four files
| File | What it's for |
|---|---|
| [house.html](../programs/templates/programs/house.html) | What's on the page: the title, buttons, book list and the two questions |
| [house.css](../programs/static/programs/house.css) | How the flat parts look: buttons, text and the question box |
| [house.js](../programs/static/programs/house.js) | What things do: builds the castle and library, opens the doors, moves the books |
| [house-look.js](../programs/static/programs/house-look.js) | How the 3D looks: stone, wood, light, shadows and glow |

## Still to do
- Change the headline to match the new promise, after the survey results are in
- Make it work better on phones held sideways
- Test it on a real phone and with students
- Keep our own copy of the 3D library (three.js) instead of loading it from unpkg.com

## house.html
````html
{% load static %}<!DOCTYPE html>
<html lang="en-CA">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Find a place that takes you | Volunteer App</title>
  <link rel="stylesheet" href="{% static 'programs/house.css' %}?v={% now "U" %}">
  <script type="importmap">{"imports": {"three": "https://unpkg.com/three@0.170.0/build/three.module.js", "three/addons/": "https://unpkg.com/three@0.170.0/examples/jsm/", "house-look": "{% static 'programs/house-look.js' %}?v={% now "U" %}"}}</script>
  <script type="module" src="{% static 'programs/house.js' %}?v={% now "U" %}"></script>
</head>
<body>
  {# Stays on screen if the 3D can't start, so students are never stuck. #}
  <p id="wait">Opening the magic house. If nothing happens, <a href="{% url 'program_list' %}">use the simple version</a>.</p>
  <header>
    <h1>Find a place that takes you</h1>
    <p id="hint" aria-live="polite"></p>
    <nav id="links" aria-label="Other pages">
      <a id="simple" href="{% url 'program_list' %}">Simple version</a>
      {% if user.is_authenticated %}
      <a href="{% url 'my_list' %}">My list</a>
      <a href="{% url 'account' %}">My account</a>
      {% else %}
      <a href="{% url 'login' %}">Log in</a>
      <a id="sign-up" href="{% url 'sign_up' %}">Sign up</a>
      {% endif %}
    </nav>
    <div id="tools" hidden><button id="out" type="button" class="second">Go outside</button><button id="show" type="button" hidden></button></div>
  </header>
  <ul id="list" class="sr" aria-label="Books on the shelf" hidden></ul>
  <section id="card" aria-live="polite" hidden>
    <h2 id="name"></h2>
    <p id="about"></p>
    <label id="else" hidden>{{ form.q.label }} {{ form.q }}</label>
  </section>
  <div id="controls" role="group" aria-label="Lectern buttons" hidden><button id="back" type="button">Previous</button><button id="pick" type="button"></button><button id="home" type="button">Put back</button><button id="next" type="button">Next</button></div>
  <button id="enter" type="button" hidden>Open the doors</button>

  {# Age and city, then on to the real places. #}
  <dialog id="ask" aria-labelledby="ask-title">
    <form id="questions" method="get" action="{% url 'program_list' %}" autocomplete="off">
      <input type="hidden" name="house" value="1">
      {% if user.is_authenticated %}<input type="hidden" name="picked" value="1">{% endif %}
      <h2 id="ask-title">Two quick questions</h2>
      <p id="chosen"></p>
      <fieldset><legend>{{ form.age.label }}</legend>
        <div class="chips">{% for choice in form.age %}<label class="chip">{{ choice.tag }}<span>{{ choice.choice_label }}</span></label>{% endfor %}</div>
      </fieldset>
      <fieldset><legend>{{ form.city.label }}</legend>
        <div class="chips">{% for choice in form.city %}<label class="chip">{{ choice.tag }}<span>{{ choice.choice_label }}</span></label>{% endfor %}</div>
      </fieldset>
      <div class="end"><button id="go">Show my places</button><button id="not-yet" type="button" class="second">Back to the books</button></div>
    </form>
  </dialog>
  <div id="flash"></div>

  {% for book in start.books %}<template data-art="{{ book.slug }}">{% include "programs/building.svg" with slug=book.slug %}</template>
  {% endfor %}
  {{ start|json_script:"start" }}
</body>
</html>
````

## house.css
````css
:root { --ink: #1c2f4a; --main: #1d5bb8; --gold: #ffc94d; --title: "Avenir Next", "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif; }
* { box-sizing: border-box; min-width: 0; }
html, body { height: 100%; overflow: hidden; }
body { margin: 0; color: #fff; background: linear-gradient(#0f2647, #2b5c8f 55%, #f0a868 88%); font: 1rem/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
canvas { position: fixed; inset: 0; display: block; touch-action: none; }
#wait a { color: #ffd877; }
#wait { position: fixed; inset: 45% 1rem auto; margin: 0; text-align: center; }
header { position: fixed; inset: 0 0 auto; padding: 1.1rem 1rem 0; text-align: center; pointer-events: none; transition: opacity .3s; }
h1 { margin: 0; font: 700 clamp(1.7rem, 4.4vw, 3rem)/1.08 var(--title); letter-spacing: -.02em; text-wrap: balance; text-shadow: 0 2px 12px rgb(10 25 50 / .6); }
header p { margin: .35rem 0 0; text-shadow: 0 1px 8px rgb(10 25 50 / .8); }
.in header { padding-bottom: 1.4rem; background: linear-gradient(rgb(24 13 6 / .85), rgb(24 13 6 / .6) 65%, transparent); }
#enter { position: fixed; left: 50%; bottom: calc(1rem + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%); }
#tools, #links { display: flex; flex-wrap: wrap; gap: .6rem; justify-content: center; margin-top: .5rem; }
#tools button, #links a { pointer-events: auto; }
.sr { position: absolute; width: 1px; height: 1px; margin: 0; padding: 0; overflow: hidden; clip-path: inset(50%); list-style: none; }
#links a { display: inline-flex; align-items: center; min-height: 2.75rem; padding: 0 .9rem; font-weight: 600; color: #fff; text-decoration: none; background: rgb(15 38 71 / .72); border: 1px solid rgb(255 255 255 / .45); border-radius: .6rem; }
#links a:hover { background: rgb(15 38 71 / .95); }
a:focus-visible, input:focus-visible { outline: 3px solid var(--gold); outline-offset: 3px; }
@media (min-width: 1000px) {
  #tools button { position: fixed; top: 1.1rem; } #out { left: 1.25rem; } #show { right: 1.25rem; }
  #links { position: fixed; top: 1.1rem; right: 1.25rem; margin: 0; } #simple { position: fixed; top: 1.1rem; left: 1.25rem; }
}
button { min-height: 2.75rem; padding: 0 1.2rem; font: inherit; font-weight: 600; color: #fff; background: var(--main); border: 1px solid var(--main); border-radius: .6rem; cursor: pointer; }
button:hover { background: #174a97; }
button.second { color: var(--main); background: #fff; }
button.second:hover { background: #e8f0fb; }
button:disabled { color: #52637a; background: #e6eaef; border-color: #c3ccd6; cursor: not-allowed; }
button:focus-visible { outline: 3px solid var(--gold); outline-offset: 3px; }
#enter { min-height: 3.2rem; padding: 0 2rem; font-size: 1.1rem; white-space: nowrap; color: var(--ink); background: var(--gold); border-color: var(--gold); }
#card { position: fixed; right: 1.5rem; top: 50%; width: 20rem; padding: 1.2rem 1.3rem 1.3rem; transform: translateY(-50%); color: var(--ink); background: #fff; border-radius: .9rem; box-shadow: 0 16px 50px rgb(5 15 35 / .45); }
#card h2 { margin: 0 0 .3rem; font: 700 1.6rem/1.15 var(--title); }
#card p { margin: 0; }
#controls { position: fixed; left: 0; top: 0; display: flex; gap: 6px; align-items: center; justify-content: center; pointer-events: none; }
#controls button { flex: 1 1 auto; min-height: 44px; padding: 0 .3rem; font-size: clamp(.875rem, 1.3vw, 1rem); white-space: nowrap; color: #2a1a0c; background: linear-gradient(#fbeec9, #e6cd92); border: 1px solid #7a5520; border-radius: .4rem; box-shadow: 0 2px 0 #3a210f, inset 0 1px 0 rgb(255 255 255 / .7); pointer-events: auto; }
#controls button:hover { background: linear-gradient(#fff7de, #f2dca6); }
#controls button:active { transform: translateY(2px); box-shadow: none; }
#controls #pick { background: linear-gradient(#ffd976, #f7b52c); }
#controls #pick:hover { background: linear-gradient(#ffe394, #ffc548); }
#controls #pick[aria-pressed="true"] { color: #fff; background: #23683f; border-color: #123d24; }
#else { display: block; margin-top: .7rem; font-weight: 600; }
#else input { display: block; width: 100%; height: 2.75rem; margin-top: .3rem; padding: 0 .7rem; font: inherit; font-weight: 400; color: var(--ink); background: #fff; border: 1px solid #8496ab; border-radius: .6rem; }
#ask { width: min(31rem, 100% - 1.5rem); max-height: calc(100% - 1.5rem); padding: 1.4rem; overflow-y: auto; color: var(--ink); background: #fff; border: 0; border-radius: .9rem; box-shadow: 0 16px 50px rgb(5 15 35 / .5); }
#ask::backdrop { background: rgb(15 9 4 / .6); }
#ask h2 { margin: 0 0 .3rem; font: 700 1.6rem/1.15 var(--title); }
#ask p { margin: 0 0 1.1rem; }
#ask fieldset { margin: 0 0 1.2rem; padding: 0; border: 0; }
#ask legend { padding: 0; margin-bottom: .5rem; font: 700 1.1rem/1.3 var(--title); }
.chips, .end { display: flex; flex-wrap: wrap; gap: .5rem; }
.chip { position: relative; cursor: pointer; }
.chip input { position: absolute; width: 1px; height: 1px; opacity: 0; }
.chip span { display: grid; place-items: center; min-width: 2.9rem; height: 2.75rem; padding: 0 .8rem; font-weight: 600; background: #fff; border: 1px solid #8496ab; border-radius: .6rem; }
.chip:hover span { background: #e8f0fb; }
.chip input:checked + span { color: #fff; background: var(--main); border-color: var(--main); }
.chip input:focus-visible + span { outline: 3px solid var(--gold); outline-offset: 2px; }
.end button { flex: 1 1 auto; }
#flash { position: fixed; inset: 0; pointer-events: none; opacity: 0; background: radial-gradient(#fff, #fff3cf 45%, #ffd877); }
[hidden] { display: none !important; }
@media (max-width: 999px) {
  header { padding-top: .8rem; }
  #card { inset: auto .6rem calc(.6rem + env(safe-area-inset-bottom, 0px)); width: auto; max-width: 34rem; margin-inline: auto; transform: none; padding: .8rem .9rem; }
  #card h2 { font-size: 1.25rem; }
  #card p { font-size: .95rem; line-height: 1.35; }
}
````

## house.js
````js
// The magic house: the front page, drawn in 3D. Picks go to the normal places page.
import * as THREE from "three";
import { film, matter, finish, box, cut, turned, wrapRound, copies, place, leaves, tint, bush, fir, reflections } from "house-look";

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

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;                                 // shadows are only redrawn when something moves
const canvas = renderer.domElement;
canvas.setAttribute("aria-hidden", "true");
document.body.prepend(canvas);
const camera = new THREE.PerspectiveCamera(40, 1, 0.25, 230);
const camerafilm = film(renderer);
/* Colour grading for each place. cool tints the shadows, warm tints the bright parts */
const OUTDOORS = { light: 1.12, glowBy: 0.5, over: 1.15, shadeBy: 0.85, reach: 0.9, blurBy: 0, focus: 60, cool: [-0.012, 0.004, 0.03], warm: [1.05, 1, 0.93], rich: 1.05, punch: 0.24, edge: 0.34, grain: 0.022 };
const INDOORS = { light: 1.08, glowBy: 0.42, over: 1.25, shadeBy: 0.95, reach: 0.6, blurBy: 0, focus: 14, cool: [-0.006, 0.004, 0.018], warm: [1.05, 1, 0.92], rich: 1.02, punch: 0.22, edge: 0.34, grain: 0.022 };

/* ---------- Helpers for making pieces. y is the bottom of the piece ---------- */
let model = false, as = null;   // model = a floating house is being made. as = the surface it should have
const made = (kind, make) => { const before = as; as = kind; const it = make(); as = before; return it; };
const GLOW = {};
const glowing = (color, by) => GLOW[color + by] ??= new THREE.MeshStandardMaterial({ color, roughness: 0.4, emissive: color, emissiveIntensity: by * 3.2 });
const paint = (color, glow = 0) => glow ? glowing(color, glow) : finish(color, as ?? undefined);
function mesh(geometry, color, x = 0, y = 0, z = 0, glow = 0) {
  const m = new THREE.Mesh(geometry, color.isMaterial ? color : paint(color, glow));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
const group = (...things) => { const g = new THREE.Group(); g.add(...things.flat(9)); return g; };
const spin = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const B = (w, h, d, c, x = 0, y = 0, z = 0, glow = 0) => { const m = c.isMaterial ? c : paint(c, glow); return mesh(box(w, h, d, m), m, x, y + h / 2, z); };
const C = (top, bottom, h, c, x = 0, y = 0, z = 0) => { const r = Math.min(0.02, h * 0.2, Math.max(top, bottom) * 0.2), points = [[0, -h / 2], [bottom - r, -h / 2], [bottom, -h / 2 + r], ...(top > r ? [[top, h / 2 - r], [top - r, h / 2]] : []), [0, h / 2]], g = new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), 40), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * 2 * Math.max(top, bottom), Math.abs(p.getY(i)) > h / 2 - r / 2 ? Math.hypot(p.getX(i), p.getZ(i)) : p.getY(i)); return mesh(g, c, x, y + h / 2, z); };
const S = (r, c, x = 0, y = 0, z = 0, glow = 0) => model && r > 0.5 && /^#(3b8f5c|4da86b)$/.test(c) ? bush(r, c, x, y, z, rnd, 520, 0.2) : made(as ?? (model ? "gloss" : null), () => mesh(wrapRound(new THREE.SphereGeometry(r, 40, 26), r * 6, r * 3), c, x, y, z, glow));
const T = (r, tube, c, x = 0, y = 0, z = 0, arc = Math.PI * 2) => mesh(wrapRound(new THREE.TorusGeometry(r, tube, 14, 48, arc), r * arc, tube * 6), c, x, y, z);
const D = (r, d, c, x = 0, y = 0, z = 0, glow = 0) => { const e = Math.min(0.018, d * 0.25), g = new THREE.LatheGeometry([[0, -d / 2], [r - e, -d / 2], [r, -d / 2 + e], [r, d / 2 - e], [r - e, d / 2], [0, d / 2]].map(p => new THREE.Vector2(...p)), 44), p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i), p.getZ(i) + p.getY(i)); return spin(mesh(g, c, x, y, z, glow), Math.PI / 2); };
const flat = (shape, depth, c, x = 0, y = 0, z = 0, round = 0.02) => mesh(cut(shape, depth, round), c, x, y, z);
const poly = points => new THREE.Shape(points.map(p => new THREE.Vector2(...p)));
/* A gable: thick slate slopes laid over the triangle of wall underneath */
const P = (w, h, d, c, x = 0, y = 0, z = 0) => {
  if (h / w > 0.7 || d < 0.5) return flat(poly([[-w / 2, 0], [w / 2, 0], [0, h]]), d, d < 0.1 ? c : finish(c, h / w > 0.7 ? "plaster" : "roof"), x, y, z);
  const t = Math.min(0.09, h * 0.2), long = Math.hypot(w / 2, h), a = Math.atan2(h, w / 2), roof = finish(c, "roof");
  const slope = s => { const g = group(mesh(box(d + 0.04, long + t * 0.6, t, roof), roof, 0, long / 2 - t * 0.2, 0), [0.25, 0.5, 0.75].map(q => mesh(box(d + 0.06, 0.022, t + 0.03, roof), roof, 0, long * q, 0.004))); g.rotation.set(a - Math.PI / 2, 0, 0); const o = group(g); o.position.set(s * w / 2, 0, 0); o.rotation.y = s * Math.PI / 2; return o; };
  const r = group(flat(poly([[-w / 2 + t, 0], [w / 2 - t, 0], [0, h - t]]), d - 0.14, finish("#fff6e6", "plaster")), slope(-1), slope(1), spin(C(0.05, 0.05, d + 0.08, roof, 0, 0, 0), Math.PI / 2)); r.children[3].position.set(0, h + t * 0.4, 0); r.position.set(x, y, z); return r;
};
const door = (x, y, z, c = "#e4572e", h = 0.62) => made("wood", () => [B(h * 0.58 + 0.09, h + 0.05, 0.05, "#fff6e6", x, y, z - 0.005), [-1, 0, 1].map(i => B(h * 0.186, h, 0.075, c, x + i * h * 0.193, y, z)), made("dark", () => [0.16, 0.74].map(q => B(h * 0.5, 0.035, 0.09, "#22344f", x - h * 0.03, y + h * q, z))), made("gloss", () => S(0.032, GOLD, x + h * 0.2, y + h * 0.48, z + 0.06)), B(h * 0.78, 0.05, 0.2, "#b9bfc7", x, y - 0.03, z + 0.05)]);
const PANE = new THREE.MeshPhysicalMaterial({ color: "#ffd890", roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05, emissive: "#ffb14a", emissiveIntensity: 1.5 });
const win = (x, y, z, s = 0.3) => made("wood", () => [B(s + 0.09, s + 0.09, 0.05, "#fff", x, y - 0.045, z), mesh(box(s, s, 0.06, PANE), PANE, x, y + s / 2, z), B(0.025, s, 0.1, "#fff", x, y, z), B(s, 0.025, 0.1, "#fff", x, y + s / 2 - 0.012, z), B(s + 0.17, 0.045, 0.15, "#fff", x, y - 0.08, z + 0.03)]);
const sideWin = (x, y, z, s) => { const g = group(win(0, y, 0, s)); g.position.set(x, 0, z); g.rotation.y = Math.PI / 2; return g; };
function picture(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const sign = (text, w, h, back, front, x, y, z) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ roughness: 0.6, map: picture(512, Math.round(512 * h / w), (g, W, H) => { g.fillStyle = back; g.fillRect(0, 0, W, H); g.fillStyle = front; g.font = `700 ${H * 0.62}px system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, W / 2, H * 0.54, W * 0.9); }) }));
  m.position.set(x, y, z); return m;
};
const softDot = picture(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "#fff"); r.addColorStop(0.25, "rgba(255,235,170,.55)"); r.addColorStop(1, "rgba(255,210,110,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const bright = (hex, by) => new THREE.Color(hex).multiplyScalar(by);
function dust(count, size, place, by = 1.6) {
  const at = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) at.set(place(i), i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(at, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ map: softDot, color: bright("#fff", by), size, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
}
const GOLD = matter("metal", "#e0a94a", 0.8, { metalness: 1, roughness: 0.42, bump: 0.25 });
const IRON = matter("metal", "#4a4f58", 0.6, { metalness: 0.85, roughness: 0.75, bump: 1.1 });
const flamePic = picture(64, 128, g => { g.filter = "blur(3px)"; const r = g.createRadialGradient(32, 88, 2, 32, 78, 50); r.addColorStop(0, "#fff8e0"); r.addColorStop(0.35, "#ffd070"); r.addColorStop(0.75, "#ff8a22"); r.addColorStop(1, "rgba(255,80,0,0)"); g.fillStyle = r; g.beginPath(); g.moveTo(32, 8); g.bezierCurveTo(40, 44, 54, 70, 50, 94); g.bezierCurveTo(46, 118, 18, 118, 14, 94); g.bezierCurveTo(10, 70, 26, 44, 32, 8); g.fill(); });
const flame = (size, by = 5) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: flamePic, color: bright("#fff", by), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); q.center.set(0.5, 0.15); q.scale.set(size * 0.5, size, 1); q.userData.size = size; return q; };

/* ==================== OUTSIDE: the big house and its doors ==================== */
const outside = new THREE.Scene();
const R = 2, UP = 3.1;                                   // half the doorway's width, and where the arch starts
const archTop = x => UP + Math.sqrt(Math.max(0, R * R - x * x));
const HAZE = "#7f8fae";
outside.fog = new THREE.Fog(HAZE, 24, 135);
outside.environment = reflections(renderer, ["#2a3a2c", "#a9a2a8", "#2f5688"], [["#ffb070", 5, -14, 3, 9, 14, 5], ["#cfe0ff", 6, -8, 13, 8, 5, 5], ["#ffb35c", 9, 4, 4, 12, 1.5, 2.5]]);
outside.environmentIntensity = 0.75;
outside.add(new THREE.HemisphereLight("#9db8e6", "#5d6b50", 1.0));
const sun = new THREE.DirectionalLight("#ffcf9e", 2.5);           // the last low light of the day
sun.position.set(-13, 11, 15); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.04; sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 15, bottom: -13, far: 55 });
const rim = new THREE.DirectionalLight("#a9bfe8", 0.9); rim.position.set(12, 14, -10);
outside.add(sun, rim);

const build = (...things) => outside.add(...things.flat(9));
/* Evening sky with drifting clouds and a moon */
const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { time: { value: 0 }, haze: { value: new THREE.Color(HAZE) } }, vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: `varying vec3 d; uniform float time; uniform vec3 haze;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += n(p) * a; p = p * 2.03 + 7.1; a *= .5; } return s; }
  void main(){ vec3 v = normalize(d); float y = max(v.y, 0.);
    vec3 c = mix(vec3(.95, .42, .2), vec3(.42, .3, .42), smoothstep(0., .13, y)); c = mix(c, vec3(.07, .15, .36), smoothstep(.08, .3, y)); c = mix(c, vec3(.012, .032, .1), smoothstep(.25, .62, y));
    vec2 p = v.xz / (y + .16) * 1.5 + vec2(time * .006, 0.); float k = fbm(p + fbm(p * 1.4) * .8), cover = smoothstep(.5, .8, k) * smoothstep(.02, .16, y), lit = smoothstep(.75, .45, fbm(p + vec2(.18, -.12)));
    c = mix(c, mix(vec3(.09, .11, .2), mix(vec3(1., .5, .3), vec3(.3, .36, .55), smoothstep(.08, .4, y)), lit), cover * .75);
    float m = dot(v, normalize(vec3(-.46, .285, -1.))); c += vec3(1., .93, .78) * (smoothstep(.99945, .99958, m) * (2.6 - n(v.xy * 90.) * 1.3) + pow(max(m, 0.), 700.) * .45 + pow(max(m, 0.), 60.) * .1) * (1. - cover * .5);
    gl_FragColor = vec4(mix(haze, c, smoothstep(-.02, .05, v.y)), 1.); }` })); sky.renderOrder = -1; sky.frustumCulled = false; build(sky);

const wallStone = matter("stone", "#efdfc2", 3.7, { bump: 0.85 }), towerStone = matter("stone", "#e9d8b8", 3.6, { bump: 0.85 }), trimStone = matter("stone", "#d9d2c4", 9, { bump: 0.7 }), footStone = matter("stone", "#bdbab2", 3.8), roofTiles = matter("slate", "#5f8fc4", 2.4);
const barkWood = matter("wood", "#7a5232", 1);
const slab = tone => matter("plaster", tone, 1.2, { bump: 1.3 });

const G = -0.54;                                           // the ground. The doors stand at the top of three steps
const front = poly([[-6, G], [6, G], [6, 6.6], [0, 11.2], [-6, 6.6]]);
const hole = new THREE.Path(); hole.moveTo(-R, G); hole.lineTo(-R, UP); hole.absarc(0, UP, R, Math.PI, 0, true); hole.lineTo(R, G); hole.closePath();
front.holes.push(hole);
build(flat(front, 0.4, wallStone, 0, 0, -0.3, 0.01));
const chevron = (low, high, out, slope = 0.7667) => poly([[-out, low - out * slope], [0, low], [out, low - out * slope], [out, high - out * slope], [0, high], [-out, high - out * slope]]);
build(flat(chevron(11.22, 11.78, 6.9), 2.5, roofTiles, 0, 0, -0.5), flat(chevron(10.9, 11.24, 6.6), 0.42, trimStone, 0, 0, 0.0, 0.05), flat(chevron(10.72, 10.92, 6.45), 0.24, trimStone, 0, 0, 0, 0.04));
{ /* Real slates along the edge of the roof, ridge caps on top, and small stone blocks below */
  const slates = [], blocks = [], a = Math.atan(0.7667), long = Math.hypot(6.95, 6.95 * 0.7667);
  for (const s of [-1, 1]) {
    for (let r = 0; r < 2; r++) for (let i = 0; i < 25; i++) { const q = (i + (r ? 0.5 : 0)) / 25 * long; slates.push([place(s * q * Math.cos(a), 11.62 - r * 0.3 - q * Math.sin(a), 0.79 + r * -0.012, -0.12, 0, -s * a, 0.335, 0.4, 0.05), tint("#4f7fb4", (rnd() - 0.5) * 0.13, (rnd() - 0.5) * 0.03)]); }
    for (let i = 0; i < 19; i++) { const q = (i + 0.5) / 19 * long; slates.push([place(s * q * Math.cos(a), 11.8 - q * Math.sin(a), -0.05, 0, 0, -s * a, 0.44, 0.11 + (i % 2) * 0.02, 1.86), tint("#42699a", (rnd() - 0.5) * 0.1)]); }
    for (let i = 1; i < 21; i++) { const q = i / 21 * 6.3; blocks.push([place(s * q, 10.6 - q * 0.7667, 0.02, 0, 0, 0, 0.17, 0.24, 0.24), tint("#d9d2c4", (rnd() - 0.6) * 0.1)]); }
  }
  const one = box(1, 1, 1, null, 0.08); build(copies(one, matter("plaster", "#fff", 0.6, { bump: 1.2, roughness: 0.75 }), slates), copies(one, matter("plaster", "#fff", 0.5, { bump: 1 }), blocks));
}

const arched = (w, h) => { const q = new THREE.Shape(); q.moveTo(-w / 2, 0); q.lineTo(w / 2, 0); q.lineTo(w / 2, h - w / 2); q.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); q.closePath(); return q; };
const ringed = (w, h, t) => { const q = arched(w + t * 2, h + t); q.holes.push(new THREE.Path(arched(w, h).getPoints(24))); return q; };
/* Old leaded glass with a warm room behind it */
const leaded = (g, w, h) => {
  const l = g.createRadialGradient(w / 2, h * 0.62, 4, w / 2, h * 0.55, h * 0.62); l.addColorStop(0, "#fff0bd"); l.addColorStop(0.45, "#ffbf5c"); l.addColorStop(1, "#a94f16"); g.fillStyle = l; g.fillRect(0, 0, w, h);
  const s = w / 4; for (let y = -1; y < h / s * 2 + 1; y++) for (let x = -1; x < 6; x++) { g.fillStyle = rnd() < 0.5 ? `rgba(255,240,190,${rnd() * 0.3})` : `rgba(90,30,0,${rnd() * 0.3})`; const X = (x + (y % 2) / 2) * s, Y = y * s / 1.6; g.beginPath(); g.moveTo(X, Y - s / 1.6); g.lineTo(X + s / 2, Y); g.lineTo(X, Y + s / 1.6); g.lineTo(X - s / 2, Y); g.fill(); }
  g.strokeStyle = "#1d130b"; g.lineWidth = w / 42; for (let i = -12; i < 24; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s + h / 1.25, h); g.moveTo(i * s, 0); g.lineTo(i * s - h / 1.25, h); g.stroke(); }
};
const glassPic = picture(256, 448, leaded), roundPic = picture(320, 320, leaded);
const litGlass = map => new THREE.MeshStandardMaterial({ color: "#1a1410", emissive: "#fff", emissiveMap: map, emissiveIntensity: 1.85, roughness: 0.12 });
const windowLight = litGlass(glassPic), roundLight = litGlass(roundPic);
const flatWrap = (g, w, h) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h); return g; };
const archWin = (x, y, z, w = 0.95, h = 1.6) => {
  const pane = mesh(flatWrap(new THREE.ShapeGeometry(arched(w, h), 24), w, h), windowLight, 0, 0, 0.0), k = 7, wedge = (w / 2 + 0.2) * Math.PI / k;
  const g = group(pane, flat(ringed(w, h, 0.05), 0.12, IRON, 0, 0, 0.04), flat(ringed(w + 0.1, h + 0.05, 0.2), 0.2, slab("#a8a49b"), 0, 0, 0.04, 0.05), Array.from({ length: k }, (_, i) => { const a = (i + 0.5) / k * Math.PI, r = w / 2 + 0.17; return spin(mesh(box(wedge * 0.95, i === 3 ? 0.4 : 0.3, 0.3, null, 0.04), slab(["#c5c0b4", "#b3aea3", "#bdb7aa"][i % 3]), Math.cos(a) * r, h - w / 2 + Math.sin(a) * r, 0.07), 0, 0, a - Math.PI / 2); }),
    B(0.05, h, 0.06, IRON, 0, 0, 0.05), B(w, 0.05, 0.06, IRON, 0, h * 0.42, 0.05), B(w + 0.6, 0.14, 0.42, slab("#c9c4b8"), 0, -0.14, 0.1), [-1, 1].map(s => B(0.16, 0.2, 0.26, slab("#a8a49b"), s * (w / 2 + 0.08), -0.33, 0.06)));
  g.position.set(x, y, z); return g;
};
const lampGlow = (x, y, z, size) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot, color: "#ffb765", transparent: true, opacity: 0.32, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); q.position.set(x, y, z); q.scale.setScalar(size); return q; };
const lanterns = [], slateTiles = [], corbels = [];
for (const s of [-1, 1]) {
  const tx = s * 7.3, tz = -1.5;
  build(B(0.5, 7, 3, wallStone, s * 5.75, G, -1.7));                                                               // side walls
  const tower = (points, m, y) => { const g = new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), 64), p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, g.attributes.uv.getX(i) * 9.2, p.getY(i)); return mesh(g, m, tx, y, tz); };
  build(tower([[1.55, 0], [1.47, 8.4], [1.47, 8.9]], towerStone, G),
    tower([[1.47, 0], [1.6, 0.03], [1.62, 0.1], [1.56, 0.17], [1.47, 0.2]], trimStone, 3.42),                               // a stone band half way up
    tower([[1.47, 0], [1.72, 0.1], [1.78, 0.16], [1.78, 0.34], [1.9, 0.44], [1.92, 0.52], [1.86, 0.58], [0.5, 0.6]], trimStone, 7.98),
    tower([[1.55, 0.98], [1.64, 0.9], [1.68, 0.78], [1.78, 0.68], [1.8, 0]], footStone, G), tower([[2.0, 0], [0, 3.62]], matter("slate", "#33557e", 0.6), 8.5));
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; corbels.push([place(tx + Math.sin(a) * 1.58, 7.86, tz + Math.cos(a) * 1.58, 0, a, 0, 0.2, 0.3, 0.3), tint("#cfc7b6", (rnd() - 0.6) * 0.1)]); }
  for (let r = 0; r < 19; r++) { const t = r / 19, reach = 2.1 * (1 - t) + 0.03, n = Math.max(5, Math.round(reach * 6.283 / 0.33)); for (let i = 0; i < n; i++) { const a = (i + (r % 2) / 2) / n * 6.283; slateTiles.push([place(tx + Math.sin(a) * reach, 8.5 + 3.62 * t + 0.1, tz + Math.cos(a) * reach, -0.44 + (rnd() - 0.5) * 0.05, a, (rnd() - 0.5) * 0.06, reach * 6.283 / n * 0.95, 0.33, 0.045), tint("#4f7fb4", (rnd() - 0.5) * 0.14 - (r % 5 === 2 ? 0.05 : 0), (rnd() - 0.5) * 0.03)]); } }
  build(C(0.1, 0.2, 0.3, IRON, tx, 11.95, tz), C(0.035, 0.05, 0.6, GOLD, tx, 12.15, tz), S(0.17, GOLD, tx, 12.75, tz), C(0.001, 0.05, 0.35, GOLD, tx, 12.88, tz));
  build(archWin(tx, 4.1, 0.0, 0.7, 1.35), archWin(tx, 1.5, 0.02, 0.7, 1.35), archWin(s * 4.35, 4.9, -0.08), archWin(s * 4.35, 1.5, -0.08));
  build(B((6 - R) - 0.1, 0.72, 0.2, footStone, s * (R + 6) / 2, G, 0), B((6 - R) - 0.05, 0.1, 0.3, slab("#bdb8ac"), s * (R + 6) / 2, G + 0.72, 0));   // stone foot of the wall
  /* Lanterns that really light the wall */
  const lx = s * 3.25, light = new THREE.PointLight("#ffa040", 11, 8, 1.9); light.position.set(lx, 3.86, 0.75); lanterns.push(light);
  build(B(0.16, 0.6, 0.06, IRON, lx, 3.8, -0.07), spin(T(0.24, 0.025, IRON, lx, 4.24, 0.17, 3.1), 0, Math.PI / 2, 0), C(0.05, 0.24, 0.2, IRON, lx, 4.02, 0.42), S(0.045, IRON, lx, 4.26, 0.42), C(0.2, 0.15, 0.06, IRON, lx, 3.54, 0.42), [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => B(0.022, 0.44, 0.022, IRON, lx + a * 0.14, 3.59, 0.42 + b * 0.14)), light, lampGlow(lx, 3.8, 0.7, 2.3));
  const glassBox = mesh(new THREE.BoxGeometry(0.26, 0.4, 0.26), new THREE.MeshStandardMaterial({ color: "#ffcf80", emissive: "#ff9a3a", emissiveIntensity: 1.1, transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false }), lx, 3.8, 0.42), burn = flame(0.36, 7); glassBox.castShadow = false; burn.position.set(lx, 3.66, 0.44); light.userData.flame = burn; build(glassBox, burn);
  build(bush(0.8, "#5f9a50", s * 5.3, G + 0.45, 0.9, rnd, 900), bush(0.6, "#6fa855", s * 6.3, G + 0.35, 1.2, rnd, 520), bush(0.55, "#78ab58", s * 4.35, G + 0.3, 1.0, rnd, 460));
  for (const [x, z, h] of [[11, -2, 7.4], [13.6, -4, 9.2], [16.2, -1.5, 6.8], [19.5, -7, 9.5]]) build(fir(h * 0.29, h, s * x, G, z, rnd));
}
{
  const one = box(1, 1, 1, null, 0.1); build(copies(one, matter("plaster", "#fff", 0.6, { bump: 1.2, roughness: 0.75 }), slateTiles), copies(one, matter("plaster", "#fff", 0.5, { bump: 1 }), corbels));
  /* Ivy climbing the corners of the house */
  const ivy = [];
  for (const [x0, high, stems] of [[-5.62, 6.0, 8], [5.68, 3.6, 6]]) for (let n = 0; n < stems; n++) { let x = x0 + (rnd() - 0.5) * 0.7; const end = high * (0.45 + rnd() * 0.55); for (let y = 0; y < end; y += 0.035) { x += (rnd() - 0.5) * 0.09; x = clamp(x, x0 - 0.45, x0 + 0.5); const k = 1 - y / end * 0.4; ivy.push([place(x + (rnd() - 0.5) * 0.24, G + 0.5 + y, -0.07 + rnd() * 0.09, 0.5 + rnd() * 0.7, (rnd() - 0.5) * 1.2, Math.PI + (rnd() - 0.5) * 1.8, 0.17 * k), tint(rnd() < 0.1 ? "#8a6a2c" : "#5f9147", (rnd() - 0.5) * 0.13)]); } }
  build(leaves(ivy));
}
build(flat((() => { const q = new THREE.Shape(); q.absarc(0, 0, 1.12, 0, 6.2832); const o = new THREE.Path(); o.absarc(0, 0, 0.78, 0, 6.2832, true); q.holes.push(o); return q; })(), 0.3, trimStone, 0, 8.1, 0, 0.06), Array.from({ length: 16 }, (_, i) => spin(mesh(box(0.36, 0.3, 0.36, null, 0.04), slab(["#c5c0b4", "#b3aea3", "#bdb7aa"][i % 3]), Math.cos(i / 16 * 6.283) * 0.96, 8.1 + Math.sin(i / 16 * 6.283) * 0.96, 0.03), 0, 0, i / 16 * 6.283 - Math.PI / 2)));
{ const g = new THREE.CircleGeometry(0.8, 48); const rose = mesh(g, roundLight, 0, 8.1, -0.05); build(rose, Array.from({ length: 4 }, (_, i) => spin(mesh(box(0.05, 1.56, 0.07, null), IRON, 0, 8.1, 0.0), 0, 0, i * Math.PI / 4)), T(0.36, 0.03, IRON, 0, 8.1, 0)); }

/* The ground, grass, steps and path */
build(spin(mesh(wrapRound(new THREE.CircleGeometry(150, 64), 300, 300), matter("grass", "#86a862", 5), 0, G, 0), -Math.PI / 2));
{
  const blade = new THREE.ConeGeometry(0.022, 1, 3, 1); blade.translate(0, 0.5, 0);
  const list = []; for (let i = 0, n = matchMedia("(pointer: coarse)").matches ? 5000 : 13000; i < n; i++) { const x = (rnd() - 0.5) * 44, z = -1.5 + rnd() ** 1.3 * 17; if (Math.abs(x) < 1.55 + rnd() * 0.25 || (Math.abs(x) < 3.6 && z < 2.6) || (Math.abs(x) < 9 && z < 0.4)) continue; list.push([place(x, G - 0.02, z, (rnd() - 0.5) * 0.7, rnd() * 6, (rnd() - 0.5) * 0.7, 1, 0.12 + rnd() * 0.2, 1), tint("#7ca550", (rnd() - 0.5) * 0.17, (rnd() - 0.5) * 0.06)]); }
  build(copies(blade, new THREE.MeshStandardMaterial({ roughness: 0.8 }), list, false));
}
for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const w = 6.6 - i * 0.6, d = 2.5 - i * 0.6; build(mesh(box(w / 4 - 0.02, 0.18, d, null, 0.035), slab(["#a7a69f", "#b6b4ac", "#9c9b95", "#afaca2"][(i * 3 + k) % 4]), (k - 1.5) * w / 4, G + i * 0.18 + 0.09, d / 2 - 0.1)); }
for (let i = 0; i < 17; i++) for (const s of [-1, 1]) {                                                                     // uneven flagstones
  const w = 0.52 + rnd() * 0.12, d = 0.4 + rnd() * 0.08, q = Array.from({ length: 7 }, (_, k) => { const a = (k + rnd() * 0.5) / 7 * 6.283; return [Math.cos(a) * w * 1.08, Math.sin(a) * d * 1.1]; });
  build(spin(mesh(cut(poly(q), 0.12, 0.03, 4), slab(["#9a9992", "#aaa79d", "#8e8e89", "#b3ada0"][(i * 2 + s + 4) % 4]), s * 0.62 + (rnd() - 0.5) * 0.16, G + 0.02, 2.95 + i * 0.86 + (s > 0 ? 0.3 : 0)), -Math.PI / 2));
}
/* Mountains fading into the haze */
[[-62, 17, "#4c5a52", 3], [-100, 30, "#5d6474", 8]].forEach(([z, high, color, o]) => {
  const g = new THREE.PlaneGeometry(260, 60, 220, 50), p = g.attributes.position, shades = [], rock = new THREE.Color(color), snow = new THREE.Color("#dfe6f2"), c = new THREE.Color();
  const bump = (x, y) => Math.abs(Math.sin(x * 0.047 + o + Math.sin(y * 0.08) * 0.9)) * 0.45 + Math.abs(Math.sin(x * 0.11 + y * 0.07 + o * 2)) * 0.27 + Math.abs(Math.sin(x * 0.27 - y * 0.21 + o)) * 0.14 + Math.abs(Math.sin(x * 0.61 + y * 0.5)) * 0.07 + Math.abs(Math.sin(x * 1.3 - y * 1.1 + o)) * 0.035;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), h = (1 - bump(x, y)) * high * Math.max(0, 1 - Math.abs(y) / 30) * 1.25; p.setXYZ(i, x, h + G - 0.5, y); c.copy(rock).lerp(snow, ease(h + Math.sin(x * 1.7) * 1.1, high * 0.72, high * 0.86)); shades.push(c.r, c.g, c.b); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); m.position.z = z; build(m);
});

/* Stone arch around the doors */
const GREY = ["#a9a79f", "#97968f", "#b8b4a9", "#a19f97"].map(slab);
const ringShape = new THREE.Shape(); ringShape.moveTo(R + 0.05, G); ringShape.lineTo(R + 0.75, G); ringShape.lineTo(R + 0.75, UP); ringShape.absarc(0, UP, R + 0.75, 0, Math.PI, false); ringShape.lineTo(-R - 0.75, G); ringShape.lineTo(-R - 0.05, G); ringShape.lineTo(-R - 0.05, UP); ringShape.absarc(0, UP, R + 0.05, Math.PI, 0, true); ringShape.closePath();
build(flat(ringShape, 0.4, slab("#5f5e5a"), 0, 0, -0.08));                                                          // the darker joints
const stone = (shape, i) => mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.34, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.07, bevelSegments: 4, curveSegments: 10 }), GREY[i % 4], 0, 0, -0.06);
for (let i = 0; i < 9; i++) {
  const a = i / 9 * Math.PI + 0.03, b = (i + 1) / 9 * Math.PI - 0.03, far = R + (i === 4 ? 1.02 : 0.84), q = new THREE.Shape();
  q.absarc(0, UP, far, a, b, false); q.absarc(0, UP, R + 0.08, b, a, true); q.closePath();
  const one = stone(q, i * 3 + 1); if (i === 4) one.position.z = 0.02; build(one);
}
for (const s of [-1, 1]) [0.78, 0.6, 0.7, 0.52, 0.5].reduce((y, h, i) => {
  const a = s * (R + 0.08), b = s * (R + (i % 2 ? 0.74 : 0.9));
  build(stone(poly([[a, y + 0.055], [b, y + 0.055], [b, y + h - 0.055], [a, y + h - 0.055]]), i + (s > 0 ? 2 : 0)));
  return y + h;
}, 0);

/* The two doors. Each one turns around its own hinge, and nothing else moves */
const PLANKS = ["#c98a4c", "#b97a3f", "#d39655"].map((c, i) => matter("wood", c, [0.8 + i * 0.05, 1.7], { bump: 1.5, roughness: 0.9 }));
function leaf(side) {
  const g = new THREE.Group(), at = x => side * (x - R);          // x = distance from the middle, turned into distance from the hinge
  const strip = (x0, x1, y0, gap, depth, colour, z = 0) => {
    const q = [[at(x0), y0], [at(x1), y0]];
    for (let i = 0; i <= 12; i++) { const x = lerp(x1, x0, i / 12); q.push([at(x), archTop(x) - gap]); }
    return flat(poly(q), depth, colour, 0, 0, z, 0.018);
  };
  g.add(strip(0.02, 1.95, 0.03, 0.05, 0.1, "#5b3219"));                                                                    // dark wood seen between the planks
  for (let i = 0; i < 5; i++) g.add(strip(0.045 + i * 0.382, 0.018 + (i + 1) * 0.382, 0.05, 0.09, 0.17, PLANKS[(i * 2 + (side > 0 ? 1 : 0)) % 3]));
  g.add(strip(0.015, 0.13, 0.03, 0.05, 0.22, IRON), strip(1.83, 1.95, 0.03, 0.03, 0.22, IRON));
  const rim = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI / 2; rim.push([side * (Math.cos(a) * (R - 0.04) - R), UP + Math.sin(a) * (R - 0.04)]); } for (let i = 20; i >= 0; i--) { const a = i / 20 * Math.PI / 2; rim.push([side * (Math.cos(a) * (R - 0.17) - R), UP + Math.sin(a) * (R - 0.17)]); }
  g.add(flat(poly(rim), 0.22, IRON));
  const studs = [], across = (y, h) => { g.add(B(R - 0.08, h, 0.215, IRON, at(R / 2), y, 0)); for (let i = 0; i < 5; i++) studs.push([place(at(0.235 + i * 0.382), y + h / 2, 0.11, 0, 0, 0, h > 0.2 ? 0.05 : 0.034)]); };
  across(0.04, 0.42); across(0.72, 0.1); across(UP + 0.5, 0.1);
  g.add(copies(new THREE.SphereGeometry(1, 14, 10), IRON, studs));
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
  build(g);
  return g;
}
const leftDoor = leaf(-1), rightDoor = leaf(1);

/* The light behind the doors */
const glowPic = picture(256, 256, g => { const r = g.createRadialGradient(128, 128, 8, 128, 128, 128); r.addColorStop(0, "#ffffff"); r.addColorStop(0.4, "#fff2c4"); r.addColorStop(1, "#ffb63d"); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
const behind = new THREE.Mesh(new THREE.PlaneGeometry(11, 9), new THREE.MeshBasicMaterial({ map: glowPic, color: bright("#fff", 2.2), fog: false })); behind.position.set(0, 3, -3.15); outside.add(behind);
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
const flies = dust(60, 0.2, () => [(rnd() - 0.5) * 24, rnd() * 11 + 0.3, rnd() * 9 + 0.5]); outside.add(flies);
const stars = dust(260, 0.7, () => [(rnd() - 0.5) * 260, 34 + rnd() * 90, -125], 2.4); outside.add(stars);

/* ==================== INSIDE: the library and its lectern ==================== */
const inside = new THREE.Scene();
inside.background = new THREE.Color("#0b0705");
inside.environment = reflections(renderer, ["#1c100a", "#4a3020", "#2a1a10"], [["#ffb45a", 14, -7, 5, 6, 1.6, 2.6], ["#ffb45a", 14, 7, 5, 6, 1.6, 2.6], ["#ffd9a0", 5, 0, 12, 7, 9, 3], ["#6f9be0", 5, -9, 6, -6, 3, 7], ["#6f9be0", 5, 9, 6, -6, 3, 7]]);
const roomLight = new THREE.HemisphereLight("#ffecd6", "#5a4636", 0.5);
const lamp = new THREE.DirectionalLight("#ffe6c4", 2);
lamp.position.set(-5, 11, 10); lamp.target.position.set(0, 2, -2); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.normalBias = 0.025; lamp.shadow.radius = 4;
Object.assign(lamp.shadow.camera, { left: -12, right: 12, top: 12, bottom: -9, far: 45 });
lamp.shadow.autoUpdate = false;                                      // its shadows only change when a book flies
const spot = new THREE.SpotLight("#ffeccb", 0, 30, 0.42, 0.7, 2); spot.position.set(-2.5, 8, 8.5); spot.target.position.set(0, 2.8, 0); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.normalBias = 0.02; spot.shadow.radius = 5; spot.shadow.camera.near = 2;
const magic = new THREE.PointLight("#ffcb74", 0, 7, 1.7); magic.position.set(0, 2.5, 1.05);      // the glow from the open book lights the room
inside.add(roomLight, lamp, lamp.target, spot, spot.target, magic);
const warm = [-1, 1].map(() => { const q = new THREE.PointLight("#ffab5e", 12, 13, 1.6); inside.add(q); return q; });

const wood = matter("wood", "#a88058", 1.1, { bump: 0.8, roughness: 0.95 }), darkWood = matter("wood", "#7b5a3e", 1, { bump: 0.8, roughness: 0.9 }), caseBack = matter("wood", "#5e4634", 0.9, { bump: 1.2 });
const roomStone = matter("stone", "#c2a27a", 4.6, { bump: 1.2 }), sillStone = slab("#cdbfa6");
inside.add(mesh(wrapRound(new THREE.PlaneGeometry(40, 20), 40, 20), roomStone, 0, 8, -5.1), spin(mesh(wrapRound(new THREE.PlaneGeometry(44, 24), 44, 24), matter("floor", "#b08a66", 2.6, { roughness: 0.95 }), 0, 0, 5), -Math.PI / 2));
/* Carved wood trim that runs along the top or bottom of a bookcase */
const trim = (w, points, m, y, z, x = 0) => { const g = new THREE.ExtrudeGeometry(poly(points), { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(-Math.PI / 2); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getY(i) + p.getZ(i), p.getX(i)); return mesh(g, m, x, y, z); };
const CROWN = [[0, 0], [0.05, 0], [0.07, 0.05], [0.05, 0.09], [0.12, 0.13], [0.2, 0.22], [0.23, 0.3], [0.28, 0.31], [0.28, 0.37], [0, 0.37]], BASE = [[0, 0], [0.12, 0], [0.12, 0.16], [0.08, 0.2], [0.09, 0.24], [0.03, 0.28], [0, 0.28]];

const spines = ["#8a2f28", "#a04a30", "#2c5f4a", "#44755f", "#29497a", "#476c98", "#93702f", "#b88f45", "#613c66", "#744e30", "#94826a", "#27445a"];
/* Plain books that fill a row. They only decorate the room */
const roundBook = (() => {                                             // rounded back, hard covers
  const q = new THREE.Shape(); q.moveTo(-0.5, -0.5); q.lineTo(-0.5, 0.4); q.quadraticCurveTo(0, 0.6, 0.5, 0.4); q.lineTo(0.5, -0.5); q.lineTo(0.36, -0.5); q.lineTo(0.36, 0.36); q.lineTo(-0.36, 0.36); q.lineTo(-0.36, -0.5); q.closePath();
  const g = new THREE.ExtrudeGeometry(q, { depth: 1, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -0.5); g.rotateX(-Math.PI / 2); g.scale(1, 1, -1); const at = g.attributes.position; for (let i = 0; i < at.count; i += 3) { const a = [0, 1, 2].map(k => at.getComponent(i + 1, k)), b = [0, 1, 2].map(k => at.getComponent(i + 2, k)); at.setXYZ(i + 1, ...b); at.setXYZ(i + 2, ...a); } g.computeVertexNormals();
  for (let i = 0; i < at.count; i++) g.attributes.uv.setXY(i, at.getX(i) * 0.15 + at.getZ(i) * 0.6, at.getY(i) * 0.8); return g;
})();
const bandShape = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true, -1.05, 2.1); g.scale(0.58, 1, 0.3); g.translate(0, 0, 0.27); return g; })();
const unit = new THREE.BoxGeometry(1, 1, 1);
const newRow = () => ({ books: [], bands: [], pages: [] });
function fillRow(list, from, to, y, z, turn = 0, x0 = 0, z0 = 0, most = 0.88) {
  const spot = new THREE.Matrix4().compose(new THREE.Vector3(x0, 0, z0), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(1, 1, 1));
  let lean = 0;
  for (let at = from; at < to - 0.2;) {
    if (rnd() < 0.05) { at += 0.12; lean = 0.13; continue; }
    const t = 0.09 + rnd() * 0.11, h = (0.68 + rnd() * 0.32) * most, d = 0.52 + rnd() * 0.1, x = at + t / 2 + lean * h / 2, out = z + (rnd() - 0.5) * 0.05, one = new THREE.Matrix4().multiplyMatrices(spot, place(x, y + h / 2, out, 0, 0, lean)), put = (which, m, colour) => list[which].push([new THREE.Matrix4().multiplyMatrices(one, m), colour]);
    put("books", place(0, 0, 0, 0, 0, 0, t, h, d), tint(spines[Math.floor(rnd() * spines.length)], (rnd() - 0.5) * 0.08));
    put("pages", place(0, 0, -0.03, 0, 0, 0, t * 0.74, h * 0.96, d * 0.86), "#efe0bd");
    if (rnd() < 0.7) for (const f of rnd() < 0.5 ? [-0.36, 0.36] : [-0.38, -0.3, 0.2, 0.38]) put("bands", place(0, h * f, 0, 0, 0, 0, t, 0.022, d), rnd() < 0.8 ? "#ffffff" : "#c08a4a");
    at += t + 0.008; if (lean) { at += 0.05; lean = 0; }
  }
}
const bookSkin = matter("leather", "#fff", 0.3, { bump: 1.1 }), pageSkin = matter("edges", "#fff", 1), goldLeaf = new THREE.MeshStandardMaterial({ color: "#e8b95a", metalness: 1, roughness: 0.34, side: THREE.DoubleSide });
const fillers = list => group(copies(roundBook, bookSkin, list.books), copies(unit, pageSkin, list.pages, false), copies(bandShape, goldLeaf, list.bands, false));
const frame = (w, h) => [B(w, h, 0.08, caseBack, 0, 0, -0.42), [-1, 1].map(s => [B(0.16, h, 0.92, wood, s * w / 2, 0, 0), B(0.24, h - 0.5, 0.05, wood, s * w / 2, 0.24, 0.47), [-0.055, 0, 0.055].map(q => B(0.026, h - 1.1, 0.03, darkWood, s * w / 2 + q, 0.55, 0.488)), B(0.31, 0.16, 0.1, wood, s * w / 2, h - 0.42, 0.48), B(0.31, 0.3, 0.1, wood, s * w / 2, 0.02, 0.48)]), B(w + 0.3, 0.14, 1.02, darkWood, 0, h - 0.14, 0), trim(w + 0.4, CROWN, wood, h - 0.13, 0.47), B(w + 0.7, 0.07, 1.3, wood, 0, h + 0.24, 0.1), B(w + 0.24, 0.26, 0.96, darkWood, 0, 0, 0), trim(w + 0.3, BASE, darkWood, 0, 0.46)];

/* The night outside the windows */
const night = [true, false].map(moonlit => new THREE.MeshBasicMaterial({ map: picture(384, 992, (g, w, h) => {
  const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, "#0a1734"); l.addColorStop(0.55, "#20457c"); l.addColorStop(0.85, "#5f84b4"); l.addColorStop(1, "#c08a78"); g.fillStyle = l; g.fillRect(0, 0, w, h);
  g.fillStyle = "#fff"; for (let i = 0; i < 90; i++) { g.globalAlpha = 0.2 + rnd() * 0.7; g.beginPath(); g.arc(rnd() * w, rnd() * h * 0.7, 0.5 + rnd() * 1.3, 0, 7); g.fill(); } g.globalAlpha = 1;
  if (moonlit) { const m = g.createRadialGradient(w * 0.64, h * 0.24, 20, w * 0.64, h * 0.24, 200); m.addColorStop(0, "rgba(220,232,255,.65)"); m.addColorStop(1, "rgba(160,190,255,0)"); g.fillStyle = m; g.fillRect(0, 0, w, h); g.fillStyle = "#fffdf0"; g.beginPath(); g.arc(w * 0.64, h * 0.24, 33, 0, 7); g.fill(); g.fillStyle = "rgba(150,160,185,.35)"; for (const [x, y, r] of [[-8, -8, 8], [10, 4, 10], [-6, 13, 6], [8, -16, 5]]) { g.beginPath(); g.arc(w * 0.64 + x, h * 0.24 + y, r, 0, 7); g.fill(); } }
  g.filter = "blur(14px)"; for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? "150,170,210" : "70,95,140"},.22)`; g.beginPath(); g.ellipse(rnd() * w, h * (0.25 + rnd() * 0.5), 90 + rnd() * 90, 14 + rnd() * 16, 0, 0, 7); g.fill(); } g.filter = "none";
  for (let layer = 0; layer < 2; layer++) { g.fillStyle = ["#233c58", "#0d1b26"][layer]; for (let x = -20; x < w + 20; x += 15 + rnd() * 16) { const top = h * (0.8 + layer * 0.07) - rnd() * 60, y = 22 + layer * 8; g.beginPath(); g.moveTo(x, top); g.lineTo(x + y, h); g.lineTo(x - y, h); g.fill(); } g.fillRect(0, h * 0.95, w, h); }
  g.strokeStyle = "#0a0c12"; g.lineWidth = 5; for (let i = -14; i < 26; i++) { g.beginPath(); g.moveTo(i * w / 6, 0); g.lineTo(i * w / 6 + h / 1.35, h); g.moveTo(i * w / 6, 0); g.lineTo(i * w / 6 - h / 1.35, h); g.stroke(); }
}), color: bright("#fff", 1.25) }));
const paneShape = flatWrap(new THREE.ShapeGeometry(arched(1.7, 4.4), 24), 1.7, 4.4);
const shaftPic = picture(64, 128, g => { const a = g.createLinearGradient(0, 0, 0, 128); a.addColorStop(0, "rgba(255,255,255,.75)"); a.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = a; g.fillRect(0, 0, 64, 128); g.globalCompositeOperation = "destination-in"; const b = g.createLinearGradient(0, 0, 64, 0); b.addColorStop(0, "transparent"); b.addColorStop(0.5, "#fff"); b.addColorStop(1, "transparent"); g.fillStyle = b; g.fillRect(0, 0, 64, 128); });
const shaftSkin = new THREE.MeshBasicMaterial({ map: shaftPic, color: "#7ea6ea", transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });

/* The two sides of the room. They move apart to make space for the shelf */
const sides = [-1, 1].map(q => {
  const list = newRow(), view = new THREE.Mesh(paneShape, night[q > 0 ? 1 : 0]); view.position.set(q * 1.6, 2.6, -4.92);
  const g = group(flat(ringed(1.7, 4.4, 0.24), 0.42, sillStone, q * 1.6, 2.6, -4.92, 0.06), flat(ringed(2.1, 4.6, 0.14), 0.3, slab("#b3a386"), q * 1.6, 2.6, -4.96, 0.05), view, B(0.08, 4.35, 0.1, darkWood, q * 1.6, 2.6, -4.84), [1.1, 2.2, 3.3].map(y => B(1.7, 0.07, 0.1, darkWood, q * 1.6, 2.6 + y, -4.84)), B(2.5, 0.18, 0.62, sillStone, q * 1.6, 2.32, -4.75));
  for (let i = 0; i < 3; i++) {                                       // moonlight falling through the window
    const s = new THREE.BufferGeometry(), x = q * 1.6 + (i - 1) * 0.5, z = -4.7; s.setAttribute("position", new THREE.Float32BufferAttribute([x - 0.45, 6.4, z, x + 0.45, 6.4, z, x - 0.7 - q * 1.3, 0.1, 0.4, x + 0.7 - q * 1.3, 0.1, 0.4], 3)); s.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); s.setIndex([0, 2, 1, 1, 2, 3]); g.add(new THREE.Mesh(s, shaftSkin));
  }
  const low = group(B(2.3, 1.7, 0.08, caseBack, 0, 0, -0.4), [-1.15, 1.15].map(x => B(0.12, 1.7, 0.85, wood, x, 0, 0)), B(2.5, 0.12, 1.0, wood, 0, 1.72, 0), trim(2.4, CROWN.map(([a, b]) => [a * 0.35, b * 0.35]), wood, 1.6, 0.42), B(2.3, 0.09, 0.8, wood, 0, 0.92, 0), B(2.4, 0.14, 0.9, darkWood, 0, 0, 0)); low.position.set(q * 1.6, 0, -4.5); g.add(low);
  for (const y of [0.14, 1.01]) fillRow(list, q * 1.6 - 1.05, q * 1.6 + 1.05, y, -4.5, 0, 0, 0, y > 1 ? 0.62 : 0.76);
  for (const z of [-3.0, -0.5]) {
    const c = group(frame(2.4, 8.4), Array.from({ length: 7 }, (_, i) => B(2.4, 0.09, 0.85, wood, 0, 1.22 + i * 1.05, 0))); c.position.set(q * 3.4, 0, z); c.rotation.y = -q * Math.PI / 2; g.add(c);
    for (let i = 0; i < 8; i++) fillRow(list, -1.08, 1.08, 0.26 + i * 1.05, 0, -q * Math.PI / 2, q * 3.4, z);
  }
  g.add(fillers(list)); inside.add(g); return g;
});
const ladder = group([-0.32, 0.32].map(x => B(0.08, 6.6, 0.1, wood, x, 0, 0)), Array.from({ length: 11 }, (_, i) => spin(C(0.032, 0.032, 0.64, wood, 0, 0.17 + i * 0.56, 0), 0, 0, Math.PI / 2)), [-0.32, 0.32].map(x => B(0.1, 0.12, 0.12, GOLD, x, 0, 0))); ladder.position.set(-2.55, 0, -3.5); ladder.rotation.x = -0.14; sides[0].add(ladder);
/* An old globe on a turned stand */
const globePic = picture(1024, 512, (g, w, h) => {
  g.fillStyle = "#5d8791"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(235,215,165,.35)"; g.lineWidth = 1.5; for (let i = 0; i <= 12; i++) { g.beginPath(); g.moveTo(i * w / 12, 0); g.lineTo(i * w / 12, h); g.moveTo(0, i * h / 12); g.lineTo(w, i * h / 12); g.stroke(); }
  const land = pts => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"]((x + 180) / 360 * w, (90 - y) / 180 * h)); g.closePath(); g.fillStyle = "#c9ab6b"; g.fill(); g.strokeStyle = "#7a5a2c"; g.lineWidth = 3; g.lineJoin = "round"; g.stroke(); };
  land([[-165, 65], [-130, 70], [-95, 72], [-80, 63], [-62, 52], [-70, 43], [-81, 30], [-97, 26], [-88, 16], [-82, 9], [-95, 16], [-108, 24], [-122, 36], [-125, 49], [-150, 60]]); land([[-80, 8], [-60, 9], [-36, -7], [-42, -23], [-58, -38], [-68, -54], [-74, -48], [-71, -20], [-81, -5]]); land([[-17, 15], [-6, 35], [10, 37], [32, 31], [43, 12], [51, 11], [40, -10], [34, -25], [19, -35], [12, -16], [9, 4], [-8, 5]]); land([[-9, 37], [-1, 49], [8, 58], [25, 70], [60, 72], [105, 77], [170, 68], [160, 60], [135, 45], [121, 31], [108, 12], [100, 8], [90, 22], [78, 8], [68, 24], [48, 29], [35, 36], [26, 40], [12, 44], [0, 41]]); land([[114, -22], [131, -12], [143, -12], [153, -28], [144, -38], [130, -32], [116, -34]]); land([[-50, 62], [-25, 70], [-22, 82], [-55, 80]]);
});
const globe = group(mesh(turned([[0, 0], [0.5, 0], [0.52, 0.05], [0.44, 0.1], [0.2, 0.15], [0.09, 0.24], [0.07, 0.34], [0.13, 0.42], [0.13, 0.5], [0.06, 0.58], [0.055, 0.8], [0.1, 0.9], [0.12, 0.98], [0, 1.0]]), darkWood), spin(mesh(new THREE.SphereGeometry(0.52, 48, 32), new THREE.MeshPhysicalMaterial({ map: globePic, roughness: 0.55, clearcoat: 0.7, clearcoatRoughness: 0.25 }), 0, 1.62, 0), 0, 1.2, 0.35), spin(T(0.6, 0.03, GOLD, 0, 1.62, 0), 0, 0.5, 0.35)); globe.position.set(1.2, 0, -2.6); sides[1].add(globe);
/* A woven rug */
const rugPic = picture(1024, 1024, (g, w) => {
  const ring = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(w / 2, w / 2, r * w / 2, 0, 7); g.fill(); }, petals = (n, r, a, b, c) => { g.fillStyle = c; for (let i = 0; i < n; i++) { g.save(); g.translate(w / 2, w / 2); g.rotate(i / n * 6.2832); g.beginPath(); g.ellipse(0, -r * w / 2, a, b, 0, 0, 7); g.fill(); g.restore(); } };
  ring(1, "#4f1c1f"); ring(0.95, "#c39a58"); ring(0.93, "#5e2024"); petals(48, 0.86, 11, 22, "#c9a263"); ring(0.79, "#c39a58"); ring(0.775, "#22384a"); petals(24, 0.68, 20, 36, "#a5443c"); petals(24, 0.68, 9, 20, "#dcbf86"); ring(0.57, "#c39a58"); ring(0.555, "#6d262a"); petals(12, 0.38, 30, 70, "#c9a263"); petals(12, 0.38, 18, 52, "#22384a"); ring(0.17, "#c9a263"); ring(0.12, "#7b2d30");
  for (let i = 0; i < 26000; i++) { g.fillStyle = rnd() < 0.5 ? "rgba(0,0,0,.09)" : "rgba(255,235,200,.07)"; g.fillRect(rnd() * w, rnd() * w, 7, 2); }
});
{ const { normalMap } = matter("plaster", "#fff", 0.1); inside.add(spin(mesh(new THREE.CircleGeometry(2.4, 72), new THREE.MeshStandardMaterial({ map: rugPic, normalMap, roughness: 1 }), 0, 0.03, 0.1), -Math.PI / 2), mesh(new THREE.CylinderGeometry(2.4, 2.42, 0.03, 72, 1, true), matter("plaster", "#4f1c1f", 0.2), 0, 0.015, 0.1)); }
/* Piles of old books on the floor */
const lying = (() => { const g = roundBook.clone(); g.rotateZ(Math.PI / 2); return g; })();
for (const [q, x, z, n] of [[0, -0.6, -1.9, 5], [0, 0.5, -2.6, 3], [1, -0.5, -2.9, 4], [1, 1.9, -1.2, 5], [0, -1.9, -1.2, 4]]) {
  const books = [], pages = [], bands = []; let y = 0;
  for (let i = 0; i < n; i++) { const t = 0.13 + rnd() * 0.08, w = 0.98 - i * 0.05, turn = (rnd() - 0.5) * 0.9, at = (sx, sy, sz, dx = 0) => place(x, y + t / 2, z, 0, turn, 0, sx, sy, sz).multiply(new THREE.Matrix4().makeTranslation(dx, 0, 0)); books.push([at(w, t, 0.72), tint(spines[(i * 5 + Math.round(x * 3) + 30) % 12], (rnd() - 0.5) * 0.06)]); pages.push([at(w * 0.95, t * 0.72, 0.62), "#efe0bd"]); y += t + 0.004; }
  sides[q].add(copies(lying, bookSkin, books), copies(unit, pageSkin, pages, false));
}

/* The big shelf with all the books you can open. It is rebuilt when the screen changes shape */
const BRASS = matter("metal", "#8f6a34", 0.5, { metalness: 0.6, roughness: 1, bump: 0.4 });
const SHELF_Z = -4.3, SLOT = 1.36, ROW = 1.74, ONSHELF = 1.06;
let shelf, built = "";
function buildShelf(columns, bottom) {
  const key = columns + "/" + bottom.toFixed(2); if (key === built) return; built = key; still = 0;
  if (shelf) { inside.remove(shelf); shelf.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.geometry && !o.isSprite) o.geometry.dispose(); }); }
  const rows = Math.ceil(BOOKS.length / columns), w = columns * SLOT + 0.35, top = bottom + rows * ROW, list = newRow();
  shelf = group(frame(w, top + 0.2));
  for (let i = 0; i <= rows; i++) shelf.add(B(w, 0.11, 0.9, wood, 0, bottom + i * ROW - 0.11, 0), B(w - 0.1, 0.035, 0.04, BRASS, 0, bottom + i * ROW - 0.075, 0.45));
  const below = Math.max(0, Math.round((bottom - 0.26) / 0.95)), step = below ? (bottom - 0.26) / below : 0;
  for (let i = 0; i < below; i++) { if (i) shelf.add(B(w, 0.09, 0.85, wood, 0, 0.26 + i * step - 0.09, 0)); fillRow(list, -w / 2 + 0.12, w / 2 - 0.1, 0.26 + i * step, 0, 0, 0, 0, Math.min(0.88, step - 0.16)); }
  if (list.books.length) shelf.add(fillers(list));
  shelf.position.z = SHELF_Z - 0.12; inside.add(shelf);
  BOOKS.forEach((b, i) => {
    const row = Math.floor(i / columns), inRow = Math.min(columns, BOOKS.length - row * columns), gap = inRow < columns ? Math.min(SLOT * 1.17, (w - 0.35) / inRow) : SLOT;
    b.home.set((i % columns - (inRow - 1) / 2) * gap, bottom + (rows - 1 - row) * ROW + BH * ONSHELF / 2 + 0.01, SHELF_Z);
  });
  sides.forEach((g, i) => { g.position.x = (i ? 1 : -1) * w / 2; });
  warm.forEach((q, i) => { q.position.set((i ? 1 : -1) * (w / 2 + 0.4), top - 1.2, -1.6); });
  candles.forEach((c, i) => { const q = i % 2 ? 1 : -1, n = i >> 1; c.userData.at = [q * (w / 2 + [0.55, 1.9, 1.0, 2.5][n]), [top - 0.5, top - 1.5, bottom + 1.6, bottom + 0.6][n], [-2.6, -2.2, -2.9, -1.8][n]]; });
}

/* The lectern. TILT is how far its top leans back */
const TILT = 0.95, TOP = new THREE.Vector3(0, 1.95, 0.1);
const desk = group(B(3.05, 2.0, 0.12, wood, 0, -1.0, -0.06), mesh(box(2.72, 1.68, 0.02, null), matter("leather", "#5b2020", 0.6, { bump: 1 }), 0, 0, 0.004), B(3.17, 0.1, 0.18, GOLD, 0, 0.98, -0.06), [-1, 1].map(q => B(0.08, 2.0, 0.18, GOLD, q * 1.55, -1.0, -0.06)), [-1, 1].map(q => [S(0.09, GOLD, q * 1.55, 1.04, -0.05)]), B(3.17, 0.12, 0.42, darkWood, 0, -1.08, 0.08)); desk.position.copy(TOP); desk.rotation.x = -TILT;
const PANEL = { w: 3.4, h: 0.6, y: 0.96, z: 1.2 };                  // its flat front holds the four buttons
const panel = group(B(PANEL.w, PANEL.h, 0.24, wood, 0, PANEL.y, PANEL.z - 0.12), [0, PANEL.h].map(y => B(PANEL.w + 0.06, 0.035, 0.27, GOLD, 0, PANEL.y + y - 0.0175, PANEL.z - 0.12)));
const stand = mesh(turned([[0, 0], [1.02, 0], [1.05, 0.06], [1.0, 0.14], [0.86, 0.17], [0.88, 0.25], [0.8, 0.31], [0.5, 0.36], [0.34, 0.46], [0.24, 0.6], [0.2, 0.72], [0.3, 0.8], [0.32, 0.86], [0.27, 0.92], [0.17, 0.98], [0.2, 1.12], [0.28, 1.3], [0.36, 1.46], [0.36, 1.62], [0, 1.66]], 56), darkWood, 0, 0.03, -0.1), collar = mesh(turned([[0.2, 0], [0.33, 0.02], [0.345, 0.05], [0.33, 0.08], [0.2, 0.1]], 48), GOLD, 0, 0.81, -0.1);
inside.add(panel, desk, stand, collar);

const motes = dust(140, 0.07, () => [(rnd() - 0.5) * 13, rnd() * 7 + 0.3, rnd() * 6 - 3], 1.1); inside.add(motes);
const wax = new THREE.MeshPhysicalMaterial({ color: "#f3e3c4", roughness: 0.45, emissive: "#ff9a45", emissiveIntensity: 0.32, clearcoat: 0.4 });
const candles = Array.from({ length: 8 }, () => [0, 0, 0]).map(at => {
  const drip = Array.from({ length: 5 }, (_, i) => { const a = i * 1.3 + rnd(), l = 0.08 + rnd() * 0.16; return mesh(new THREE.CapsuleGeometry(0.014, l, 4, 8), wax, Math.sin(a) * 0.078, 0.37 - l / 2, Math.cos(a) * 0.078); });
  const g = group(mesh(turned([[0, 0], [0.075, 0], [0.082, 0.02], [0.078, 0.36], [0.07, 0.39], [0.05, 0.375], [0, 0.365]], 24), wax), drip, C(0.007, 0.007, 0.07, "#22344f", 0, 0.36, 0)), burn = flame(0.27, 6), glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot, color: "#ffae5c", transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
  burn.position.y = 0.4; glow.position.y = 0.5; glow.scale.setScalar(1.15); g.add(burn, glow); g.traverse(o => { o.castShadow = false; }); g.userData = { at, burn, glow }; inside.add(g); return g;
});

/* Covers use your site's own 2D drawings */
function drawing(slug) {                                              // the same building pictures the rest of the website uses
  const svg = document.querySelector(`template[data-art="${slug}"]`).content.querySelector("svg").cloneNode(true), style = document.createElementNS(svg.namespaceURI, "style");
  svg.setAttribute("width", 480); svg.setAttribute("height", 450); style.textContent = ".win{fill:#d8f1fb}"; svg.prepend(style);
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
}
const COVER_W = 480, COVER_H = 652, FACE = '"Avenir Next", system-ui, sans-serif';
/* The gold lines, pressed into the leather. Every cover shares them */
const goldLines = (g, line) => { line(6, () => g.strokeRect(24, 24, COVER_W - 48, COVER_H - 48)); line(2.5, () => g.strokeRect(36, 36, COVER_W - 72, COVER_H - 72)); for (const [x, y, a] of [[36, 36, 0], [COVER_W - 36, 36, 1], [COVER_W - 36, COVER_H - 36, 2], [36, COVER_H - 36, 3]]) { g.save(); g.translate(x, y); g.rotate(a * Math.PI / 2); line(3, () => { g.beginPath(); g.arc(0, 0, 30, 0, Math.PI / 2); g.stroke(); g.beginPath(); g.arc(17, 17, 5, 0, 7); g.stroke(); }); g.restore(); } line(4, () => { g.beginPath(); g.roundRect(54, 285, COVER_W - 108, 312, 20); g.stroke(); }); };
const pressed = (() => {
  const c = document.createElement("canvas"); c.width = COVER_W; c.height = COVER_H; const g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#000"; g.fillRect(0, 0, COVER_W, COVER_H); g.strokeStyle = "#fff"; goldLines(g, (w, go) => { g.lineWidth = w; go(); });
  const d = g.getImageData(0, 0, COVER_W, COVER_H).data, both = g.createImageData(COVER_W, COVER_H), bumps = g.createImageData(COVER_W, COVER_H), high = (x, y) => d[(clamp(y, 0, COVER_H - 1) * COVER_W + clamp(x, 0, COVER_W - 1)) * 4] / 255 * -1.3;
  const grain = new Float32Array(COVER_W * COVER_H).map((_, i) => Math.sin(i * 12.9898 % 6.283) * 0.12 + rnd() * 0.42), soft = (x, y) => { x = clamp(x, 1, COVER_W - 2); y = clamp(y, 1, COVER_H - 2); const i = y * COVER_W + x; return (grain[i] * 2 + grain[i - 1] + grain[i + 1] + grain[i - COVER_W] + grain[i + COVER_W]) / 6; };
  for (let y = 0; y < COVER_H; y++) for (let x = 0; x < COVER_W; x++) { const i = (y * COVER_W + x) * 4, m = d[i], nx = high(x - 1, y) + soft(x - 1, y) - high(x + 1, y) - soft(x + 1, y), ny = high(x, y + 1) + soft(x, y + 1) - high(x, y - 1) - soft(x, y - 1), n = 127.5 / Math.hypot(nx, ny, 1); bumps.data.set([nx * n + 127.5, ny * n + 127.5, n + 127.5, 255], i); both.data.set([0, m > 90 ? 78 : 140 + soft(x, y) * 130, m, 255], i); }
  const tex = image => { const k = document.createElement("canvas"); k.width = COVER_W; k.height = COVER_H; k.getContext("2d").putImageData(image, 0, 0); const t = new THREE.CanvasTexture(k); t.anisotropy = 8; return t; }, gloss = tex(both);
  return { normalMap: tex(bumps), roughnessMap: gloss, metalnessMap: gloss, roughness: 1, metalness: 1 };
})();
function cover(book) {
  const W = COVER_W, H = COVER_H;
  const t = picture(W, H, g => {
    g.fillStyle = book.color; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { g.fillStyle = rnd() < 0.6 ? "rgba(0,0,0,.035)" : "rgba(255,235,200,.03)"; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 10 + rnd() * 50, 6 + rnd() * 24, rnd() * 3, 0, 7); g.fill(); }
    const worn = g.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.64); worn.addColorStop(0, "rgba(0,0,0,0)"); worn.addColorStop(1, "rgba(20,8,0,.42)"); g.fillStyle = worn; g.fillRect(0, 0, W, H);
    g.strokeStyle = "#f0c669"; goldLines(g, (w, go) => { g.lineWidth = w; go(); });
    g.fillStyle = "#fff8e4"; g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = "rgba(0,0,0,.55)"; g.shadowOffsetY = 2; g.shadowBlur = 3;
    const lines = [], most = 376; let size = 74; g.font = `700 ${size}px ${FACE}`;
    for (const word of book.name.split(" ")) { const last = lines.at(-1); if (last && g.measureText(last + " " + word).width <= most) lines[lines.length - 1] += " " + word; else lines.push(word); }
    while (Math.max(...lines.map(l => g.measureText(l).width)) > most) g.font = `700 ${--size}px ${FACE}`;
    if (lines.length > 2 && size > 62) g.font = `700 ${size = 62}px ${FACE}`;
    const gap = Math.min(76, size * 1.06), start = 164 - (lines.length - 1) * gap / 2;
    lines.forEach((l, i) => g.fillText(l, W / 2, start + i * gap));
    g.shadowColor = "transparent"; const plate = g.createLinearGradient(0, 290, 0, 594); plate.addColorStop(0, "#fff4da"); plate.addColorStop(1, "#ecd7ae"); g.fillStyle = plate; g.beginPath(); g.roundRect(57, 288, W - 114, 306, 18); g.fill();
  });
  const image = new Image(); image.onload = () => { t.image.getContext("2d").drawImage(image, 90, 303, 300, 281); t.needsUpdate = true; }; image.src = drawing(book.slug);
  return t;
}
/* The two pages you see when a book lies open */
function openPages(b) {
  const paper = (g, W, H) => { const l = g.createLinearGradient(0, 0, W, 0); l.addColorStop(0, "#b99e70"); l.addColorStop(0.1, "#eedfbd"); l.addColorStop(0.8, "#f6ead0"); l.addColorStop(1, "#dcc79c"); g.fillStyle = l; g.fillRect(0, 0, W, H); for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(150,105,45,${rnd() * 0.05})`; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 10 + rnd() * 60, 10 + rnd() * 40, 0, 0, 7); g.fill(); } g.strokeStyle = "#a9803f"; g.lineWidth = 3; g.strokeRect(50, 42, W - 92, H - 84); g.lineWidth = 1; g.strokeRect(58, 50, W - 108, H - 100); };
  const right = picture(512, 700, (g, W, H) => paper(g, W, H)), left = picture(512, 700, (g, W, H) => {
    g.save(); g.translate(W, 0); g.scale(-1, 1); paper(g, W, H); g.restore(); g.fillStyle = "#4a2f17"; g.textAlign = "center"; g.textBaseline = "middle"; let size = 58; do g.font = `700 ${size--}px ${FACE}`; while (g.measureText(b.name).width > 360); g.fillText(b.name, W / 2 - 4, 130); g.fillStyle = "#a9803f"; g.fillRect(W / 2 - 74, 180, 140, 3);
    g.fillStyle = "#4a2f17"; g.font = `500 34px Georgia, serif`; let line = "", y = 246; for (const word of b.about.split(" ")) { if (g.measureText(line + word).width > 350) { g.fillText(line, W / 2 - 4, y); line = ""; y += 50; } line += word + " "; } g.fillText(line, W / 2 - 4, y);
  });
  const image = new Image(); image.onload = () => { const g = right.image.getContext("2d"); g.globalAlpha = 0.6; g.globalCompositeOperation = "multiply"; g.filter = "sepia(.75)"; g.drawImage(image, 86, 180, 350, 328); right.needsUpdate = true; }; image.src = drawing(b.slug);
  return { left, right };
}
const BW = 1, BH = 1.36, BD = 0.24, LEAVES = 5, LEFT = 0.13, PW = BW * 0.92, PH = BH * 0.93;
const beamPic = picture(4, 128, g => { const r = g.createLinearGradient(0, 128, 0, 0); r.addColorStop(0, "rgba(255,225,140,0)"); r.addColorStop(0.3, "rgba(255,215,130,.5)"); r.addColorStop(1, "rgba(255,225,140,0)"); g.fillStyle = r; g.fillRect(0, 0, 4, 128); });
/* Paper bulges up near the spine and slopes down to the outer edge */
const bulge = x => Math.sin(Math.PI * Math.min(1, x / PW) ** 0.45) * 0.032;
const paperEdge = matter("edges", "#fff3d6", [0.3, 0.1], { bump: 0.7 }), paperSkin = matter("paper", "#fff6e2", 0.9);
const block = thick => { const q = [[0, -thick]]; q.push([PW, -thick]); for (let i = 16; i >= 0; i--) q.push([PW * i / 16, bulge(PW * i / 16)]); const g = new THREE.ExtrudeGeometry(poly(q), { depth: PH, bevelEnabled: false }); g.translate(0, 0, -PH / 2); g.rotateX(Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) + p.getY(i), p.getZ(i)); return g; };
const sheet = () => { const g = new THREE.PlaneGeometry(PW - 0.01, PH - 0.01, 18, 1); g.translate(PW / 2, 0, 0); return g; };
const curve = (g, up, bend, lift = 0) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / PW; p.setZ(i, bulge(p.getX(i)) * up + bend * Math.sin(x * Math.PI * 0.85) + lift); } p.needsUpdate = true; g.computeVertexNormals(); return g; };
const rightBlock = block(BD * 0.55), leftBlock = block(LEFT), topSheet = curve(sheet(), 1, 0, 0.002), leafSheets = Array.from({ length: LEAVES }, sheet);   // only one book is ever open, so the turning pages are shared
const spineShape = (() => { const q = new THREE.Shape(); q.moveTo(0.02, -BD / 2 - 0.02); q.lineTo(0.02, BD / 2 + 0.02); q.quadraticCurveTo(-0.075, 0, 0.02, -BD / 2 - 0.02); const g = new THREE.ExtrudeGeometry(q, { depth: BH, bevelEnabled: false, curveSegments: 12 }); g.translate(0, 0, -BH / 2); g.rotateX(-Math.PI / 2); return g; })();
const ribShape = (() => { const g = spineShape.clone(); g.scale(1.22, 0.022, 1.02); return g; })();
const boardShape = box(BW, BH, 0.04, null, 0.014), faceShape = new THREE.PlaneGeometry(BW - 0.016, BH - 0.016), ribbonSkin = matter("leather", "#ffc02e", 0.15, { roughness: 0.6, bump: 0.4 }), liner = matter("paper", "#d9b98a", 0.6);
BOOKS.forEach(b => {
  const edge = matter("leather", b.color, 0.5, { bump: 1.1 });
  const face = mesh(faceShape, new THREE.MeshStandardMaterial({ map: cover(b), ...pressed }), BW / 2, 0, 0.0208), lid = mesh(boardShape, edge, BW / 2, 0, 0);
  const leftPages = mesh(leftBlock, paperEdge, 0, 0, -0.05); leftPages.add(mesh(topSheet, paperSkin)); leftPages.rotation.x = Math.PI; b.left = leftPages;       // pages stuck to the front cover
  b.lid = group(lid, face, mesh(new THREE.PlaneGeometry(BW * 0.96, BH * 0.96).rotateY(Math.PI), liner, BW / 2, 0, -0.0206), leftPages); b.lid.position.set(-BW / 2, 0, BD / 2 + 0.03);
  b.ribbon = flat(poly([[-0.065, 0], [0, 0.06], [0.065, 0], [0.065, 0.29], [-0.065, 0.29]]), 0.02, ribbonSkin, 0.41, BH / 2 - 0.26, BD / 2 + 0.075); b.ribbon.visible = false;
  b.page = mesh(topSheet, paperSkin, -BW / 2, 0, 0.012);
  b.spine = group(mesh(spineShape, edge), [-0.42, -0.2, 0.2, 0.42].map(y => mesh(ribShape, GOLD, 0, y * BH, 0))); b.spine.position.x = -BW / 2;
  b.body = group(mesh(boardShape, edge, 0, 0, -BD / 2 - 0.02), b.spine, mesh(rightBlock, paperEdge, -BW / 2, 0, 0.012), b.page, b.lid, b.ribbon);
  b.leaves = leafSheets.map((shape, i) => { const front = mesh(shape, paperSkin), back = mesh(shape, paperSkinBack()); const g = group(front, back); g.position.set(-BW / 2, 0, 0.014 + i * 0.004); g.visible = false; b.body.add(g); return g; });
  b.beam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.75, 2.9, 40, 1, true), new THREE.MeshBasicMaterial({ map: beamPic, color: "#ffd890", transparent: true, opacity: 0, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending })); b.beam.position.y = 1.35;
  b.holder = new THREE.Group();
  b.all = group(b.body, b.beam, b.holder); b.home = new THREE.Vector3(); b.body.userData.book = b;
  inside.add(b.all);
});
function paperSkinBack() { return paperSkinBack.one ??= Object.assign(paperSkin.clone(), { side: THREE.BackSide }); }
const sparks = dust(70, 0.13, () => [0, 0, 0], 3); sparks.visible = false; inside.add(sparks);
const sparkSeeds = Array.from({ length: 70 }, () => [rnd() * 6.28, 0.3 + rnd() * 1.2, rnd(), 0.25 + rnd() * 0.35]);

/* ==================== The floating houses, one for each book ==================== */
const heart = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(-0.5, 0.45, -1.25, 0.8, -1.25, 1.45); s.bezierCurveTo(-1.25, 2.15, -0.35, 2.3, 0, 1.7); s.bezierCurveTo(0.35, 2.3, 1.25, 2.15, 1.25, 1.45); s.bezierCurveTo(1.25, 0.8, 0.5, 0.45, 0, 0); return s; };
const glass = (color, opacity) => new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity, roughness: 0.06, clearcoat: 1, envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false });
const smoke = (x, y, z, r) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokePic, color: "#cfc6bd", transparent: true, opacity: 0.5, depthWrite: false })); q.position.set(x, y, z); q.scale.setScalar(r * 3.4); return q; };
const smokePic = picture(128, 128, g => { g.filter = "blur(9px)"; for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(255,255,255,${0.12 + rnd() * 0.16})`; g.beginPath(); g.arc(64 + (rnd() - 0.5) * 52, 64 + (rnd() - 0.5) * 52, 10 + rnd() * 16, 0, 7); g.fill(); } });
const LENS = new THREE.MeshPhysicalMaterial({ color: "#14243f", roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [220, 420], envMapIntensity: 2.6, emissive: "#16305c", emissiveIntensity: 0.35 });
const HOUSES = {
  photo: () => [B(2.2, 1.25, 0.95, "#3d5470"), B(2.24, 0.2, 0.99, "#e9b872", 0, 1.05), P(2.55, 0.8, 1.2, "#e4572e", 0, 1.25),
    D(0.53, 0.25, "#fff", 0.28, 0.6, 0.52), D(0.45, 0.5, "#1c2f4a", 0.28, 0.6, 0.6), [0.42, 0.37, 0.3].map((r, i) => T(r, 0.022, i ? "#9aa5b1" : GOLD, 0.28, 0.6, 0.855 - i * 0.004)), mesh(new THREE.SphereGeometry(0.42, 40, 20, 0, 6.2832, 0, 0.8).rotateX(Math.PI / 2), LENS, 0.28, 0.6, 0.55),
    door(-0.72, 0, 0.5, "#ffc94d", 0.72), D(0.17, 0.1, "#fff", 0, 1.55, 0.6), D(0.12, 0.13, "#ffe39a", 0, 1.55, 0.6, 0.8), C(0.16, 0.16, 0.42, "#d9573f", 0.72, 1.5), sideWin(1.1, 0.45, 0, 0.32), sideWin(-1.1, 0.45, 0, 0.32),
    [[-0.62, 0], [-1.12, 0.05]].map(([x, y], i) => D(0.27 + i * 0.03, 0.12, "#22344f", x, 2.0 - i * 0.35 + y, -0.1))],
  animals: () => [B(1.9, 1.4, 1.4, "#e39a5a"), P(2.3, 0.85, 1.7, "#c8553d", 0, 1.4), [-1, 1].map(s => [spin(mesh(new THREE.ConeGeometry(0.3, 0.62, 4), "#e39a5a", s * 0.72, 2.12, 0.35), 0, 0.78, -s * 0.2), D(0.2, 0.08, "#fff", s * 0.45, 1.02, 0.71), D(0.1, 0.12, "#1c2f4a", s * 0.45, 1.02, 0.72),
      [0, 1].map(i => spin(B(0.5, 0.025, 0.025, "#22344f", s * 0.95, 0.68 - i * 0.14, 0.75), 0, 0, s * (0.12 - i * 0.25)))]), S(0.1, "#e0567a", 0, 0.8, 0.74), door(0, 0, 0.71, "#7a4526", 0.6), spin(T(0.42, 0.1, "#e39a5a", 0.95, 0.5, -0.75, 3.6), 0, 1.2, 0), sideWin(-0.96, 0.6, 0, 0.36)],
  arts: () => [C(1, 0.88, 1.5, "#fdf3e3"), C(1.05, 1.05, 0.14, "#dfe5ec", 0, 1.45), C(0.94, 0.94, 0.05, "#c2407f", 0, 1.58), [[0.5, 0.5, 0.86], [-0.62, 0.34, 0.78], [0.86, 0.3, 0.5], [-0.9, 0.6, 0.42]].map(([x, l, z]) => [C(0.12, 0.12, l, "#c2407f", x, 1.52 - l, z), S(0.12, "#c2407f", x, 1.52 - l, z)]),
    [["#3a7bd5", -0.35, 0.28], ["#ffc94d", 0.12, -0.05], ["#4da86b", 0.5, -0.38]].map(([c, x, a]) => { const g = group(C(0.06, 0.06, 1.1, "#c98d4e"), C(0.09, 0.09, 0.18, "#9aa5b1", 0, 1.1), C(0.02, 0.12, 0.34, c, 0, 1.28)); g.position.set(x, 1.5, 0); g.rotation.z = a; return g; }), door(0, 0, 0.9, "#3a7bd5", 0.75), win(0, 0.95, 0.95, 0.26)],
  making: () => [B(2.2, 1, 1.1, "#d9573f"), P(2.4, 0.6, 1.25, "#b8402b", 0, 1), T(0.36, 0.07, "#22344f", 0, 1.5, 0, Math.PI), door(0, 0, 0.56, "#ffc94d", 0.7), win(-0.72, 0.4, 0.56), win(0.72, 0.4, 0.56),
    (() => { const g = group(B(0.14, 1.25, 0.14, "#c98d4e"), B(0.62, 0.26, 0.26, "#8793a1", 0, 1.2)); g.position.set(0.72, 0.95, -0.2); g.rotation.z = -0.2; return g; })(), (() => { const g = group(B(0.15, 1.1, 0.08, "#8793a1"), T(0.17, 0.075, "#8793a1", 0, 1.24, 0, 4.7)); g.position.set(-0.75, 0.95, -0.2); g.rotation.z = 0.2; return g; })()],
  cooking: () => [C(1.05, 0.95, 1.2, "#e8622c"), C(1.12, 1.12, 0.12, "#f2f4f7", 0, 1.18), (() => { const m = mesh(new THREE.SphereGeometry(1.02, 36, 14, 0, 6.3, 0, Math.PI / 2), "#f7a233", 0, 1.3, 0, false); m.scale.y = 0.55; return m; })(), S(0.14, "#22344f", 0, 1.95),
    [-1, 1].map(s => spin(T(0.25, 0.07, "#22344f", s * 1.1, 0.85, 0), Math.PI / 2)), door(0, 0, 0.97, "#fff6e6", 0.72), win(-0.55, 0.5, 0.86, 0.26), win(0.55, 0.5, 0.86, 0.26), [[0, 2.35, 0.13], [0.15, 2.65, 0.17], [-0.05, 3.0, 0.2]].map(([x, y, r]) => smoke(x + 0.45, y, 0, r))],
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
  outdoors: () => [C(1.6, 1.4, 0.16, "#86bd7d", 0, -0.16), P(2, 1.5, 1.7, "#f08c2e", -0.2, 0), P(0.85, 1.05, 0.04, "#22344f", -0.2, 0, 0.87), flat(poly([[-0.5, 0], [-0.24, 0], [-0.02, 1.02]]), 0.05, "#ffd28a", -0.2, 0, 0.9), flat(poly([[0.5, 0], [0.24, 0], [0.02, 1.02]]), 0.05, "#ffd28a", -0.2, 0, 0.9), C(0.03, 0.03, 0.5, "#6b4a30", -0.2, 1.4), flat(poly([[0, 0], [0.4, 0.13], [0, 0.26]]), 0.03, "#e4572e", -0.2, 1.62), C(0.09, 0.12, 0.4, "#6b4a30", 1.12, 0, -0.45), fir(0.55, 1.75, 1.12, 0, -0.45, rnd, 13), fir(0.36, 1.1, -1.25, 0, 0.5, rnd, 10), spin(C(0.05, 0.05, 0.42, "#8a5a34", 1.02, -0.12, 0.75), 0, 0.5, 1.5), spin(C(0.05, 0.05, 0.42, "#8a5a34", 1.02, -0.12, 0.75), 0, -0.6, 1.5), (() => { const q = flame(0.55, 5); q.position.set(1.02, 0.08, 0.8); return q; })(), sideWin(0.42, 0.35, 0, 0.3)],
  reading: () => [B(1.7, 1.15, 1.3, "#fff6e6"), [-1, 1].map(s => { const g = group(B(1.5, 0.08, 1.75, "#35679c", 0, 0.13), B(1.4, 0.13, 1.6, "#fffaf0", 0, 0)); g.position.set(s * 0.62, 1.5, 0); g.rotation.z = -s * 0.68; return g; }), door(0, 0, 0.66, "#e4572e", 0.72), win(-0.55, 0.45, 0.66, 0.28), win(0.55, 0.45, 0.66, 0.28), sideWin(0.86, 0.45, 0, 0.36), sideWin(-0.86, 0.45, 0, 0.36), (() => { const g = group(C(0.11, 0.11, 0.9, "#ffc94d"), mesh(new THREE.ConeGeometry(0.11, 0.24, 24), "#f3d2a2", 0, 1.02, 0), S(0.035, "#22344f", 0, 1.12)); g.position.set(0.72, 1.35, -0.25); return g; })(), flat(poly([[-0.09, 0], [0, 0.1], [0.09, 0], [0.09, 0.7], [-0.09, 0.7]]), 0.03, "#e4572e", -0.55, 0.95, 0.92)],
  science: () => [C(0.34, 1.05, 1.5, glass("#c9f0ee", 0.45)), C(0.66, 1.0, 0.8, "#1fae98", 0, 0.03), C(0.34, 0.34, 0.6, glass("#c9f0ee", 0.45), 0, 1.5), C(0.44, 0.44, 0.1, "#f2f4f7", 0, 2.08), door(0, 0, 0.98, "#ffc94d", 0.66), win(-0.5, 0.32, 0.74, 0.24), win(0.5, 0.32, 0.74, 0.24), [[0.15, 1.0, 0.11], [-0.12, 1.25, 0.09], [0.05, 1.6, 0.12], [-0.05, 2.35, 0.15], [0.22, 2.65, 0.11]].map(([x, y, r], i) => S(r, i % 2 ? "#ffc94d" : "#7fe3cf", x, y, 0, 0.3)), P(0.62, 0.26, 0.22, "#e4572e", 0, 0.68, 0.95)],
  seniors: () => [(() => { const m = S(1, "#8fa8dc", 0, 0.9); m.scale.y = 0.88; return m; })(), C(0.6, 0.7, 0.12, "#6d83b8", 0, -0.02), C(0.45, 0.55, 0.14, "#fff6e6", 0, 1.68), S(0.13, "#ffc94d", 0, 1.94), spin(C(0.11, 0.24, 0.95, "#8fa8dc", 1.15, 0.6), 0, 0, -0.85), spin(T(0.42, 0.09, "#8fa8dc", -1.02, 0.95, 0, 3.9), 0, 0, 1.15), door(0, 0.12, 0.94, "#e4572e", 0.72), win(-0.52, 0.85, 0.86, 0.26), win(0.52, 0.85, 0.86, 0.26), [[1.6, 1.55, 0.09], [1.72, 1.8, 0.12]].map(([x, y, r]) => smoke(x, y, 0, r * 1.2)), [[-0.3, 1.45], [0.3, 1.45], [0, 1.35]].map(([x, y]) => S(0.08, "#e0567a", x, y, 0.72))],
  sports: () => { const f = (1 + Math.sqrt(5)) / 2, spots = []; for (const a of [-1, 1]) for (const b of [-f, f]) spots.push([0, a, b], [a, b, 0], [b, 0, a]);
    return [S(1, "#fdfdfd", 0, 1.1), spots.map(p => { const v = new THREE.Vector3(...p).normalize().applyAxisAngle(new THREE.Vector3(1, 0, 0), 0.55), m = mesh(new THREE.CylinderGeometry(0.3, 0.33, 0.05, 5), "#22344f", v.x * 0.985, 1.1 + v.y * 0.985, v.z * 0.985); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); return m; }),
      B(0.62, 0.8, 0.5, "#fff6e6", 0, 0.1, 0.82), P(0.85, 0.36, 0.65, "#e4572e", 0, 0.9, 0.82), door(0, 0.1, 1.08, "#35679c", 0.62), C(1.25, 1.15, 0.14, "#4da86b", 0, 0), C(0.025, 0.025, 0.6, "#22344f", 0, 2.05), flat(poly([[0, 0], [0.46, 0.15], [0, 0.3]]), 0.03, "#ffc94d", 0, 2.34)]; },
  tech: () => [B(1.9, 1.35, 1, "#dfe5ec", 0, 0.35), P(2.2, 0.6, 1.2, "#35679c", 0, 1.7), B(1.55, 0.78, 0.06, "#1c2f4a", 0, 0.82, 0.51), [-1, 1].map(s => [D(0.12, 0.08, "#7fe3ff", s * 0.38, 1.3, 0.54, 0.7), C(0.13, 0.13, 0.35, "#8793a1", s * 0.5, 0), B(0.42, 0.12, 0.7, "#5b6b7e", s * 0.5, -0.08, 0.1), D(0.2, 0.12, "#8793a1", s * 1.0, 1.0).rotateZ(Math.PI / 2)]), spin(T(0.2, 0.035, "#7fe3ff", 0, 1.1, 0.55, Math.PI), 0, 0, Math.PI), door(0, 0.35, 0.51, "#ffc94d", 0.42), C(0.03, 0.03, 0.45, "#22344f", 0, 2.2), S(0.11, "#e4572e", 0, 2.7, 0, 0.6)],
  other: () => [S(1, "#e4572e", 0, 2.3), [0, 1, 2, 3].map(i => spin(T(1.0, 0.055, i % 2 ? "#ffc94d" : "#fff6e6", 0, 2.3), 0, i * Math.PI / 4)), [[-0.38, -0.3], [0.38, -0.3], [-0.38, 0.3], [0.38, 0.3]].map(([x, z]) => C(0.02, 0.02, 0.75, "#6b4a30", x, 0.85, z)), B(1, 0.65, 0.8, "#fff6e6"), P(1.25, 0.36, 1, "#35679c", 0, 0.65), door(-0.2, 0, 0.41, "#e4572e", 0.46), win(0.25, 0.22, 0.41, 0.2)],
};
function makeHouse(b) {
  model = true; const g = group((HOUSES[b.slug] ?? HOUSES.other)().flat(9).filter(Boolean)); model = false;
  const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
  g.position.set(-mid.x, -box.min.y, -mid.z);
  const fit = group(g); fit.scale.setScalar(Math.min(2.35 / size.y, 2.5 / Math.hypot(size.x, size.z)));
  b.turner = group(fit); b.holder.add(b.turner);
}
function printPages(b) {
  const { left, right } = openPages(b), page = map => new THREE.MeshStandardMaterial({ map, normalMap: paperSkin.normalMap, roughness: 0.92 });
  b.page.material = page(right); left.wrapS = THREE.RepeatWrapping; left.repeat.x = -1; b.leaves[0].children[1].material = Object.assign(page(left), { side: THREE.BackSide });
}

/* ==================== What happens when you press things ==================== */
/* wanted = the book you asked for. chosen = the book that is out of the shelf right now */
let still = 0;                                                       // how many frames since the shadows last changed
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
  camerafilm.size(W, H); still = 0; camera.aspect = shape; camera.updateProjectionMatrix();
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
const flicker = i => calm.matches ? 1 : 1 + 0.07 * Math.sin(time * 9.1 + i * 4) + 0.05 * Math.sin(time * 17.3 + i * 7) + 0.04 * Math.sin(time * 3.7 + i);
function moveOutside() {
  /* The doors swing open, light pours out, and then you walk in */
  const quick = calm.matches, low = W / H < 0.8 ? 5.6 : 6.5;
  const open = mode === "door" ? 0 : ease(since, 0.1, quick ? 0.6 : 2.1), walk = mode === "door" || quick ? 0 : ease(since, 1.2, 3.5) ** 1.4;
  leftDoor.rotation.y = open * 1.75; rightDoor.rotation.y = -open * 1.75;
  if (open > 0 && open < 1) still = 0;
  halo.material.opacity = open * 0.32; halo.scale.setScalar(5 + open * 9);
  spill.intensity = open * 60; sky.material.uniforms.time.value = time;
  lanterns.forEach((q, i) => { const f = flicker(i); q.intensity = 11 * f; q.userData.flame.scale.set(0.18 * (2 - f), 0.36 * f, 1); });
  rays.children.forEach((q, i) => { q.material.opacity = open * (0.24 + 0.14 * Math.sin(time * 1.3 + i * 2)); });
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
    chosen = wanted; if (chosen) { if (!chosen.turner) makeHouse(chosen); if (!chosen.printed) { chosen.printed = true; printPages(chosen); } chosen.turner.rotation.y = quick ? -0.35 : -4.05; }
  }
  look = quick ? +!!wanted : toward(look, wanted ? 1 : 0, step / 0.9);
  camera.position.lerpVectors(eye, near, ease(look)); camera.rotation.set(0, 0, 0); placeControls();
  if (hovered || wanted || chosen || BOOKS.some(b => b.hover)) still = 0;
  lamp.shadow.needsUpdate = still < 4 && !(chosen && chosen.k > LANDED && chosen === wanted);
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
    b.lid.rotation.y = -lid * Math.PI;
    const down = ease(lid, 0.35, 1), full = lerp(0.35, 1, ease(b.k, 0.55, 0.9)); b.lid.position.z = lerp(BD / 2 + 0.03, -BD / 2 - 0.02, down); b.left.scale.z = full; b.left.position.z = -0.0206 - LEFT * full;   // the cover sinks onto the lectern and fills with pages
    b.spine.scale.z = lerp(1, 0.1, down); b.spine.position.z = -BD / 2 * down;
    b.ribbon.visible = b.picked && lid < 0.02;
    b.leaves.forEach((q, i) => { const t = ease(b.k, 0.52 + (LEAVES - 1 - i) * 0.035, 0.7 + (LEAVES - 1 - i) * 0.035); q.visible = b === chosen && lid > 0.02; if (q.visible) { const turn = ease(t); q.rotation.y = -t * Math.PI; q.position.z = 0.014 + lerp(i, LEAVES - 1 - i, t) * 0.004; curve(leafSheets[i], Math.cos(turn * Math.PI), Math.sin(t * Math.PI) * (0.2 - i * 0.015)); } });
    b.beam.visible = b.holder.visible = rise > 0;
    b.beam.material.opacity = rise * (0.42 + 0.08 * Math.sin(time * 1.4));
    b.holder.position.set(0, lerp(0.05, 0.72, rise) + (quick ? 0 : Math.sin(time * 1.1) * 0.07 * rise), -0.1);
    b.holder.scale.setScalar(Math.max(0.001, rise * 0.86));
    if (b.turner && !quick) { b.turner.rotation.y += step * (0.38 + (1 - rise) * 0.8); b.turner.rotation.z = Math.sin(time * 0.8) * 0.03; }
  }
  const out = chosen ? chosen.k : 0, glow = ease(out, 0.4, 1);
  roomLight.intensity = lerp(0.7, 0.42, glow); lamp.intensity = lerp(2.3, 0.85, glow); inside.environmentIntensity = lerp(1, 0.7, glow); spot.intensity = 50 + glow * 230; magic.intensity = glow * 1.5;
  warm.forEach((q, i) => { q.intensity = lerp(13, 9, glow) * flicker(i); }); INDOORS.blurBy = glow * 0.6; INDOORS.focus = camera.position.z + 1.6;
  sparks.visible = out > 0.72 && !quick;
  if (sparks.visible) {
    const at = sparks.geometry.attributes.position;
    sparkSeeds.forEach(([a, r, o, v], i) => { const t = (time * v * 0.5 + o) % 1, w = r * (0.5 + t * 0.6); at.setXYZ(i, Math.cos(a + t * 1.6) * w, t * 3, Math.sin(a + t * 1.6) * w); });
    at.needsUpdate = true; sparks.position.set(0, 2.1, 0.1); sparks.material.opacity = ease(out, 0.72, 1);
  }
  motes.position.y = quick ? 0 : Math.sin(time * 0.3) * 0.25;
  candles.forEach((c, i) => { const [x, y, z] = c.userData.at; c.position.set(x, y + (quick ? 0 : Math.sin(time * 0.7 + i * 1.7) * 0.1), z); const f = flicker(i + 3), { burn, glow } = c.userData; burn.scale.set(0.135 * (2 - f), 0.27 * f, 1); glow.material.opacity = 0.35 * f; });
}
setMode(location.hash === "#library" ? "shelf" : "door");
$("wait").remove();
/* Get the library ready while you look at the castle, so walking in is smooth */
async function prepare() {
  await camerafilm.ready(inside, camera, inside);
  for (const b of BOOKS) { while (chosen || mode === "entering") await new Promise(r => setTimeout(r, 300)); if (!b.turner) { makeHouse(b); await camerafilm.ready(b.turner, camera, inside); } await new Promise(r => setTimeout(r, 60)); }
}
setTimeout(prepare, 400);
const shadows = () => { renderer.shadowMap.needsUpdate = still++ < 4; };
renderer.setAnimationLoop(() => {
  const real = clock.getDelta(), step = Math.min(real, 0.05);
  time += calm.matches ? 0 : step; since += step;
  if (mode === "shelf") { moveInside(step); shadows(); camerafilm.draw(inside, camera, INDOORS, time); }
  else { if (mode === "door") $("flash").style.opacity = 0; moveOutside(); shadows(); camerafilm.draw(outside, camera, OUTDOORS, time); }
  if (mode !== "entering" && camerafilm.watch(real * 1000)) camerafilm.size(W, H);
});
````

## house-look.js
````js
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
````
