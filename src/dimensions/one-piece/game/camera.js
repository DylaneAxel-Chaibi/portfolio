import { Vector3 } from 'three/webgpu';

const MODE_LABELS = {
  chase: 'Chase Cam',
  deck: '1st Person (Deck)',
  topfloor: '1st Person (Top Floor)',
  helm: 'Deck Helm',
  dive: 'Underwater',
};

export class GameCamera {
  constructor(camera, domElement) {
    this.camera = camera;
    this.domElement = domElement;
    this.mode = 'chase'; // 'chase' | 'helm' | 'dive'

    this.distance = 52;
    this.orbitYaw = 0; // offset from ship stern
    this.orbitPitch = 0.28; // elevation radians
    this.dragging = false;
    this._activePointerId = null;
    this.lastX = 0;
    this.lastY = 0;
    this.dragIdleTimer = 0;

    this.shake = 0;
    this.titleAngle = 0.4;

    this._pos = new Vector3();
    this._target = new Vector3();
    this._desiredPos = new Vector3();
    this._desiredTarget = new Vector3();
    this._currentLook = new Vector3();
    this._viewDirection = new Vector3();
    this._cameraRight = new Vector3();
    this._cameraUp = new Vector3();
    this._worldUp = new Vector3(0, 1, 0);
    this._inspectionFrame = null;
    this._initialized = false;

    this._bindEvents();
  }

  _bindEvents() {
    const el = this.domElement;
    this._onPointerDown = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (this._activePointerId !== null) return;
      this._activePointerId = e.pointerId;
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    };
    this._onPointerUp = (e) => {
      if (e.pointerId !== this._activePointerId) return;
      this._activePointerId = null;
      this.dragging = false;
    };
    this._onPointerMove = (e) => {
      if (!this.dragging || e.pointerId !== this._activePointerId) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.orbitYaw -= dx * 0.0065;
      this.orbitPitch = Math.max(0.06, Math.min(1.15, this.orbitPitch + dy * 0.005));
      this.dragIdleTimer = 2.6;
    };
    this._onWheel = (e) => {
      if (this.mode !== 'chase') return;
      this.distance = Math.max(26, Math.min(115, this.distance + e.deltaY * 0.04));
    };

