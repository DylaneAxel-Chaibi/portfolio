import {
  WebGPURenderer,
  Scene,
  PerspectiveCamera,
  Clock,
  Color,
  FogExp2,
  DirectionalLight,
  AmbientLight,
  HemisphereLight,
  ACESFilmicToneMapping,
  Raycaster,
  Vector2,
} from 'three/webgpu';
import { Water, PRESET_NAMES, PRESETS, QUALITY_NAMES } from '../lib/index.js';
import { ShipController } from './ship.js';
import { GameWorld } from './world.js';
import { GameCamera } from './camera.js';
import { GameAudio } from './audio.js';
import { PORTFOLIO_OWNER, PROJECT_ISLANDS, WORLD_CONFIG } from './config.js';

export async function startGame({ shipUrls = ['./public/ship.glb', '../public/ship.glb', '../../public/ship.glb'] } = {}) {
  const $ = (id) => document.getElementById(id);

  const appEl = $('app');
  const statusEl = $('status');
  const statusTextEl = $('status-text');
  const statusProgressEl = $('status-progress-fill');

  // Overlays & Drawers
  const titleOverlay = $('title-overlay');
  const projectDrawer = $('project-drawer');

  // HUD
  const hudRoot = $('game-hud');
  const toastEl = $('hud-toast');

  const camBtn = $('btn-cam');
  const muteBtn = $('btn-mute');
  const presetBar = $('presets');
  const qualityBar = $('quality');
  const titlePresetBar = $('title-presets');
  const islandDockBar = $('island-dock-bar');

  const setProgress = (pct, msg) => {
    if (statusTextEl && msg) statusTextEl.textContent = msg;
    if (statusProgressEl) statusProgressEl.style.width = `${Math.max(5, Math.min(100, pct))}%`;
  };

  // Populate Owner & Dynamic Island Count Metadata
  const totalIslands = PROJECT_ISLANDS.length;
  const totalIslandsStr = String(totalIslands).padStart(2, '0');
  if (PORTFOLIO_OWNER.pageTitle) document.title = PORTFOLIO_OWNER.pageTitle;
  $('owner-brand').textContent = PORTFOLIO_OWNER.brand;
  $('owner-name').textContent = PORTFOLIO_OWNER.name;
  $('owner-role').textContent = PORTFOLIO_OWNER.role;
  $('owner-headline').textContent = PORTFOLIO_OWNER.headline;

  const startBtn = $('btn-start-sail');
  if (startBtn) startBtn.textContent = `🏴‍☠️ Set Sail (${totalIslands} Islands)`;

  // Adaptive device/GPU defaults
  const isCoarsePointer = window.matchMedia?.('(hover: none) and (pointer: coarse)')?.matches || false;
  const hasLimitedResources =
    (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4) ||
    (navigator.deviceMemory > 0 && navigator.deviceMemory <= 4);
  const isSmallScreen = () => (appEl.clientWidth || window.innerWidth) <= 900;
  const getMobileProfile = () => isCoarsePointer || isSmallScreen() || hasLimitedResources;
  let isMobileProfile = getMobileProfile();
  const getViewportSize = () => ({
    width: Math.max(1, appEl.clientWidth || window.innerWidth),
    height: Math.max(1, appEl.clientHeight || window.innerHeight),
  });
  const initialSize = getViewportSize();

  // Renderer
  const renderer = new WebGPURenderer({ antialias: !isMobileProfile });
  let maxPixelRatio = Math.min(window.devicePixelRatio || 1, isMobileProfile ? 1.0 : 1.25);
  renderer.setPixelRatio(maxPixelRatio);
  renderer.setSize(initialSize.width, initialSize.height);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  appEl.appendChild(renderer.domElement);

  setProgress(18, 'Initialising WebGPU / WebGL2 ocean renderer…');
  try {
    await renderer.init();
  } catch (err) {
    setProgress(100, 'WebGPU/WebGL2 init failed: ' + err.message);
    renderer.dispose();
    renderer.domElement.remove();
    throw err;
  }

  const isWebGPU = !!renderer.backend?.isWebGPUBackend;

  const scene = new Scene();
  const camera = new PerspectiveCamera(54, initialSize.width / initialSize.height, 0.25, 14000);

  const sun = new DirectionalLight(0xfff4e0, 2.5);
  scene.add(sun);
  scene.add(new HemisphereLight(0xcfe8f7, 0x7a6f54, 1.2));
  scene.add(new AmbientLight(0x6b8088, 0.55));

  const urlParams = new URLSearchParams(location.search);
  const urlPreset = urlParams.get('preset');
  const startPreset = urlPreset && PRESETS[urlPreset] ? urlPreset : WORLD_CONFIG.defaultPreset;
  const startQuality = isWebGPU && !isMobileProfile ? 'medium' : 'low';

  setProgress(38, 'Synthesising JONSWAP FFT ocean spectrum…');
  let water;
  let world;
  let ship;
  let gameCam;
  let audio;
  const disposeStartupResources = () => {
    gameCam?.dispose();
    audio?.dispose();
    ship?.dispose();
    world?.dispose();
    water?.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };

  try {
    water = new Water({
      preset: startPreset,
      quality: startQuality,
      extent: WORLD_CONFIG.waterExtent,
    });
    scene.add(water.object);

    world = new GameWorld(scene, water);
    ship = new ShipController(scene);
    gameCam = new GameCamera(camera, renderer.domElement);
    audio = new GameAudio();
  } catch (error) {
    disposeStartupResources();
    throw error;
  }

  setProgress(55, 'Rigging Going Merry & charting the Grand Line…');
  try {
    await ship.load(shipUrls, (evt) => {
      if (evt.total > 0) {
        const pct = Math.min(100, Math.round((evt.loaded / evt.total) * 100));
        setProgress(55 + pct * 0.25, `Rigging Going Merry (${pct}%)…`);
      }
    });
    setProgress(85, 'Raising Grand Line islands & harbors…');
    await world.ready();
  } catch (error) {
    disposeStartupResources();
    throw error;
  }
  setProgress(98, 'Ready to set sail!');

  // Spawn at center bay facing Island 1
  const firstIsland = world.islands[0];
  const spawnX = WORLD_CONFIG.spawn.x;
  const spawnZ = WORLD_CONFIG.spawn.z;
  const spawnHeading = Math.atan2(firstIsland.dockX - spawnX, firstIsland.dockZ - spawnZ);
  ship.reset(spawnX, spawnZ, spawnHeading);

  let state = 'title'; // 'title' | 'playing' | 'inspecting'
  let currentPreset = startPreset;
  let autoQuality = true;
  let slowStreak = 0;
  let qualityCooldown = 0;
  let lastSubmerged = false;

  let targetIsland = world.islands[0];
  let nearbyDockIsland = null;
  let inspectingIsland = null;
  let autoSailingIsland = null;
  let toastTimer = 0;

  const input = { forward: false, backward: false, left: false, right: false, boost: false };

  function showToast(msg, tone = 'info') {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.dataset.tone = tone;
    toastEl.classList.add('show');
    toastTimer = 2.6;
  }

  // Reusable color scratch objects (zero per-frame allocations in updateIslandAtmosphere)
  const _baseFogColor = new Color();
  const _baseSunColor = new Color();
  const _atmoFogColor = new Color();
  const _atmoSunColor = new Color();
  const _targetFogColor = new Color();
  const _targetSunColor = new Color();

  function applyPresetLook() {
    const cfg = water.config;
    const d = water.skyUniforms.sunDirection.value;
    sun.position.copy(d).multiplyScalar(320);
    sun.color.set(cfg.sun.color);
    sun.intensity = 1.65 + cfg.sun.intensity;
    _baseFogColor.set(cfg.sky.horizonColor);
    _baseSunColor.set(cfg.sun.color);
    if (!water.submerged) {
      if (scene.background instanceof Color) scene.background.set(cfg.sky.horizonColor);
      else scene.background = new Color(cfg.sky.horizonColor);
      if (scene.fog instanceof FogExp2) {
        scene.fog.color.set(cfg.sky.horizonColor);
        scene.fog.density = 0.00018;
      } else {
        scene.fog = new FogExp2(cfg.sky.horizonColor, 0.00018);
      }
    }
    world.sharedUniforms.sunDir.value.copy(d).normalize();
    world.sharedUniforms.sunColor.value.set(cfg.sun.color);
    world.sharedUniforms.fogColor.value.set(cfg.sky.horizonColor);
    world.sharedUniforms.fogDensity.value = 0.00018;
  }

  function updateIslandAtmosphere() {
    if (water.submerged || !scene.fog) return;
    const cfg = water.config;
    const px = ship.position.x;
    const pz = ship.position.z;

    let nearest = null;
    let minDist = Infinity;
    for (let i = 0; i < world.islands.length; i++) {
      const isl = world.islands[i];
      const d = Math.hypot(px - isl.position.x, pz - isl.position.z) - isl.radius;
      if (d < minDist) {
        minDist = d;
        nearest = isl;
      }
    }

    const baseIntensity = 1.65 + cfg.sun.intensity;
    let blend = 0;
    if (nearest?.atmosphere && minDist < 180) {
      const raw = Math.max(0, Math.min(1, (180 - minDist) / 130));
      blend = raw * raw * (3 - 2 * raw);
    }

    if (blend > 0.001 && nearest?.atmosphere) {
      const atmo = nearest.atmosphere;
      _atmoFogColor.set(atmo.fogColor);
      _atmoSunColor.set(atmo.sunColor);
      _targetFogColor.copy(_baseFogColor).lerp(_atmoFogColor, blend * 0.72);
      _targetSunColor.copy(_baseSunColor).lerp(_atmoSunColor, blend * 0.75);
      scene.fog.color.copy(_targetFogColor);
      scene.fog.density = 0.00018 + (atmo.fogDensity - 0.00018) * blend;
      if (scene.background instanceof Color) {
        scene.background.copy(_targetFogColor);
      }
      sun.color.copy(_targetSunColor);
      sun.intensity = baseIntensity + (atmo.sunIntensity - baseIntensity) * blend;
    } else {
      scene.fog.color.copy(_baseFogColor);
      scene.fog.density = 0.00018;
      if (scene.background instanceof Color) scene.background.copy(_baseFogColor);
      sun.color.copy(_baseSunColor);
      sun.intensity = baseIntensity;
    }
    world.sharedUniforms.fogColor.value.copy(scene.fog.color);
    world.sharedUniforms.fogDensity.value = scene.fog.density;
    world.sharedUniforms.sunColor.value.copy(sun.color);
  }

  function setSeaPreset(name) {
    if (!PRESETS[name]) return;
    currentPreset = name;
    water.setPreset(name);
    world.rebuildFloor();
    applyPresetLook();
    document.querySelectorAll('[data-preset]').forEach((b) => {
      const active = b.dataset.preset === name;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
  }

  function setQualityLevel(name, manual = true) {
    if (manual) autoQuality = false;
    water.setQuality(name);
    world.rebuildFloor();
    document.querySelectorAll('[data-quality]').forEach((b) => {
      const active = b.dataset.quality === name;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
  }

  function syncIslandBar() {
    if (!islandDockBar) return;
    islandDockBar.innerHTML = '';
    world.islands.forEach((isl) => {
      const btn = document.createElement('button');
      btn.className = 'island-pill';
      if (targetIsland?.id === isl.id) btn.classList.add('target');
      btn.innerHTML = `<span class="dot" style="background:${isl.accentCss}"></span><span class="num">${isl.number}</span> ${isl.shortName}`;
      btn.title = `Sail & Inspect ${isl.shortName}: ${isl.title}`;
      btn.setAttribute('aria-label', `Inspect Island ${isl.number}: ${isl.shortName}`);
      btn.addEventListener('click', () => sailAndInspectIsland(isl.id));
      islandDockBar.appendChild(btn);
    });
  }

  function buildOptionBars() {
    [presetBar, titlePresetBar].forEach((bar) => {
      if (!bar) return;
      bar.innerHTML = '';
      for (const name of PRESET_NAMES) {
        const btn = document.createElement('button');
        btn.textContent = PRESETS[name].name;
        btn.dataset.preset = name;
        const active = name === currentPreset;
        if (active) btn.classList.add('active');
        btn.setAttribute('aria-pressed', String(active));
        btn.addEventListener('click', () => setSeaPreset(name));
        bar.appendChild(btn);
      }
    });

    [qualityBar].forEach((bar) => {
      if (!bar) return;
      bar.innerHTML = bar === qualityBar ? '<span class="lbl">Quality</span>' : '';
      const availableQualities = isMobileProfile ? QUALITY_NAMES.slice(0, 2) : QUALITY_NAMES;
      for (const name of availableQualities) {
        const btn = document.createElement('button');
        btn.textContent = name[0].toUpperCase() + name.slice(1);
        btn.dataset.quality = name;
        const active = name === water.quality;
        if (active) btn.classList.add('active');
        btn.setAttribute('aria-pressed', String(active));
        btn.addEventListener('click', () => setQualityLevel(name, true));
        bar.appendChild(btn);
      }
    });

    syncIslandBar();
  }

  function openProjectDrawer(island) {
    if (!island) return;
    audio.init();
    autoSailingIsland = null;
    input.forward = input.backward = input.left = input.right = input.boost = false;
    inspectingIsland = island;
    targetIsland = island;
    state = 'inspecting';
    ship.sailThrottle = 0;
    ship.speed = 0;

    syncIslandBar();
    updateHud(0);

    // Populate drawer
    $('proj-badge').textContent = `ISLAND ${island.number} / ${totalIslandsStr} · ${island.category}`;
    $('proj-badge').style.color = island.accentCss;
    $('proj-badge').style.borderColor = island.accentCss;
    $('proj-island-name').textContent = `${island.islandName} · ${island.role} (${island.year})`;
    $('proj-title').textContent = island.title;
    $('proj-tagline').textContent = island.tagline;
    $('proj-desc').textContent = island.description;

    $('proj-highlights').innerHTML = island.highlights.map((h) => `<li>${h}</li>`).join('');
    $('proj-tech').innerHTML = island.tech.map((t) => `<span class="tag">${t}</span>`).join('');

    const liveLink = $('proj-live');
    if (liveLink) {
      if (island.liveUrl && /^https?:\/\//i.test(island.liveUrl)) {
        liveLink.href = island.liveUrl;
        liveLink.style.display = '';
      } else {
        liveLink.style.display = 'none';
      }
    }
    const repoLink = $('proj-repo');
    if (repoLink) {
      if (island.repoUrl && /^https?:\/\//i.test(island.repoUrl)) {
        repoLink.href = island.repoUrl;
        repoLink.style.display = '';
      } else {
        repoLink.style.display = 'none';
      }
    }

    const matchBtn = $('proj-match-mood');
    if (matchBtn) {
      const presetTitle = PRESETS[island.suggestedPreset]?.name || 'Tropical';
      matchBtn.textContent = `🌊 ${presetTitle}`;
      matchBtn.onclick = () => setSeaPreset(island.suggestedPreset);
    }

    projectDrawer.classList.remove('hidden');
    projectDrawer.scrollTop = 0;
    $('proj-close')?.focus();
  }

  function closeProjectDrawer() {
    inspectingIsland = null;
    projectDrawer.classList.add('hidden');
    if (state === 'inspecting') state = 'playing';
  }

  function sailAndInspectIsland(id) {
    const isl = world.getIslandById(id);
    if (!isl) return;
    audio.init();
    titleOverlay.classList.add('hidden');
    projectDrawer.classList.add('hidden');
    hudRoot.classList.remove('hidden');
    inspectingIsland = null;
    targetIsland = isl;
    autoSailingIsland = isl;
    state = 'playing';
    input.forward = input.backward = input.left = input.right = input.boost = false;
    syncIslandBar();
    updateHud(0);
    showToast(`Autopilot engaged: ${isl.shortName}`, 'gold');
  }

  function updateAutomaticSailing() {
    const island = autoSailingIsland;
    if (!island) return;

    const dx = island.dockX - ship.position.x;
    const dz = island.dockZ - ship.position.z;
    const distance = Math.hypot(dx, dz);
    const arrivalDistance = Math.min(22, WORLD_CONFIG.dockPromptRadius);

    if (distance <= arrivalDistance) {
      autoSailingIsland = null;
      ship.speed = 0;
      ship.sailThrottle = 0;
      ship.rudder = 0;
      openProjectDrawer(island);
      return;
    }

    const desiredHeading = Math.atan2(dx, dz);
    const headingError = Math.atan2(
      Math.sin(desiredHeading - ship.heading),
      Math.cos(desiredHeading - ship.heading),
    );
    input.left = headingError > 0.08;
    input.right = headingError < -0.08;
    input.forward = false;
    input.backward = false;
    input.boost = false;

    const remaining = distance - arrivalDistance;
    const desiredSpeed = Math.min(ship.maxSpeed * 0.82, Math.max(3, remaining * 0.4));
    ship.sailThrottle = Math.min(
      0.9,
      desiredSpeed / (ship.maxSpeed * Math.max(ship.windEfficiency, 0.76)),
    );
  }

  function startSailing() {
    audio.init();
    titleOverlay.classList.add('hidden');
    projectDrawer.classList.add('hidden');
    hudRoot.classList.remove('hidden');
    state = 'playing';
    updateHud(0);
    showToast(`Set sail for Island ${targetIsland.number}: ${targetIsland.shortName}`, 'gold');
  }

  // Button listeners
  $('btn-start-sail')?.addEventListener('click', startSailing);
  $('btn-browse-projects')?.addEventListener('click', () => sailAndInspectIsland(PROJECT_ISLANDS[0].id));

  $('proj-close')?.addEventListener('click', closeProjectDrawer);
  $('proj-next')?.addEventListener('click', () => {
    const idx = world.islands.findIndex((i) => i.id === inspectingIsland?.id);
    const next = world.islands[(idx + 1) % world.islands.length];
    sailAndInspectIsland(next.id);
  });
  $('proj-prev')?.addEventListener('click', () => {
    const idx = world.islands.findIndex((i) => i.id === inspectingIsland?.id);
    const prev = world.islands[(idx - 1 + world.islands.length) % world.islands.length];
    sailAndInspectIsland(prev.id);
  });

  const updateCamBtnLabel = () => {
    if (!camBtn) return;
    const lblSpan = camBtn.querySelector('.btn-lbl');
    if (lblSpan) lblSpan.textContent = gameCam.label;
    else camBtn.textContent = `📷 ${gameCam.label}`;
  };

  const updateMuteBtnLabel = (muted) => {
    if (!muteBtn) return;
    const lblSpan = muteBtn.querySelector('.btn-lbl');
    if (lblSpan) {
      muteBtn.firstChild.textContent = muted ? '🔇 ' : '🔊 ';
      lblSpan.textContent = muted ? 'Muted' : 'Sound';
    } else {
      muteBtn.textContent = muted ? '🔇 Muted' : '🔊 Sound';
    }
  };

  camBtn?.addEventListener('click', () => {
    gameCam.cycleMode();
    updateCamBtnLabel();
  });

  muteBtn?.addEventListener('click', () => {
    audio.init();
    const muted = audio.toggleMute();
    updateMuteBtnLabel(muted);
  });

  // Keyboard shortcuts are limited to navigation and interface actions; sailing is automatic.
  let wasBoosting = false;
  const onKeyDown = (e) => {
    if (state === 'inspecting' && (e.code === 'ArrowRight' || e.code === 'ArrowLeft')) {
      e.preventDefault();
      const idx = world.islands.findIndex((i) => i.id === inspectingIsland?.id);
      const delta = e.code === 'ArrowRight' ? 1 : -1;
      const target = world.islands[(idx + delta + world.islands.length) % world.islands.length];
      sailAndInspectIsland(target.id);
      return;
    }

    if (e.code === 'KeyE' && state === 'playing' && nearbyDockIsland) {
      openProjectDrawer(nearbyDockIsland);
    } else if (e.code === 'KeyC' && state === 'playing') {
      gameCam.cycleMode();
      updateCamBtnLabel();
    } else if (e.code === 'KeyM') {
      audio.init();
      const muted = audio.toggleMute();
      updateMuteBtnLabel(muted);
    } else if (e.code === 'Escape') {
      if (state === 'inspecting') closeProjectDrawer();
    } else if (e.code.startsWith('Digit') && state !== 'title') {
      const idx = Number(e.code.slice(5)) - 1;
      if (idx >= 0 && idx < world.islands.length) {
        targetIsland = world.islands[idx];
        syncIslandBar();
        updateHud(0);
        showToast(`Waypoint: ${targetIsland.number} · ${targetIsland.shortName}`, 'info');
      }
    }
  };

  window.addEventListener('keydown', onKeyDown);

  const islandPickRaycaster = new Raycaster();
  const islandPickPoint = new Vector2();
  let pointerDownPosition = null;
  const onIslandPointerDown = (event) => {
    if (event.button !== 0) return;
    pointerDownPosition = { x: event.clientX, y: event.clientY };
  };
  const onIslandPointerCancel = () => {
    pointerDownPosition = null;
  };
  const onIslandClick = (event) => {
    const pointerDown = pointerDownPosition;
    pointerDownPosition = null;
    if (
      (pointerDown &&
        Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y) > 8)
    ) {
      return;
    }

    const rect = renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    islandPickPoint.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    islandPickRaycaster.setFromCamera(islandPickPoint, camera);

    let selectedIsland = null;
    let nearestHit = Infinity;
    for (const island of world.islands) {
      const islandObjects = [island.glbRoot, island.proceduralGroup, island.sdfMesh];
      for (const islandObject of islandObjects) {
        if (!islandObject?.visible) continue;
        const hit = islandPickRaycaster.intersectObject(islandObject, true)[0];
        if (hit && hit.distance < nearestHit) {
          nearestHit = hit.distance;
          selectedIsland = island;
        }
      }
    }

    if (selectedIsland) sailAndInspectIsland(selectedIsland.id);
  };
  renderer.domElement.addEventListener('pointerdown', onIslandPointerDown);
  renderer.domElement.addEventListener('pointercancel', onIslandPointerCancel);
  renderer.domElement.addEventListener('click', onIslandClick);

  applyPresetLook();
  buildOptionBars();

  const onResize = () => {
    const { width, height } = getViewportSize();
    const mobileProfileChanged = getMobileProfile() !== isMobileProfile;
    const devicePixelRatio = window.devicePixelRatio || 1;
    if (mobileProfileChanged) {
      isMobileProfile = getMobileProfile();
      maxPixelRatio = Math.min(devicePixelRatio, isMobileProfile ? 1.0 : 1.25);
      if (isMobileProfile && water.quality !== 'low') setQualityLevel('low', false);
      buildOptionBars();
    } else {
      maxPixelRatio = Math.min(maxPixelRatio, devicePixelRatio, isMobileProfile ? 1.0 : 1.25);
    }

    renderer.setPixelRatio(maxPixelRatio);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  };
  onResize();
  window.addEventListener('resize', onResize);
  window.visualViewport?.addEventListener('resize', onResize);
  const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
  resizeObserver?.observe(appEl);

  function updateHud(dt) {
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0 && toastEl) toastEl.classList.remove('show');
    }
  }

  const clock = new Clock();
  let frames = 0;
  let fpsTime = 0;

  function animate() {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (document.hidden) return;
    const t = clock.getElapsedTime();

    water.update(t, camera);

    if (state === 'playing') {
      updateAutomaticSailing();
      ship.update(dt, water, input, true);
      if (ship.isBoosting && !wasBoosting) audio.playBoost();
      wasBoosting = ship.isBoosting;

      const res = world.update(dt, t, ship, true);
      nearbyDockIsland = res.nearestDockIsland;

      if (res.bumped) {
        gameCam.addShake(0.9);
        audio.playImpact();
        showToast('Shallow Reef — Helm Pushed Clear', 'info');
      }

      audio.updateSailing(Math.abs(ship.speed) / ship.maxSpeed, Math.abs(ship.pitch) * 2.0);
      gameCam.update(dt, ship, water, false, null);
      updateHud(dt);
    } else if (state === 'inspecting') {
      ship.update(dt, water, input, false);
      world.update(dt, t, ship, false);
      audio.updateSailing(0, 0.15);
      gameCam.update(dt, ship, water, false, inspectingIsland);
    } else {
      ship.update(dt, water, input, false);
      world.update(dt, t, ship, false);
      audio.updateSailing(0, 0.15);
      gameCam.update(dt, ship, water, state === 'title', null);
    }

    if (water.submerged !== lastSubmerged) {
      lastSubmerged = water.submerged;
      const cfg = water.config;
      if (water.submerged) {
        scene.fog = new FogExp2(cfg.fog.color, cfg.fog.density);
        if (scene.background instanceof Color) scene.background.set(cfg.fog.color);
        else scene.background = new Color(cfg.fog.color);
        water.sky.visible = false;
      } else {
        scene.fog = new FogExp2(cfg.sky.horizonColor, 0.00018);
        if (scene.background instanceof Color) scene.background.set(cfg.sky.horizonColor);
        else scene.background = new Color(cfg.sky.horizonColor);
        water.sky.visible = true;
      }
    }

    updateIslandAtmosphere();
    renderer.render(scene, camera);

    frames++;
    fpsTime += dt;
    if (fpsTime >= 0.5) {
      const fps = frames / fpsTime;
      frames = 0;
      fpsTime = 0;

      if (qualityCooldown > 0) qualityCooldown -= 0.5;
      if (autoQuality && qualityCooldown <= 0) {
        slowStreak = fps < 42 ? slowStreak + 1 : 0;
        const idx = QUALITY_NAMES.indexOf(water.quality);
        if (slowStreak >= 2) {
          if (idx > 0) {
            const nextQ = QUALITY_NAMES[idx - 1];
            setQualityLevel(nextQ, false);
            if (state !== 'title') showToast(`Auto-tuned quality to ${nextQ.toUpperCase()} for smoother FPS`, 'info');
            slowStreak = 0;
            qualityCooldown = 3.0;
          } else if (maxPixelRatio > 0.65) {
            maxPixelRatio = Math.max(0.65, maxPixelRatio * 0.85);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
            slowStreak = 0;
            qualityCooldown = 4.0;
          }
        }
      }
    }
  }

  // Deep-link support (?island=arlong-park or #arlong-park)
  const requestedIsland = urlParams.get('island') || location.hash.replace(/^#/, '');
  if (requestedIsland && world.getIslandById(requestedIsland)) {
    sailAndInspectIsland(requestedIsland);
  }

  if (statusEl) {
    statusEl.classList.add('fade-out');
    setTimeout(() => {
      statusEl.style.display = 'none';
    }, 320);
  }
  renderer.setAnimationLoop(animate);

  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    renderer.setAnimationLoop(null);
    window.removeEventListener('keydown', onKeyDown);
    renderer.domElement.removeEventListener('pointerdown', onIslandPointerDown);
    renderer.domElement.removeEventListener('pointercancel', onIslandPointerCancel);
    renderer.domElement.removeEventListener('click', onIslandClick);
    window.removeEventListener('resize', onResize);
    window.visualViewport?.removeEventListener('resize', onResize);
    resizeObserver?.disconnect();
    gameCam.dispose();
    audio.dispose();
    ship.dispose();
    world.dispose();
    water.dispose();
    renderer.dispose();
    if (renderer.domElement?.parentNode) {
      renderer.domElement.parentNode.removeChild(renderer.domElement);
    }
    if (window.__portfolio?.dispose === dispose) delete window.__portfolio;
  }

  const handle = { renderer, scene, camera, water, world, ship, gameCam, audio, sailAndInspectIsland, dispose };
  window.__portfolio = handle;
  return handle;
}
