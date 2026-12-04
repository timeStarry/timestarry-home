import * as THREE from 'three';
import {
  AURORA_VERTEX_SHADER,
  AURORA_FRAGMENT_SHADER,
  STAR_VERTEX_SHADER,
  STAR_FRAGMENT_SHADER,
} from './shaders.js';

const DEFAULT_FOCUS_RGB = [0.38, 0.74, 0.68];

export function createAuroraScene(canvas, options = {}) {
  const introDuration = options.introDuration ?? 1.5;
  const ribPitchPx = options.ribPitchPx ?? 23;
  const starCountDesktop = options.starCountDesktop ?? 240;
  const starCountMobile = options.starCountMobile ?? 160;

  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = reducedMotionQuery.matches;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.autoClear = false;

  // --- Layer 1: Fullscreen Prismatic Fluted Aurora & Curved Horizon ---
  const skyScene = new THREE.Scene();
  const orthoCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const skyUniforms = {
    uResolution:    { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    uTime:          { value: 0 },
    uMouse:         { value: new THREE.Vector2(0, 0) },
    uRibs:          { value: 56 },
    uPortrait:      { value: 0 },
    uIntro:         { value: reducedMotion ? 1 : 0 },
    uFocusX:        { value: 0.5 },
    uFocusStrength: { value: 0 },
    uFocusColor:    { value: new THREE.Color(...DEFAULT_FOCUS_RGB) },
  };

  const skyGeo = new THREE.PlaneGeometry(2, 2);
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: AURORA_VERTEX_SHADER,
    fragmentShader: AURORA_FRAGMENT_SHADER,
    uniforms: skyUniforms,
    depthTest: false,
    depthWrite: false,
  });
  skyScene.add(new THREE.Mesh(skyGeo, skyMat));

  // --- Layer 2: True 3D Depth-Parallax Astronomical Starfield ---
  const starScene = new THREE.Scene();
  const starCamera = new THREE.PerspectiveCamera(
    48,
    window.innerWidth / Math.max(window.innerHeight, 1),
    0.1,
    40
  );
  starCamera.position.set(0, 0, 5.2);

  const starCount = isCoarsePointer ? starCountMobile : starCountDesktop;
  const positions = new Float32Array(starCount * 3);
  const sizes = new Float32Array(starCount);
  const phases = new Float32Array(starCount);
  const colors = new Float32Array(starCount * 3);

  const starTints = [
    [0.86, 0.91, 1.0],
    [0.95, 0.96, 0.99],
    [0.99, 0.95, 0.89],
  ];

  for (let i = 0; i < starCount; i++) {
    const z = -2.0 - Math.random() * 9.0;
    const spread = 1.0 + -z * 0.42;
    const x = (Math.random() - 0.5) * 10.5 * spread;
    const y = (-0.25 + Math.pow(Math.random(), 0.72) * 3.8) * spread;

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    sizes[i] = 1.1 + Math.pow(Math.random(), 3.4) * 3.4;
    phases[i] = Math.random() * 10.0;

    const tint = starTints[Math.floor(Math.random() * starTints.length)];
    colors[i * 3] = tint[0];
    colors[i * 3 + 1] = tint[1];
    colors[i * 3 + 2] = tint[2];
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

  const starUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: 1 },
    uIntro: { value: reducedMotion ? 1 : 0 },
  };

  const starMat = new THREE.ShaderMaterial({
    vertexShader: STAR_VERTEX_SHADER,
    fragmentShader: STAR_FRAGMENT_SHADER,
    uniforms: starUniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const starPoints = new THREE.Points(starGeo, starMat);
  starScene.add(starPoints);

  // --- Smooth Physics & Focus State ---
  const targetMouse = { x: 0, y: 0 };
  const smoothMouse = { x: 0, y: 0 };

  let targetFocusX = 0.5;
  let smoothFocusX = 0.5;
  let targetFocusStrength = 0;
  let smoothFocusStrength = 0;
  const targetColor = new THREE.Color(...DEFAULT_FOCUS_RGB);
  const smoothColor = new THREE.Color(...DEFAULT_FOCUS_RGB);

  function resize() {
    const width = window.innerWidth;
    const height = Math.max(window.innerHeight, 1);
    const maxDpr = isCoarsePointer ? 1.5 : 2.0;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);

    skyUniforms.uResolution.value.set(width * dpr, height * dpr);
    skyUniforms.uRibs.value = Math.max(22, Math.min(72, Math.round(width / ribPitchPx)));
    skyUniforms.uPortrait.value = height > width ? Math.min(1, (height / width - 1) * 1.4) : 0;

    starCamera.aspect = width / height;
    starCamera.updateProjectionMatrix();
    starUniforms.uPixelRatio.value = dpr;
  }

  resize();

  const onReducedMotionChange = (e) => {
    reducedMotion = e.matches;
  };
  reducedMotionQuery.addEventListener?.('change', onReducedMotionChange);
  window.addEventListener('resize', resize);

  let rafId = 0;
  let elapsed = 0;
  let introClock = reducedMotion ? introDuration : 0;
  let lastNow = performance.now();
  let isDisposed = false;

  function tick(now) {
    if (isDisposed) return;
    rafId = requestAnimationFrame(tick);

    const dt = Math.min((now - lastNow) * 0.001, 0.05);
    lastNow = now;

    if (document.hidden) return;

    elapsed += dt * (reducedMotion ? 0.18 : 1.0);
    if (introClock < introDuration) {
      introClock = Math.min(introDuration, introClock + dt);
    }
    const rawIntro = reducedMotion || introDuration <= 0 ? 1.0 : introClock / introDuration;
    const easedIntro = 1.0 - Math.pow(1.0 - rawIntro, 3.2);

    const damp = 1 - Math.exp(-dt * 3.8);
    smoothMouse.x += (targetMouse.x - smoothMouse.x) * damp;
    smoothMouse.y += (targetMouse.y - smoothMouse.y) * damp;

    const focusDamp = 1 - Math.exp(-dt * 5.2);
    smoothFocusX += (targetFocusX - smoothFocusX) * focusDamp;
    smoothFocusStrength += (targetFocusStrength - smoothFocusStrength) * focusDamp;
    smoothColor.lerp(targetColor, focusDamp);

    skyUniforms.uTime.value = elapsed;
    skyUniforms.uIntro.value = easedIntro;
    skyUniforms.uMouse.value.set(
      reducedMotion ? 0 : smoothMouse.x,
      reducedMotion ? 0 : smoothMouse.y
    );
    skyUniforms.uFocusX.value = smoothFocusX;
    skyUniforms.uFocusStrength.value = smoothFocusStrength;
    skyUniforms.uFocusColor.value.copy(smoothColor);

    starUniforms.uTime.value = elapsed;
    starUniforms.uIntro.value = easedIntro;
    starPoints.rotation.z = elapsed * 0.0032;
    starCamera.position.x = reducedMotion ? 0 : smoothMouse.x * 0.18;
    starCamera.position.y = reducedMotion ? 0 : smoothMouse.y * 0.11;
    starCamera.position.z = 5.2 + (1.0 - easedIntro) * 1.15;
    starCamera.lookAt(0, 0.35, -4);

    renderer.clear();
    renderer.render(skyScene, orthoCamera);
    renderer.clearDepth();
    renderer.render(starScene, starCamera);
  }

  rafId = requestAnimationFrame(tick);

  return {
    setPointer(nx, ny) {
      targetMouse.x = Math.max(-1, Math.min(1, nx));
      targetMouse.y = Math.max(-1, Math.min(1, ny));
    },
    resetPointer() {
      targetMouse.x = 0;
      targetMouse.y = 0;
    },
    setFocus(xNorm, rgb = DEFAULT_FOCUS_RGB) {
      targetFocusX = Math.max(0.08, Math.min(0.92, xNorm));
      targetFocusStrength = 1.0;
      if (Array.isArray(rgb) && rgb.length === 3) {
        targetColor.setRGB(rgb[0], rgb[1], rgb[2]);
      }
    },
    clearFocus() {
      targetFocusStrength = 0;
    },
    dispose() {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      reducedMotionQuery.removeEventListener?.('change', onReducedMotionChange);
      skyGeo.dispose();
      skyMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      renderer.dispose();
    },
  };
}
