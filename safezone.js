
import * as THREE from 'three';

export class SafeZone {
  constructor(scene) {
    this.scene = scene;

    this.center = new THREE.Vector2(0, 0);
    this.targetCenter = new THREE.Vector2(25, -25);

    this.radius = 1000;
    this.startRadius = 1000;
    this.targetRadius = 650;

    this.stage = 1;
    this.maxStages = 5;

    this.phase = 'wait';
    this.timer = 60;
    this.waitDuration = 60;
    this.shrinkDuration = 55;
    this.shrinkElapsed = 0;

    this.damagePerSec = 5;

    this.wallHeight = 320;

    this.geometry = new THREE.CylinderGeometry(
      1, 1, 1, 96, 1, true
    );

    this.material = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.position.y = this.wallHeight / 2;
    this.mesh.scale.set(this.radius, this.wallHeight, this.radius);
    this.scene.add(this.mesh);

    this.ring = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.7, 8, 128),
      new THREE.MeshBasicMaterial({
        color: 0x60d8ff,
        transparent: true,
        opacity: 0.9
      })
    );

    this.ring.rotation.x = Math.PI / 2;
    this.scene.add(this.ring);

    this.syncMesh();
  }

  syncMesh() {
    this.mesh.position.set(
      this.center.x,
      this.wallHeight / 2,
      this.center.y
    );

    this.mesh.scale.set(
      this.radius,
      this.wallHeight,
      this.radius
    );

    this.ring.position.set(
      this.center.x,
      1.5,
      this.center.y
    );

    this.ring.scale.set(
      this.radius,
      this.radius,
      this.radius
    );
  }

  chooseNextCenter(nextRadius) {
    const maxOffset = Math.max(0, 1000 - nextRadius - 100);
    const angle = Math.random() * Math.PI * 2;
    const offset = Math.random() * Math.min(maxOffset, 180);

    let x = Math.cos(angle) * offset;
    let z = Math.sin(angle) * offset;

    const maxCenterDistance = 1000 - nextRadius - 30;
    const distance = Math.hypot(x, z);

    if (distance > maxCenterDistance && distance > 0) {
      const factor = maxCenterDistance / distance;
      x *= factor;
      z *= factor;
    }

    this.targetCenter.set(x, z);
  }

  update(dt) {
    if (this.stage >= this.maxStages && this.phase === 'wait') {
      this.syncMesh();
      return;
    }

    this.timer -= dt;

    if (this.phase === 'wait') {
      if (this.timer <= 0) {
        this.phase = 'shrink';
        this.shrinkElapsed = 0;

        this.startRadius = this.radius;

        const nextRadius = Math.max(
          110,
          this.radius * 0.62
        );

        this.targetRadius = nextRadius;
        this.chooseNextCenter(nextRadius);
      }
    } else if (this.phase === 'shrink') {
      this.shrinkElapsed += dt;

      const progress = THREE.MathUtils.clamp(
        this.shrinkElapsed / this.shrinkDuration,
        0,
        1
      );

      const eased = progress * progress * (3 - 2 * progress);

      this.radius = THREE.MathUtils.lerp(
        this.startRadius,
        this.targetRadius,
        eased
      );

      this.center.lerpVectors(
        this.center,
        this.targetCenter,
        Math.min(1, dt * 0.6)
      );

      // ضمان انتهاء حركة المركز مع انتهاء التقليص
      if (progress >= 1) {
        this.radius = this.targetRadius;
        this.center.copy(this.targetCenter);

        this.stage++;

        if (this.stage < this.maxStages) {
          this.phase = 'wait';
          this.timer = this.waitDuration;
        } else {
          this.phase = 'wait';
          this.timer = 999999;
        }
      }
    }

    this.syncMesh();
  }

  isOutside(position) {
    const dx = position.x - this.center.x;
    const dz = position.z - this.center.y;

    return Math.sqrt(dx * dx + dz * dz) > this.radius;
  }
}
