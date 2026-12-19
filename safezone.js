import {HALF_SIZE} from './atlas.js';

import * as THREE from 'three';

export class SafeZone {
  constructor(scene) {
    this.scene = scene;

    // Circumscribe the square, allowing for the polygonal wall at the corners.
    this.islandRadius = Math.ceil(Math.SQRT2*HALF_SIZE/Math.cos(Math.PI/128));

    this.stages = [
      { radius: this.islandRadius, wait: 90, shrink: 90, damage: 1 },
      { radius: 3100, wait: 75, shrink: 75, damage: 2 },
      { radius: 2150, wait: 60, shrink: 60, damage: 3 },
      { radius: 1300, wait: 45, shrink: 45, damage: 5 },
      { radius: 680, wait: 35, shrink: 35, damage: 8 },
      { radius: 240, wait: 25, shrink: 30, damage: 12 },
      { radius: 40, wait: 0, shrink: 0, damage: 20 }
    ];

    this.center = new THREE.Vector2(0, 0);
    this.startCenter = new THREE.Vector2(0, 0);
    this.targetCenter = new THREE.Vector2(0, 0);

    this.radius = this.stages[0].radius;
    this.startRadius = this.radius;
    this.targetRadius = this.stages[1].radius;

    this.stage = 1;
    this.maxStages = this.stages.length;

    this.phase = 'wait';

    this.waitDuration = this.stages[0].wait;
    this.shrinkDuration = this.stages[0].shrink;

    this.timer = this.waitDuration;
    this.shrinkElapsed = 0;

    this.damagePerSec = this.stages[0].damage;

    this.wallHeight = 560;
    this.wallBottom = -20;

    // جدار الزون
    this.geometry = new THREE.CylinderGeometry(
      1,
      1,
      1,
      128,
      1,
      true
    );

    this.material = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.13,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    this.mesh = new THREE.Mesh(
      this.geometry,
      this.material
    );

    this.mesh.frustumCulled = false;

    this.scene.add(this.mesh);

    // خط حدود الزون بدون سماكة مبالغ فيها
    const points = [];
    const segments = 256;

    for (let i = 0; i < segments; i++) {
      const angle = i / segments * Math.PI * 2;

      points.push(
        new THREE.Vector3(
          Math.cos(angle),
          0,
          Math.sin(angle)
        )
      );
    }

    this.ringGeometry =
      new THREE.BufferGeometry().setFromPoints(points);

    this.ringMaterial = new THREE.LineBasicMaterial({
      color: 0x60d8ff,
      transparent: true,
      opacity: 0.9
    });

    this.ring = new THREE.LineLoop(
      this.ringGeometry,
      this.ringMaterial
    );

    this.scene.add(this.ring);

    this.chooseNextCenter(this.targetRadius);
    this.syncMesh();
  }

  syncMesh() {
    this.mesh.position.set(
      this.center.x,
      this.wallBottom + this.wallHeight / 2,
      this.center.y
    );

    this.mesh.scale.set(
      this.radius,
      this.wallHeight,
      this.radius
    );

    this.ring.position.set(
      this.center.x,
      2,
      this.center.y
    );

    this.ring.scale.set(
      this.radius,
      1,
      this.radius
    );

    this.material.opacity =
      this.phase === 'shrink' ? 0.20 : 0.13;
  }

  chooseNextCenter(nextRadius) {
    // الزون الجديد يبقى بالكامل داخل الزون السابق
    const maxOffset = Math.max(
      0,
      this.radius - nextRadius - 5
    );

    const angle = Math.random() * Math.PI * 2;

    const offset =
      Math.sqrt(Math.random()) * maxOffset * (this.radius>600?.11:.55);

    const x =
      this.center.x + Math.cos(angle) * offset;

    const z =
      this.center.y + Math.sin(angle) * offset;

    this.targetCenter.set(x, z);
  }

  beginShrink() {
    if (this.stage >= this.maxStages) return;

    const current = this.stages[this.stage - 1];
    const next = this.stages[this.stage];

    this.phase = 'shrink';

    this.startRadius = this.radius;
    this.startCenter.copy(this.center);

    this.targetRadius = next.radius;

    this.shrinkDuration = current.shrink;
    this.shrinkElapsed = 0;

    this.timer = this.shrinkDuration;
  }

  finishShrink() {
    this.radius = this.targetRadius;
    this.center.copy(this.targetCenter);

    this.stage++;

    const current = this.stages[this.stage - 1];

    this.damagePerSec = current.damage;
    this.waitDuration = current.wait;
    this.shrinkDuration = current.shrink;

    this.phase = 'wait';

    if (this.stage >= this.maxStages) {
      this.timer = 0;
      this.targetRadius = this.radius;
      this.targetCenter.copy(this.center);

      this.material.color.setHex(0x2563eb);

      return;
    }

    this.timer = this.waitDuration;

    this.targetRadius =
      this.stages[this.stage].radius;

    this.chooseNextCenter(this.targetRadius);
  }

  update(dt) {
    if (!Number.isFinite(dt) || dt <= 0) return;

    if (this.stage >= this.maxStages) {
      this.syncMesh();
      return;
    }

    let remaining = dt;

    while (
      remaining > 0 &&
      this.stage < this.maxStages
    ) {
      if (this.phase === 'wait') {
        const step = Math.min(
          remaining,
          Math.max(0, this.timer)
        );

        this.timer -= step;
        remaining -= step;

        if (this.timer <= 0) {
          this.beginShrink();
        }

      } else if (this.phase === 'shrink') {
        const step = Math.min(
          remaining,
          Math.max(
            0,
            this.shrinkDuration - this.shrinkElapsed
          )
        );

        this.shrinkElapsed += step;
        remaining -= step;

        const progress = THREE.MathUtils.clamp(
          this.shrinkElapsed / this.shrinkDuration,
          0,
          1
        );

        this.radius = THREE.MathUtils.lerp(
          this.startRadius,
          this.targetRadius,
          progress
        );

        this.center.lerpVectors(
          this.startCenter,
          this.targetCenter,
          progress
        );

        this.timer = Math.max(
          0,
          this.shrinkDuration - this.shrinkElapsed
        );

        if (progress >= 1) {
          this.finishShrink();
        }

      } else {
        break;
      }
    }

    this.syncMesh();
  }

  isOutside(position) {
    const dx = position.x - this.center.x;
    const dz = position.z - this.center.y;

    return (
      dx * dx + dz * dz >
      this.radius * this.radius
    );
  }

  dispose() {
    this.scene.remove(this.mesh);
    this.scene.remove(this.ring);

    this.geometry.dispose();
    this.material.dispose();

    this.ringGeometry.dispose();
    this.ringMaterial.dispose();
  }
}
