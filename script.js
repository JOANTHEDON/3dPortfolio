// ==========================================================================
// Saad Nadaf — Portfolio Interactions & Facet Glass Three.js Hero
// ==========================================================================
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

document.addEventListener('DOMContentLoaded', () => {
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  initNavigation();
  initScrollEffects();
  initRevealObserver();
  initProjectFilters();
  initHeroThreeScene();
});

function initNavigation() {
  const toggle = document.getElementById('navToggle');
  const nav = document.getElementById('primaryNav');
  if (!toggle || !nav) return;

  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

function initScrollEffects() {
  const header = document.getElementById('siteHeader');
  const progress = document.getElementById('scrollProgress');

  const onScroll = () => {
    const scrollY = window.scrollY;
    if (header) {
      header.classList.toggle('scrolled', scrollY > 32);
    }
    if (progress) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? (scrollY / docHeight) * 100 : 0;
      progress.style.width = `${Math.min(100, Math.max(0, pct))}%`;
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function initRevealObserver() {
  const reveals = document.querySelectorAll('.reveal');
  if (!reveals.length) return;

  if (!('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  reveals.forEach((el) => observer.observe(el));
}

function initProjectFilters() {
  const buttons = document.querySelectorAll('.filter-btn');
  const cards = document.querySelectorAll('.project-card');
  if (!buttons.length || !cards.length) return;

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;

      buttons.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');

      cards.forEach((card) => {
        const match = filter === 'all' || card.dataset.category === filter;
        card.classList.toggle('hidden', !match);
      });
    });
  });
}

function initHeroThreeScene() {
  const hero = document.getElementById('hero');
  const canvas = document.getElementById('hero-canvas');
  const domLayer = document.getElementById('heroDomLayer');
  const shatterView = document.getElementById('heroShatterView');
  const shatterBtn = document.getElementById('shatterBtn');
  const reassembleBtn = document.getElementById('reassembleBtn');

  if (!hero || !canvas) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) {
    hero.classList.add('is-fallback');
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch {
    hero.classList.add('is-fallback');
    return;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(hero.clientWidth, hero.clientHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050507);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.42;

  const keyLight = new THREE.DirectionalLight(0xdce8ff, 1.35);
  keyLight.position.set(-400, 500, 600);
  scene.add(keyLight);

  const camera = new THREE.PerspectiveCamera(30, hero.clientWidth / Math.max(1, hero.clientHeight), 10, 6000);
  const blockGroup = new THREE.Group();
  scene.add(blockGroup);

  const pointer = new THREE.Vector2(0, 0);
  const pointerWorld = new THREE.Vector3(0, 0, 0);
  const shaderUniforms = {
    uCursor: { value: new THREE.Vector2(0, 0) },
    uGlow: { value: 0 },
    uScale: { value: 1 },
  };

  function makeRoundedShape(pts, radius) {
    const shape = new THREE.Shape();
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      const v1 = new THREE.Vector2(p0[0] - p1[0], p0[1] - p1[1]);
      const v2 = new THREE.Vector2(p2[0] - p1[0], p2[1] - p1[1]);
      const r = Math.min(radius, v1.length() * 0.4, v2.length() * 0.4);
      v1.normalize().multiplyScalar(r);
      v2.normalize().multiplyScalar(r);
      const start = [p1[0] + v1.x, p1[1] + v1.y];
      const end = [p1[0] + v2.x, p1[1] + v2.y];
      if (i === 0) shape.moveTo(start[0], start[1]);
      else shape.lineTo(start[0], start[1]);
      shape.quadraticCurveTo(p1[0], p1[1], end[0], end[1]);
    }
    shape.closePath();
    return shape;
  }

  function createGlassMaterial() {
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0x17171b,
      roughness: 0.36,
      metalness: 0.05,
      clearcoat: 0.7,
      clearcoatRoughness: 0.12,
      specularIntensity: 0.7,
      iridescence: 0.55,
      iridescenceIOR: 1.3,
      iridescenceThicknessRange: [250, 650],
      envMapIntensity: 1.0,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uCursor = shaderUniforms.uCursor;
      shader.uniforms.uGlow = shaderUniforms.uGlow;
      shader.uniforms.uScale = shaderUniforms.uScale;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec2 uCursor;\nuniform float uGlow;\nuniform float uScale;\nvarying vec3 vWorldPos;')
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\nfloat dCur = length(vWorldPos.xy - uCursor);\nfloat glowAmt = uGlow * 0.16 * exp(-1.6 * pow(dCur / max(1.0, 300.0 * uScale), 2.0));\ntotalEmissiveRadiance += vec3(0.42, 0.37, 0.62) * glowAmt;'
        );
    };
    return mat;
  }

  const shardPolys = [
    [[0, 0], [0.22, 0], [0.385, 0.72], [0.34, 1], [0, 1]],
    [[0.22, 0], [0.515, 0], [0.48, 0.62], [0.385, 0.72]],
    [[0.515, 0], [0.84, 0], [0.716, 0.49], [0.48, 0.62]],
    [[0.385, 0.72], [0.48, 0.62], [0.716, 0.49], [0.865, 1], [0.34, 1]],
    [[0.84, 0], [1, 0], [1, 1], [0.865, 1], [0.716, 0.49]],
  ];

  const shards = [];
  let panelW = 1000;
  let panelH = 600;
  let scaleS = 1;

  function buildShards() {
    while (blockGroup.children.length) {
      const m = blockGroup.children.pop();
      m.geometry.dispose();
      m.material.dispose();
    }
    shards.length = 0;

    const w = hero.clientWidth;
    const h = hero.clientHeight;
    const marginX = w < 768 ? 16 : w * 0.055;
    const marginY = w < 768 ? 16 : h * 0.085;
    panelW = Math.max(240, w - marginX * 2);
    panelH = Math.max(280, h - marginY * 2 - 78);
    scaleS = panelW / 1730;
    shaderUniforms.uScale.value = scaleS;

    const depth = Math.max(4, 13 * scaleS);
    const bevel = Math.max(0.8, 2.6 * scaleS);
    const radius = Math.max(6, 20 * scaleS);
    const gap = Math.max(4, 7 * scaleS);

    shardPolys.forEach((poly, idx) => {
      const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
      const cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;

      const pts = poly.map(([nx, ny]) => {
        const px = (nx - 0.5) * panelW;
        const py = (0.5 - ny) * panelH - 36;
        const dx = (cx - nx) * gap * 2;
        const dy = (ny - cy) * gap * 2;
        return [px + dx, py + dy];
      });

      const shape = makeRoundedShape(pts, radius);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 3,
      });
      geo.translate(0, 0, -depth * 0.5);

      const mat = createGlassMaterial();
      const mesh = new THREE.Mesh(geo, mat);
      blockGroup.add(mesh);

      shards.push({
        mesh,
        idx,
        lift: 0,
        liftVel: 0,
        rx: 0,
        ry: 0,
        shatterVel: new THREE.Vector3((cx - 0.5) * 420, (0.5 - cy) * 320 + 120, 460 + idx * 70),
        shatterRot: new THREE.Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 2.4),
      });
    });

    const fovRad = THREE.MathUtils.degToRad(30);
    camera.aspect = w / Math.max(1, h);
    camera.position.z = h / (2 * Math.tan(fovRad / 2));
    camera.updateProjectionMatrix();
  }

  buildShards();

  let pointerActive = false;
  let shattered = false;
  let shatterTime = 0;

  hero.addEventListener('pointermove', (e) => {
    const rect = hero.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    pointerWorld.set(pointer.x * (rect.width * 0.5), pointer.y * (rect.height * 0.5), 0);
    shaderUniforms.uCursor.value.set(pointerWorld.x, pointerWorld.y);
    pointerActive = true;
  });

  hero.addEventListener('pointerleave', () => {
    pointerActive = false;
  });

  if (shatterBtn && reassembleBtn) {
    shatterBtn.addEventListener('click', () => {
      shattered = true;
      shatterTime = 0;
      domLayer?.classList.add('is-shattered');
      shatterView?.classList.add('is-visible');
      shatterView?.setAttribute('aria-hidden', 'false');
    });

    reassembleBtn.addEventListener('click', () => {
      shattered = false;
      domLayer?.classList.remove('is-shattered');
      shatterView?.classList.remove('is-visible');
      shatterView?.setAttribute('aria-hidden', 'true');
      shards.forEach((s) => {
        s.mesh.position.set(0, 0, 0);
        s.mesh.rotation.set(0, 0, 0);
      });
    });
  }

  const raycaster = new THREE.Raycaster();
  let hoveredIdx = -1;
  let lastTime = performance.now();
  let animId = 0;

  function animate(now) {
    animId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    shaderUniforms.uGlow.value += ((pointerActive && !shattered ? 1 : 0) - shaderUniforms.uGlow.value) * 0.1;

    const targetRotY = pointerActive && !shattered ? pointer.x * 0.11 : 0;
    const targetRotX = pointerActive && !shattered ? -pointer.y * 0.085 : 0;
    blockGroup.rotation.y += (targetRotY - blockGroup.rotation.y) * 0.1;
    blockGroup.rotation.x += (targetRotX - blockGroup.rotation.x) * 0.1;

    if (shattered) {
      shatterTime += dt;
      shards.forEach((s, i) => {
        const t = Math.max(0, shatterTime - i * 0.03);
        if (t > 0 && t < 1.2) {
          s.mesh.position.x = s.shatterVel.x * t;
          s.mesh.position.y = s.shatterVel.y * t - 380 * t * t;
          s.mesh.position.z = s.shatterVel.z * t;
          s.mesh.rotation.x = s.shatterRot.x * t;
          s.mesh.rotation.y = s.shatterRot.y * t;
          s.mesh.rotation.z = s.shatterRot.z * t;
        }
      });
    } else {
      if (pointerActive) {
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(blockGroup.children, false);
        hoveredIdx = hits.length ? shards.findIndex((s) => s.mesh === hits[0].object) : -1;
      } else {
        hoveredIdx = -1;
      }

      shards.forEach((s) => {
        const isHovered = s.idx === hoveredIdx;
        const targetLift = isHovered ? 46 * scaleS : 0;
        const force = (targetLift - s.lift) * 170 - s.liftVel * 19;
        s.liftVel += force * dt;
        s.lift += s.liftVel * dt;
        s.mesh.position.z = s.lift;

        const targetRx = isHovered ? -pointer.y * 0.18 : 0;
        const targetRy = isHovered ? pointer.x * 0.18 : 0;
        s.rx += (targetRx - s.rx) * 0.15;
        s.ry += (targetRy - s.ry) * 0.15;
        s.mesh.rotation.x = s.rx;
        s.mesh.rotation.y = s.ry;

        s.mesh.material.iridescence = isHovered ? 1.0 : 0.55;
        s.mesh.material.envMapIntensity = isHovered ? 1.9 : 1.0;
      });
    }

    renderer.render(scene, camera);
  }

  animId = requestAnimationFrame(animate);

  const onResize = () => {
    renderer.setSize(hero.clientWidth, hero.clientHeight, false);
    buildShards();
  };
  window.addEventListener('resize', onResize);

  window.addEventListener('beforeunload', () => {
    cancelAnimationFrame(animId);
    window.removeEventListener('resize', onResize);
    shards.forEach((s) => {
      s.mesh.geometry.dispose();
      s.mesh.material.dispose();
    });
    envTex.dispose();
    pmrem.dispose();
    renderer.dispose();
  });
}
