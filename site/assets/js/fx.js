/* Infusions Lab — WebGL layer: three.js (3D brand mark + glass) and webgl-fluid
   Loaded as an ES module via the import map in index.html. Every effect has a
   static fallback that stays in place if WebGL or the CDN is unavailable. */
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isDark = () => root.dataset.theme === 'dark';
const fine = matchMedia('(pointer: fine)').matches;

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}
if (!webglOK()) throw new Error('WebGL unavailable — static fallbacks remain');

/* Visibility helper: run work only while an element is on screen */
function watch(el, cb) {
  const io = new IntersectionObserver(es => cb(es[0].isIntersecting), { rootMargin: '120px' });
  io.observe(el);
  return io;
}

/* Brand mark polygons (logo units) */
const MARK = [
  [[31.56,28.29],[49.49,28.29],[49.82,28.47],[49.85,28.84],[35.27,62.07],[34.43,62.62],[16.5,62.62],[16.17,62.44],[16.14,62.07],[30.72,28.84]],
  [[15.42,9.12],[33.35,9.12],[33.68,9.3],[33.71,9.67],[19.13,42.9],[18.29,43.45],[0.36,43.45],[0.03,43.27],[0,42.9],[14.58,9.67]],
  [[43.94,0],[61.32,0],[61.65,0.18],[61.68,0.55],[51.82,23.04],[50.98,23.59],[33.6,23.59],[33.27,23.41],[33.24,23.04],[43.1,0.55]]
];

/* =====================================================================
   1) three.js — 3D brand mark rendered as live ASCII (dark hero)
   ===================================================================== */
async function heroMark() {
  const host = document.getElementById('hero3d');
  if (!host) return;
  const THREE = await import('three');
  const { AsciiEffect } = await import('three/addons/effects/AsciiEffect.js');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 1, 1000);
  camera.position.set(0, 0, 230);
  const renderer = new THREE.WebGLRenderer({ antialias: false });
  renderer.setPixelRatio(1);

  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.1 });
  MARK.forEach(poly => {
    const shape = new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x - 30.8, 31.3 - y)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 14, bevelEnabled: true, bevelThickness: 2, bevelSize: 1.4, bevelSegments: 3 });
    geo.translate(0, 0, -7);
    group.add(new THREE.Mesh(geo, mat));
  });
  group.scale.setScalar(1.25);
  scene.add(group);
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(120, 140, 160); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 0.8); rim.position.set(-160, -60, 80); scene.add(rim);

  const effect = new AsciiEffect(renderer, ' .:-+*=%@#', { invert: true, resolution: 0.17 });
  effect.domElement.style.color = 'var(--coral)';
  effect.domElement.style.backgroundColor = 'transparent';
  effect.domElement.classList.add('ascii3d');
  host.appendChild(effect.domElement);

  const size = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    effect.setSize(w, h);
  };
  size();
  addEventListener('resize', size);

  let tx = 0, ty = 0;
  if (fine) addEventListener('pointermove', e => { tx = (e.clientX / innerWidth - 0.5); ty = (e.clientY / innerHeight - 0.5); }, { passive: true });

  let onScreen = true, running = false, t0 = performance.now();
  const box = host.parentElement;
  const tick = now => {
    running = onScreen && isDark();
    if (!running) return;
    const t = (now - t0) / 1000;
    group.rotation.y += ((reduced ? 0 : Math.sin(t * 0.35) * 0.6) + tx * 0.9 - group.rotation.y) * 0.05;
    group.rotation.x += ((reduced ? 0 : Math.cos(t * 0.27) * 0.18) + ty * 0.5 - group.rotation.x) * 0.05;
    group.position.y = reduced ? 0 : Math.sin(t * 0.8) * 3;
    effect.render(scene, camera);
    requestAnimationFrame(tick);
  };
  const kick = () => { if (!running && onScreen && isDark()) { size(); requestAnimationFrame(tick); } };
  watch(box, v => { onScreen = v; kick(); });
  document.addEventListener('themechange', () => setTimeout(kick, 60));
  box.classList.add('has-3d');
  kick();
}

/* =====================================================================
   2) three.js — red glass forms in the Industries cards (light theme)
   ===================================================================== */
