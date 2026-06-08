import * as THREE from 'three';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const prefersReducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const cssColor = (name, fallback) => {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return value || fallback;
};

const color = (name, fallback) => new THREE.Color(cssColor(name, fallback));

function createLine(points, material) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  return new THREE.Line(geometry, material);
}

function mountScene(container) {
  const stage = container.closest('[data-pxdb-model]');
  if (!stage) return;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0.35, 8.6);

  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.append(renderer.domElement);

  const root = new THREE.Group();
  const model = new THREE.Group();
  const orbit = new THREE.Group();
  scene.add(root);
  root.add(model, orbit);

  const ambient = new THREE.AmbientLight(0xffffff, 1.18);
  const key = new THREE.PointLight(0xffffff, 64, 15);
  const rim = new THREE.PointLight(0xffffff, 46, 15);
  const glow = new THREE.PointLight(0xffffff, 22, 12);
  key.position.set(2.8, 3.1, 4.5);
  rim.position.set(-3.4, -1.6, 4.2);
  glow.position.set(0.6, -2.7, 3.6);
  scene.add(ambient, key, rim, glow);

  const materials = {};

  function refreshTheme() {
    const accent = color('--accent', '#d946ef');
    const accent2 = color('--accent-2', '#fb7185');
    const accent3 = color('--accent-3', '#facc15');
    const text = color('--text', '#fff7fb');

    key.color.copy(accent);
    rim.color.copy(accent2);
    glow.color.copy(accent3);

    materials.core.color.copy(accent).lerp(text, 0.26);
    materials.core.emissive.copy(accent).multiplyScalar(0.45);
    materials.shell.color.copy(accent2).lerp(text, 0.16);
    materials.shell.emissive.copy(accent2).multiplyScalar(0.25);
    materials.plate.color.copy(accent2).lerp(text, 0.22);
    materials.plate.emissive.copy(accent2).multiplyScalar(0.18);
    materials.node.color.copy(accent3).lerp(text, 0.16);
    materials.node.emissive.copy(accent3).multiplyScalar(0.34);
    materials.line.color.copy(accent);
    materials.ring.color.copy(accent2);
  }

  materials.core = new THREE.MeshPhysicalMaterial({
    color: 0xd946ef,
    emissive: 0xd946ef,
    emissiveIntensity: 0.24,
    metalness: 0.18,
    roughness: 0.16,
    transmission: 0.16,
    transparent: true,
    opacity: 0.76,
    clearcoat: 1,
    clearcoatRoughness: 0.18,
  });
  materials.shell = new THREE.MeshPhysicalMaterial({
    color: 0xfb7185,
    emissive: 0xfb7185,
    emissiveIntensity: 0.14,
    metalness: 0.08,
    roughness: 0.22,
    transparent: true,
    opacity: 0.28,
    wireframe: true,
  });
  materials.plate = new THREE.MeshPhysicalMaterial({
    color: 0xfb7185,
    emissive: 0xfb7185,
    emissiveIntensity: 0.08,
    metalness: 0.18,
    roughness: 0.24,
    transparent: true,
    opacity: 0.68,
    clearcoat: 1,
  });
  materials.node = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xfacc15,
    emissiveIntensity: 0.25,
    metalness: 0.08,
    roughness: 0.28,
  });
  materials.line = new THREE.LineBasicMaterial({
    color: 0xd946ef,
    transparent: true,
    opacity: 0.34,
  });
  materials.ring = new THREE.LineBasicMaterial({
    color: 0xfb7185,
    transparent: true,
    opacity: 0.44,
  });

  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.08, 2),
    materials.core,
  );
  const shell = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.58, 0),
    materials.shell,
  );
  model.add(core, shell);

  const plateGeometry = new THREE.BoxGeometry(2.9, 0.16, 1.55);
  const plates = [-0.92, -1.25, -1.58].map((y, index) => {
    const plate = new THREE.Mesh(plateGeometry, materials.plate);
    plate.position.set(0, y, index * -0.08);
    plate.rotation.set(-0.34, 0, -0.1);
    plate.scale.set(1 - index * 0.1, 1, 1 - index * 0.1);
    model.add(plate);
    return plate;
  });

  const ringGeometry = new THREE.TorusGeometry(2.15, 0.012, 8, 180);
  const rings = [
    [0.72, 0.18, 0.1],
    [1.15, -0.38, 0.62],
    [0.42, 0.92, -0.42],
  ].map(([x, y, z], index) => {
    const ring = new THREE.Mesh(
      ringGeometry,
      new THREE.MeshBasicMaterial({
        color: index === 1 ? 0xfb7185 : 0xd946ef,
        transparent: true,
        opacity: index === 2 ? 0.26 : 0.36,
      }),
    );
    ring.rotation.set(x, y, z);
    orbit.add(ring);
    return ring;
  });

  const nodeGeometry = new THREE.SphereGeometry(0.105, 18, 18);
  const orbitNodes = Array.from({ length: 9 }, (_, index) => {
    const node = new THREE.Mesh(nodeGeometry, materials.node);
    orbit.add(node);
    return {
      node,
      radius: 1.72 + (index % 3) * 0.32,
      speed: 0.28 + index * 0.025,
      phase: index * 0.74,
      height: (index % 2 ? 0.34 : -0.22) + (index % 3) * 0.08,
    };
  });

  const lineTargets = [
    new THREE.Vector3(-1.95, 0.9, -0.35),
    new THREE.Vector3(1.9, 0.76, -0.25),
    new THREE.Vector3(-1.72, -1.26, 0.1),
    new THREE.Vector3(1.74, -1.14, 0.16),
  ];
  for (const target of lineTargets) {
    orbit.add(createLine([new THREE.Vector3(0, 0, 0), target], materials.line));
  }

  let rotation = { x: -0.14, y: 0.42 };
  let dragStart = null;
  const reduced = prefersReducedMotion();
  let frame = 0;
  let disposed = false;

  const applyRotation = () => {
    root.rotation.x = rotation.x;
    root.rotation.y = rotation.y;
  };

  stage.addEventListener('pointerdown', (event) => {
    dragStart = {
      x: event.clientX,
      y: event.clientY,
      rotation: { ...rotation },
    };
    stage.classList.add('is-dragging');
    stage.setPointerCapture?.(event.pointerId);
  });

  stage.addEventListener('pointermove', (event) => {
    if (!dragStart) return;
    rotation = {
      x: clamp(
        dragStart.rotation.x - (event.clientY - dragStart.y) * 0.004,
        -0.72,
        0.62,
      ),
      y: dragStart.rotation.y + (event.clientX - dragStart.x) * 0.005,
    };
    applyRotation();
  });

  const stopDragging = (event) => {
    if (!dragStart) return;
    dragStart = null;
    stage.classList.remove('is-dragging');
    if (stage.hasPointerCapture?.(event.pointerId)) {
      stage.releasePointerCapture(event.pointerId);
    }
  };
  stage.addEventListener('pointerup', stopDragging);
  stage.addEventListener('pointercancel', stopDragging);
  stage.addEventListener('dblclick', () => {
    rotation = { x: -0.14, y: 0.42 };
    applyRotation();
  });

  stage.addEventListener('keydown', (event) => {
    const step = event.shiftKey ? 0.18 : 0.1;
    if (event.key === 'Home') {
      event.preventDefault();
      rotation = { x: -0.14, y: 0.42 };
      applyRotation();
      return;
    }
    if (
      !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)
    )
      return;
    event.preventDefault();
    if (event.key === 'ArrowUp')
      rotation.x = clamp(rotation.x - step, -0.72, 0.62);
    if (event.key === 'ArrowDown')
      rotation.x = clamp(rotation.x + step, -0.72, 0.62);
    if (event.key === 'ArrowLeft') rotation.y -= step;
    if (event.key === 'ArrowRight') rotation.y += step;
    applyRotation();
  });

  const resize = () => {
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);

  const themeObserver = new MutationObserver(refreshTheme);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  refreshTheme();
  applyRotation();
  resize();
  stage.classList.add('is-three-ready');

  const tick = () => {
    if (disposed) return;
    const time = frame * 0.016;

    if (!dragStart && !reduced) {
      root.rotation.y = rotation.y + Math.sin(time * 0.55) * 0.08;
      root.rotation.x = rotation.x + Math.sin(time * 0.42) * 0.035;
    }

    core.rotation.y += reduced ? 0 : 0.006;
    core.rotation.x += reduced ? 0 : 0.0035;
    shell.rotation.y -= reduced ? 0 : 0.0035;
    shell.rotation.z += reduced ? 0 : 0.002;

    plates.forEach((plate, index) => {
      plate.position.y = -0.92 - index * 0.33 + Math.sin(time + index) * 0.025;
    });

    rings.forEach((ring, index) => {
      ring.rotation.z += reduced ? 0 : 0.002 + index * 0.001;
    });

    orbitNodes.forEach((entry) => {
      const angle = time * entry.speed + entry.phase;
      entry.node.position.set(
        Math.cos(angle) * entry.radius,
        entry.height + Math.sin(angle * 1.6) * 0.16,
        Math.sin(angle) * entry.radius * 0.42,
      );
    });

    renderer.render(scene, camera);
    frame += 1;
    requestAnimationFrame(tick);
  };
  tick();

  return () => {
    disposed = true;
    observer.disconnect();
    themeObserver.disconnect();
    renderer.dispose();
    container.replaceChildren();
  };
}

const cleanups = [];
for (const container of document.querySelectorAll('[data-three-scene]')) {
  const cleanup = mountScene(container);
  if (cleanup) cleanups.push(cleanup);
}

window.addEventListener('pagehide', () => {
  for (const cleanup of cleanups) cleanup();
});
