import * as THREE from 'three';

export class SafeZone {
  constructor(scene) {
    this.scene = scene;
    this.center = new THREE.Vector2(0, 0);
    this.targetCenter = new THREE.Vector2(15, -15);
    this.radius = 200;
    this.targetRadius = 135;

    this.stage = 1;
    this.maxStages = 5;
    this.phase = 'wait'; // 'wait' | 'shrink'
    this.timer = 45; // ثوانٍ قبل التقلص
    this.damagePerSec = 4;

    // جدار ضوئي أزرق يوضح حدود المنطقة الآمنة
    const geo = new THREE.CylinderGeometry(1, 1, 45, 48, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.wallMesh = new THREE.Mesh(geo, mat);
    this.wallMesh.position.y = 20;
    this.scene.add(this.wallMesh);
    this.syncMesh();
  }

  syncMesh() {
    this.wallMesh.position.x = this.center.x;
    this.wallMesh.position.z = this.center.y;
    this.wallMesh.scale.set(this.radius, 1, this.radius);
  }

  update(dt) {
    if (this.stage > this.maxStages) return;

    this.timer -= dt;
    if (this.phase === 'wait') {
      if (this.timer <= 0) {
        this.phase = 'shrink';
        this.timer = 22;
      }
    } else if (this.phase === 'shrink') {
      const shrinkSpeed = (this.radius - this.targetRadius) / Math.max(0.5, this.timer);
      this.radius = Math.max(this.targetRadius, this.radius - shrinkSpeed * dt);
      this.center.lerp(this.targetCenter, dt * 0.15);

      if (this.timer <= 0 || this.radius <= this.targetRadius + 0.5) {
        this.stage++;
        this.phase = 'wait';
        this.timer = 35;
        this.damagePerSec += 3;
        this.targetRadius = Math.max(18, this.radius * 0.62);
        this.targetCenter.set(
          this.center.x + (Math.random() - 0.5) * 35,
          this.center.y + (Math.random() - 0.5) * 35
        );
      }
    }
    this.syncMesh();
  }

  isOutside(pos) {
    const dist = Math.hypot(pos.x - this.center.x, pos.z - this.center.y);
    return dist > this.radius;
  }
}
