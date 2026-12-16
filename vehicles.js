import * as THREE from 'three';

export class RoyalVehicle {
  constructor(scene, world, x = 14, z = 18) {
    this.scene = scene;
    this.world = world;
    this.position = new THREE.Vector3(x, world.getTerrainHeight(x, z), z);
    this.yaw = 0;
    this.speed = 0;
    this.maxSpeed = 24;
    this.driver = null;

    this.mesh = this.buildCarMesh();
    this.mesh.position.copy(this.position);
    this.scene.add(this.mesh);
  }

  buildCarMesh() {
    const car = new THREE.Group();
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x111115, metalness: 0.8, roughness: 0.25 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5b942, metalness: 0.85, roughness: 0.2 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.1 });

    // الهيكل السفلي
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.75, 4.6), blackMat);
    chassis.position.y = 0.75;
    chassis.castShadow = true;
    car.add(chassis);

    // خط ذهبي ملكي على الجانبين
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.16, 4.65), goldMat);
    stripe.position.y = 0.82;
    car.add(stripe);

    // المقصورة العلوية
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.65, 2.3), glassMat);
    cabin.position.set(0, 1.4, -0.2);
    car.add(cabin);

    // العجلات الأربع
    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b });

    const offsets = [
      [-1.15, 0.42, 1.45],
      [1.15, 0.42, 1.45],
      [-1.15, 0.42, -1.45],
      [1.15, 0.42, -1.45]
    ];
    offsets.forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, wy, wz);
      car.add(w);
    });

    return car;
  }

  enter(player, sound) {
    this.driver = player;
    player.inVehicle = true;
    if (sound) sound.playCarEnter();
  }

  exit(player) {
    if (!this.driver) return;
    player.inVehicle = false;
    player.position.set(
      this.position.x + Math.cos(this.yaw) * 2.4,
      this.world.getTerrainHeight(this.position.x, this.position.z),
      this.position.z - Math.sin(this.yaw) * 2.4
    );
    this.driver = null;
    this.speed *= 0.4;
  }

  update(dt, moveInput) {
    if (this.driver) {
      const throttle = moveInput.y;
      const steer = -moveInput.x;

      if (Math.abs(throttle) > 0.05) {
        this.speed += throttle * 18 * dt;
      } else {
        this.speed *= Math.pow(0.25, dt);
      }
      this.speed = THREE.MathUtils.clamp(this.speed, -10, this.maxSpeed);

      if (Math.abs(this.speed) > 0.5) {
        this.yaw += steer * 2.1 * dt * Math.sign(this.speed);
      }
    } else {
      this.speed *= Math.pow(0.15, dt);
    }

    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.position.addScaledVector(forward, this.speed * dt);
    this.position.y = this.world.getTerrainHeight(this.position.x, this.position.z);
    this.world.resolveCollisions(this.position, 1.5);

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;

    if (this.driver) {
      this.driver.position.copy(this.position);
      this.driver.yaw = this.yaw;
    }
  }
}
