// 3D background (three.js, vendored in /vendor so it works on GitHub Pages without a CDN).
// A wireframe "core" sits in a drifting particle field with two orbit rings.
// While the agent intro runs (body.building) the core spins fast and pulses on each
// step; once the site is online it calms down and follows the cursor and scroll.

import * as THREE from "./vendor/three.module.min.js";

const canvas = document.getElementById("bg");
const body = document.body;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
} catch (_) {
  canvas.remove(); // no WebGL: the page still works, just without the 3D layer
}

if (renderer) {
  const TEAL = new THREE.Color(0x5eead4);
  const VIOLET = new THREE.Color(0xa78bfa);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x07090d, 0.06);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  // ── core: nested icosahedra
  const core = new THREE.Group();
  scene.add(core);

  const outer = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.6, 1)),
    new THREE.LineBasicMaterial({ color: TEAL, transparent: true, opacity: 0.55 })
  );
  const inner = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(0.9, 0)),
    new THREE.LineBasicMaterial({ color: VIOLET, transparent: true, opacity: 0.8 })
  );
  const vertsGeo = new THREE.IcosahedronGeometry(1.6, 1);
  const verts = new THREE.Points(
    vertsGeo,
    new THREE.PointsMaterial({ color: TEAL, size: 0.07, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 24, 24),
    new THREE.MeshBasicMaterial({ color: VIOLET, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  core.add(outer, inner, verts, glow);

  // ── orbit rings
  const ringMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, wireframe: true });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.006, 6, 160), ringMat(TEAL, 0.35));
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.006, 6, 160), ringMat(VIOLET, 0.25));
  ring1.rotation.x = 1.2;
  ring2.rotation.set(0.4, 0.9, 0);
  core.add(ring1, ring2);

  // satellites riding the rings
  const satGeo = new THREE.SphereGeometry(0.06, 12, 12);
  const sat1 = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: TEAL }));
  const sat2 = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: VIOLET }));
  ring1.add(sat1);
  ring2.add(sat2);

  // ── particle field
  const COUNT = window.innerWidth < 700 ? 900 : 1800;
  const pos = new Float32Array(COUNT * 3);
  const col = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    const r = 4 + Math.random() * 16;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th) * 0.6;
    pos[i * 3 + 2] = r * Math.cos(ph) - 4;
    const c = TEAL.clone().lerp(VIOLET, Math.random());
    col.set([c.r, c.g, c.b], i * 3);
  }
  const fieldGeo = new THREE.BufferGeometry();
  fieldGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  fieldGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const field = new THREE.Points(
    fieldGeo,
    new THREE.PointsMaterial({ size: 0.045, vertexColors: true, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  scene.add(field);

  // ── state
  const mouse = { x: 0, y: 0 };
  let pulse = 0;      // spikes on each agent step
  let energy = 1;     // 1 while building, eases to 0 when online
  let scrollY = window.scrollY;

  window.addEventListener("pointermove", (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
  });
  window.addEventListener("scroll", () => { scrollY = window.scrollY; }, { passive: true });
  window.addEventListener("agent:step", () => { pulse = 1; });
  window.addEventListener("agent:done", () => { pulse = 1.4; });

  function layout() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  layout();
  window.addEventListener("resize", layout);

  const clock = new THREE.Clock();
  let rot = 0;

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const building = body.classList.contains("building");
    energy += ((building ? 1 : 0) - energy) * 0.03;
    pulse *= 0.93;

    // core: spins faster while "thinking", breathes, swells on each step
    rot += dt * (0.18 + energy * 1.1);
    core.rotation.y = rot;
    core.rotation.x = Math.sin(t * 0.3) * 0.25 + scrollY * 0.0008;
    inner.rotation.y = -rot * 1.8;
    inner.rotation.z = rot * 0.7;
    const s = 1 + Math.sin(t * 1.6) * 0.025 + pulse * 0.18;
    core.scale.setScalar(s);
    glow.material.opacity = 0.18 + energy * 0.15 + pulse * 0.35;
    outer.material.opacity = 0.4 + pulse * 0.4;
    ring1.rotation.z = t * (0.25 + energy * 0.8);
    ring2.rotation.z = -t * (0.18 + energy * 0.6);
    sat1.position.set(Math.cos(t * 1.1) * 2.6, Math.sin(t * 1.1) * 2.6, 0);
    sat2.position.set(Math.cos(-t * 0.8) * 3.2, Math.sin(-t * 0.8) * 3.2, 0);

    // placement: right side on wide screens, centred on narrow; drifts up with scroll
    const wide = window.innerWidth > 980;
    const targetX = wide ? (building ? 2.4 : 1.4) : 0;
    const targetY = (wide ? 0.4 : 1.2) + Math.min(scrollY * 0.0012, 3);
    core.position.x += (targetX - core.position.x) * 0.04;
    core.position.y += (targetY - core.position.y) * 0.04;

    field.rotation.y = t * 0.02 + scrollY * 0.0004;
    field.rotation.x = scrollY * 0.0002;

    // camera parallax toward the cursor
    camera.position.x += (mouse.x * 0.8 - camera.position.x) * 0.04;
    camera.position.y += (-mouse.y * 0.5 - camera.position.y) * 0.04;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
    if (!reduced) requestAnimationFrame(frame);
  }
  frame();
  if (reduced) window.addEventListener("resize", () => frame());
}