    el.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    window.addEventListener('pointermove', this._onPointerMove);
    el.addEventListener('wheel', this._onWheel, { passive: true });
  }

  dispose() {
    const el = this.domElement;
    el.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    window.removeEventListener('pointermove', this._onPointerMove);
    el.removeEventListener('wheel', this._onWheel);
  }

  get label() {
    return MODE_LABELS[this.mode] || 'Chase Cam';
  }

  cycleMode() {
    const order = ['chase', 'deck', 'topfloor', 'helm', 'dive'];
    const next = order[(order.indexOf(this.mode) + 1) % order.length];
    this.mode = next;
    return this.mode;
  }

  setMode(mode) {
    this.mode = mode;
  }

  addShake(amount = 1.0) {
    this.shake = Math.min(2.2, this.shake + amount);
  }

  _getInspectionFrame(inspectIsland) {
    const viewport = this.domElement.getBoundingClientRect();
    const width = viewport.width || 1;
    const height = viewport.height || 1;
    const cached = this._inspectionFrame;
    if (cached?.island === inspectIsland && cached.width === width && cached.height === height) {
      return cached;
    }

    let left = 0;
    let right = width;
    let top = 0;
    let bottom = height;
    const drawer = this.domElement.ownerDocument.getElementById('project-drawer');
    const drawerRect = drawer && !drawer.classList.contains('hidden')
      ? drawer.getBoundingClientRect()
      : null;

    if (drawerRect?.width >= width * 0.8) {
      bottom = Math.max(0, drawerRect.top - viewport.top - 8);
      const hudTop = this.domElement.ownerDocument.querySelector('#game-hud .hud-top-zone');
      if (hudTop) {
        top = Math.min(bottom, hudTop.getBoundingClientRect().bottom - viewport.top + 8);
      }
    } else if (drawerRect && drawerRect.left >= viewport.left + width * 0.5) {
      right = Math.max(0, drawerRect.left - viewport.left - 8);
    } else if (drawerRect) {
      left = Math.min(width, drawerRect.right - viewport.left + 8);
    }

    const frame = {
      island: inspectIsland,
      width,
      height,
      centerX: Math.max(0.2, Math.min(0.8, (left + right) / (2 * width))),
      centerY: drawerRect?.width >= width * 0.8
        ? Math.max(0.15, Math.min(0.65, (top + bottom) / (2 * height)))
        : 0.5,
      widthRatio: Math.max(0.3, Math.min(1, (right - left) / width)),
    };
    this._inspectionFrame = frame;
    return frame;
  }

  update(dt, ship, water, isTitleScreen = false, inspectIsland = null) {
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 3.2);
    if (!inspectIsland) this._inspectionFrame = null;

    const sx = ship.position.x;
    const sy = ship.position.y;
    const sz = ship.position.z;

    if (inspectIsland) {
      // Frame both the docked ship and the island landmark
      const ix = inspectIsland.position.x;
      const iz = inspectIsland.position.z;
      const toDockX = inspectIsland.dockX - ix;
      const toDockZ = inspectIsland.dockZ - iz;
      const aspect = Math.max(0.4, this.camera.aspect || 1);
      const frame = this._getInspectionFrame(inspectIsland);
      const distanceScale = Math.min(
        4.5,
        Math.max(1, 1.55 / aspect, 1.05 / frame.widthRatio),
      );
      const baseAngle = Math.atan2(toDockX, toDockZ) + 0.55 + this.orbitYaw;
      const camDist = (inspectIsland.radius + 78) * distanceScale;
      const pitch = Math.min(1.05, this.orbitPitch + (aspect < 0.8 ? 0.1 : 0));
      const targetX = (ix + sx) * 0.5;
      const targetZ = (iz + sz) * 0.5;
      const horizontalDistance = Math.cos(pitch) * camDist;
      this._desiredPos.set(
        targetX + Math.sin(baseAngle) * horizontalDistance,
        10 + Math.sin(pitch) * camDist,
        targetZ + Math.cos(baseAngle) * horizontalDistance
      );
      this._desiredTarget.set(targetX, 10, targetZ);
      const targetFov = aspect < 0.7 ? 58 : aspect < 1.15 ? 54 : 50;
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 4);
      this.camera.updateProjectionMatrix();
      const halfHeight = camDist * Math.tan((this.camera.fov * Math.PI) / 360);
      const shiftRight = (0.5 - frame.centerX) * 2 * halfHeight * aspect;
      const shiftUp = (frame.centerY - 0.5) * 2 * halfHeight;
      this._viewDirection.subVectors(this._desiredTarget, this._desiredPos).normalize();
      this._cameraRight.crossVectors(this._viewDirection, this._worldUp).normalize();
      this._cameraUp.crossVectors(this._cameraRight, this._viewDirection).normalize();
      this._desiredTarget
        .addScaledVector(this._cameraRight, shiftRight)
        .addScaledVector(this._cameraUp, shiftUp);
    } else if (isTitleScreen) {
      this.titleAngle += dt * 0.14;
      const r = 46;
      this._desiredPos.set(
        sx + Math.sin(this.titleAngle) * r,
        sy + 14 + Math.sin(this.titleAngle * 1.5) * 2.5,
        sz + Math.cos(this.titleAngle) * r
      );
      this._desiredTarget.set(sx, sy + 6.5, sz);
      this.camera.fov += (52 - this.camera.fov) * Math.min(1, dt * 4);
      this.camera.updateProjectionMatrix();
    } else if (this.mode === 'deck') {
      // 1st-person view on main deck looking over the bow
      const fwdX = Math.sin(ship.heading);
      const fwdZ = Math.cos(ship.heading);
      this._desiredPos.set(sx - fwdX * 1.5, sy + 7.2, sz - fwdZ * 1.5);
      this._desiredTarget.set(sx + fwdX * 42, sy + 5.8, sz + fwdZ * 42);
      const targetFov = ship.isBoosting ? 72 : 64;
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 5);
      this.camera.updateProjectionMatrix();
    } else if (this.mode === 'topfloor') {
      // 1st-person view from the top floor / upper deck of the ship
      ship.getTopFloorCameraPose(this._desiredPos, this._desiredTarget);
      const targetFov = ship.isBoosting ? 72 : 64;
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 5);
      this.camera.updateProjectionMatrix();
    } else if (this.mode === 'helm') {
      ship.getHelmCameraPose(this._desiredPos, this._desiredTarget);
      const targetFov = ship.isBoosting ? 66 : 60;
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 5);
      this.camera.updateProjectionMatrix();
    } else if (this.mode === 'dive') {
      const fwdX = Math.sin(ship.heading);
      const fwdZ = Math.cos(ship.heading);
      const sideX = Math.cos(ship.heading);
      const sideZ = -Math.sin(ship.heading);
      const camX = sx + sideX * 26 + fwdX * 14;
      const camZ = sz + sideZ * 26 + fwdZ * 14;
      const waterY = water.getHeight(camX, camZ);
      this._desiredPos.set(camX, waterY - 7.5, camZ);
      this._desiredTarget.set(sx, sy + 1.0, sz);
      this.camera.fov += (58 - this.camera.fov) * Math.min(1, dt * 4);
      this.camera.updateProjectionMatrix();
    } else {
      // Chase cam
      if (!this.dragging) {
        if (this.dragIdleTimer > 0) this.dragIdleTimer -= dt;
        else this.orbitYaw += (0 - this.orbitYaw) * Math.min(1, dt * 1.6);
      }

      const speedRatio = Math.min(1.3, Math.abs(ship.speed) / ship.maxSpeed);
      const camYaw = ship.heading + Math.PI + this.orbitYaw;
      const dist = this.distance + speedRatio * 7;
      const horiz = Math.cos(this.orbitPitch) * dist;
      const vert = Math.sin(this.orbitPitch) * dist;

      const desiredX = sx + Math.sin(camYaw) * horiz;
      const desiredZ = sz + Math.cos(camYaw) * horiz;
      const waterAtCam = water.getHeight(desiredX, desiredZ);
      const desiredY = Math.max(waterAtCam + 2.8, sy + vert + 5);

      this._desiredPos.set(desiredX, desiredY, desiredZ);
      this._desiredTarget.set(
        sx + Math.sin(ship.heading) * 10,
        sy + 6.5,
        sz + Math.cos(ship.heading) * 10
      );

      const targetFov = 54 + speedRatio * 6 + (ship.isBoosting ? 5 : 0);
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 5);
      this.camera.updateProjectionMatrix();
    }

    if (!this._initialized) {
      this.camera.position.copy(this._desiredPos);
      this._currentLook.copy(this._desiredTarget);
      this._initialized = true;
    } else {
      const isFP = this.mode === 'helm' || this.mode === 'topfloor' || this.mode === 'deck';
      const followRate = isFP ? 16 : 6.5;
      const t = Math.min(1, dt * followRate);
      this.camera.position.lerp(this._desiredPos, t);
      this._currentLook.lerp(this._desiredTarget, Math.min(1, dt * (isFP ? 18 : 9)));
    }

    if (this.shake > 0.01) {
      const s = this.shake * 0.65;
      this.camera.position.x += (Math.random() - 0.5) * s;
      this.camera.position.y += (Math.random() - 0.5) * s;
      this.camera.position.z += (Math.random() - 0.5) * s;
    }

    this.camera.lookAt(this._currentLook);
  }
}