async function glassScenes() {
  const hosts = [...document.querySelectorAll('.glass3d')];
  if (!hosts.length) return;
  const THREE = await import('three');
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');

  hosts.forEach(host => {
    const wide = host.dataset.glass === 'wide';
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 0, 9);

    const glass = new THREE.MeshPhysicalMaterial({
      color: 0xe3142a, roughness: 0.04, metalness: 0, transmission: 0.92, thickness: 0.9, ior: 1.5,
      clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1, envMapIntensity: 1.6,
      attenuationColor: new THREE.Color(0x6b0010), attenuationDistance: 0.35, side: THREE.DoubleSide
    });
    const core = new THREE.MeshPhysicalMaterial({ color: 0xff3b3b, roughness: 0.2, transmission: 0.6, thickness: 2, emissive: 0x8a0010, emissiveIntensity: 0.35 });
    const group = new THREE.Group();
    // three overlapping glass "lenses" — rim + soft glowing core, echoing the Figma render
    [[-1.05, -0.3, 0.0], [0, 0.0, 0.45], [1.05, 0.3, 0.9]].forEach(([x, y, z], i) => {
      const lens = new THREE.Group();
      const rimGeo = new THREE.TorusGeometry(1.35, 0.17, 64, 160);
      lens.add(new THREE.Mesh(rimGeo, glass));
      const disc = new THREE.Mesh(new THREE.SphereGeometry(1.32, 64, 48), core);
      disc.scale.set(1, 1, 0.16);
      lens.add(disc);
      lens.scale.set(0.62, 1.25, 1);
      lens.position.set(x, y, z);
      lens.rotation.set(0.2, 1.05 - i * 0.08, 0.38);
      group.add(lens);
    });
    group.rotation.z = -0.12;
    if (wide) { group.scale.setScalar(1.0); group.position.set(0.55, -0.35, 0); } else { group.scale.setScalar(1.35); group.position.set(0.35, -0.9, 0); }
    scene.add(group);
    const l1 = new THREE.DirectionalLight(0xffffff, 2.5); l1.position.set(3, 4, 5); scene.add(l1);
    const l2 = new THREE.PointLight(0xff5a5a, 18, 20); l2.position.set(-3, -1, 3); scene.add(l2);

    const size = () => {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    size(); addEventListener('resize', size);

    let mx = 0, my = 0;
    const card = host.closest('.ind-card');
    if (fine && card) {
      card.addEventListener('pointermove', e => { const r = card.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - 0.5; my = (e.clientY - r.top) / r.height - 0.5; });
      card.addEventListener('pointerleave', () => { mx = 0; my = 0; });
    }
    let onScreen = false, running = false; const t0 = performance.now();
    const tick = now => {
      running = onScreen && !isDark();
      if (!running) return;
      const t = (now - t0) / 1000;
      group.children.forEach((m, i) => { m.rotation.y = 1.05 - i * 0.08 + (reduced ? 0 : Math.sin(t * 0.6 + i) * 0.14); });
      group.rotation.y += (mx * 0.8 - group.rotation.y) * 0.06;
      group.rotation.x += (my * 0.5 - group.rotation.x) * 0.06;
      renderer.render(scene, camera);
      requestAnimationFrame(tick);
    };
    const kick = () => { if (!running && onScreen && !isDark()) { size(); requestAnimationFrame(tick); } };
    watch(host, v => { onScreen = v; kick(); });
    document.addEventListener('themechange', () => setTimeout(kick, 60));
    host.classList.add('is-3d');
  });
}

/* =====================================================================
   3) webgl-fluid — brand-red ink that follows the cursor in AI Readiness
   ===================================================================== */
async function fluid() {
  const canvas = document.getElementById('fluid');
  if (!canvas || reduced) return;
  const panel = canvas.parentElement;
  const { default: WebGLFluid } = await import('webgl-fluid');
  // The library toggles pause on "P" and splats on Space at window level; keep that out of form fields.
  addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input, textarea, select')) e.stopPropagation(); }, true);
  WebGLFluid(canvas, {
    TRIGGER: 'hover', IMMEDIATE: false, AUTO: false,
    SIM_RESOLUTION: 128, DYE_RESOLUTION: 1024,
    DENSITY_DISSIPATION: 1.4, VELOCITY_DISSIPATION: 0.35, PRESSURE: 0.8, CURL: 22,
    SPLAT_RADIUS: 0.26, SPLAT_FORCE: 5600,
    SPLAT_COLOR: { r: 0.62, g: 0.05, b: 0.07 },
    SHADING: true, COLORFUL: false,
    BACK_COLOR: { r: 0.08, g: 0.08, b: 0.08 }, TRANSPARENT: true,
    BLOOM: false, SUNRAYS: false
  });
  // Content sits above the canvas, so forward pointer movement to it.
  panel.addEventListener('pointermove', e => {
    if (e.target === canvas) return;
    canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: e.clientX, clientY: e.clientY, bubbles: false }));
  }, { passive: true });
}

/* Boot: defer heavy work until the browser is idle */
const idle = window.requestIdleCallback || (fn => setTimeout(fn, 300));
idle(() => {
  heroMark().catch(e => console.warn('[fx] hero mark:', e.message));
  glassScenes().catch(e => console.warn('[fx] glass:', e.message));
  fluid().catch(e => console.warn('[fx] fluid:', e.message));
});
