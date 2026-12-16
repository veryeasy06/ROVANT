
import * as THREE from 'three';

export class IslandWorld {
  constructor(scene, quality = 'medium') {
    this.scene = scene;
    this.quality = quality;
    this.colliders = [];
    this.islandRadius = 210;

    this.setupLighting();
    this.buildTerrainAndWater();
    this.buildRoadsAndBridges();
    this.buildZones();
    this.buildFoliageInstanced();
  }

  setupLighting() {
    // نهار ثابت وسماء زرقاء
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.Fog(0x87ceeb, 180, 520);

    const hemiLight = new THREE.HemisphereLight(0xdff3ff, 0x64764b, 1.5);
    this.scene.add(hemiLight);

    // ضوء الشمس
    const dirLight = new THREE.DirectionalLight(0xfff4dc, 2.2);
    dirLight.position.set(110, 180, 85);

    if (this.quality !== 'low') {
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.width = this.quality === 'high' ? 2048 : 1024;
      dirLight.shadow.mapSize.height = this.quality === 'high' ? 2048 : 1024;
      dirLight.shadow.camera.near = 20;
      dirLight.shadow.camera.far = 360;
      const d = 160;
      dirLight.shadow.camera.left = -d;
      dirLight.shadow.camera.right = d;
      dirLight.shadow.camera.top = d;
      dirLight.shadow.camera.bottom = -d;
    }

    this.scene.add(dirLight);
  }

  getTerrainHeight(x, z) {
    const dist = Math.hypot(x, z);
    if (dist > this.islandRadius) return -2.5;

    const mountainDist = Math.hypot(x + 95, z + 95);
    let h = 0;

    if (mountainDist < 75) {
      h += Math.cos((mountainDist / 75) * (Math.PI / 2)) * 14;
    }

    if (Math.abs(x) > 8 && Math.abs(z) > 8) {
      h += Math.sin(x * 0.04) * Math.cos(z * 0.04) * 1.1;
    }

    if (dist > this.islandRadius - 25) {
      h -= ((dist - (this.islandRadius - 25)) / 25) * 2.5;
    }

    return Math.max(-2.2, h);
  }

  buildTerrainAndWater() {
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(1200, 1200),
      new THREE.MeshStandardMaterial({
        color: 0x0b5d8e,
        roughness: 0.25,
        metalness: 0.25
      })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = -1.2;
    this.scene.add(water);

    const segs = this.quality === 'low' ? 64 : 110;
    const geo = new THREE.PlaneGeometry(440, 440, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = [];

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = this.getTerrainHeight(x, z);
      pos.setY(i, y);

      const dist = Math.hypot(x, z);

      if (dist > this.islandRadius - 20) {
        colors.push(0.76, 0.66, 0.45);
      } else if (y > 5) {
        colors.push(0.36, 0.34, 0.32);
      } else {
        colors.push(0.2, 0.34, 0.19);
      }
    }

    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrain = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.88
      })
    );

    terrain.receiveShadow = true;
    this.scene.add(terrain);
  }

  buildRoadsAndBridges() {
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x1f2229,
      roughness: 0.9
    });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf5b942 });

    const roadNS = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 360),
      roadMat
    );
    roadNS.rotation.x = -Math.PI / 2;
    roadNS.position.y = 0.06;
    this.scene.add(roadNS);

    const roadEW = new THREE.Mesh(
      new THREE.PlaneGeometry(360, 11),
      roadMat
    );
    roadEW.rotation.x = -Math.PI / 2;
    roadEW.position.y = 0.07;
    this.scene.add(roadEW);

    for (let i = -160; i <= 160; i += 16) {
      const s1 = new THREE.Mesh(
        new THREE.PlaneGeometry(0.4, 5),
        stripeMat
      );
      s1.rotation.x = -Math.PI / 2;
      s1.position.set(0, 0.09, i);
      this.scene.add(s1);

      const s2 = new THREE.Mesh(
        new THREE.PlaneGeometry(5, 0.4),
        stripeMat
      );
      s2.rotation.x = -Math.PI / 2;
      s2.position.set(i, 0.09, 0);
      this.scene.add(s2);
    }

    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(13, 0.8, 22),
      new THREE.MeshStandardMaterial({ color: 0x52525b })
    );
    bridge.position.set(0, 0.45, 115);
    this.scene.add(bridge);
  }

  addBoxObstacle(x, z, w, h, d, color, yOffset = 0) {
    const baseY = this.getTerrainHeight(x, z) + yOffset;

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.7 })
    );

    mesh.position.set(x, baseY + h / 2, z);

    if (this.quality !== 'low') {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }

    this.scene.add(mesh);

    this.colliders.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
      height: baseY + h
    });

    return mesh;
  }

  buildZones() {
    const cityBuildings = [
      [24, -24, 14, 14, 14, 0x334155],
      [48, -22, 16, 20, 14, 0x1e293b],
      [26, -52, 15, 12, 15, 0x475569],
      [54, -55, 18, 16, 16, 0x27272a],
      [-26, -24, 14, 15, 14, 0x3f3f46]
    ];
    cityBuildings.forEach(b => this.addBoxObstacle(...b));

    const containerColors = [0xb91c1c, 0x1d4ed8, 0xd97706, 0x047857];

    for (let i = 0; i < 8; i++) {
      const cx = 115 + (i % 2) * 16;
      const cz = -35 + Math.floor(i / 2) * 18;
      this.addBoxObstacle(
        cx, cz, 11, 4.5, 5,
        containerColors[i % containerColors.length]
      );
    }

    this.addBoxObstacle(178, 10, 18, 8, 46, 0x1f2937, -1);

    this.addBoxObstacle(75, 70, 26, 11, 18, 0x52525b);
    this.addBoxObstacle(110, 82, 22, 9, 20, 0x3f3f46);

    const villageHouses = [
      [-55, 55, 9, 5.5, 8, 0x92400e],
      [-76, 62, 8, 5, 9, 0x78350f],
      [-62, 84, 10, 6, 8, 0xa16207],
      [-88, 85, 8, 5, 8, 0x854d0e]
    ];
    villageHouses.forEach(h => this.addBoxObstacle(...h));

    this.addBoxObstacle(-95, -95, 10, 7, 10, 0x713f12);

    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      const rad = 35 + (i % 4) * 28;
      const px = Math.cos(angle) * rad;
      const pz = Math.sin(angle) * rad;

      if (Math.abs(px) < 10 || Math.abs(pz) < 10) continue;

      if (i % 3 === 0) {
        this.addBoxObstacle(px, pz, 4.2, 1.3, 1.1, 0x9ca3af);
      } else if (i % 3 === 1) {
        this.addBoxObstacle(px, pz, 2.2, 2.0, 2.2, 0xb45309);
      } else {
        this.addBoxObstacle(px, pz, 2.4, 1.6, 4.6, 0x374151);
      }
    }

    const poleMat = new THREE.MeshStandardMaterial({
      color: 0x71717a,
      metalness: 0.7
    });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

    for (let z = -140; z <= 140; z += 35) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.22, 8, 6),
        poleMat
      );
      pole.position.set(7.5, 4, z);

      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 6, 6),
        bulbMat
      );
      bulb.position.set(7.5, 8, z);

      this.scene.add(pole, bulb);
    }
  }

  buildFoliageInstanced() {
    const treeCount = this.quality === 'low' ? 65 : 130;

    const trunkGeo = new THREE.CylinderGeometry(0.35, 0.5, 4.5, 6);
    const leavesGeo = new THREE.ConeGeometry(2.6, 6.5, 7);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21 });
    const leavesMat = new THREE.MeshStandardMaterial({ color: 0x166534 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const leaves = new THREE.InstancedMesh(leavesGeo, leavesMat, treeCount);

    const dummy = new THREE.Object3D();
    let idx = 0;

    for (let i = 0; i < treeCount * 2 && idx < treeCount; i++) {
      const x = (Math.sin(i * 19.3) * 0.5 + Math.cos(i * 7.1) * 0.5) * 175;
      const z = (Math.cos(i * 13.7) * 0.5 + Math.sin(i * 11.3) * 0.5) * 175;

      if (Math.abs(x) < 12 || Math.abs(z) < 12) continue;
      if (Math.hypot(x, z) > this.islandRadius - 25) continue;

      const y = this.getTerrainHeight(x, z);
      const scale = 0.85 + (i % 5) * 0.15;

      dummy.position.set(x, y + 2.2 * scale, z);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, y + 6.2 * scale, z);
      dummy.updateMatrix();
      leaves.setMatrixAt(idx, dummy.matrix);

      idx++;
    }

    trunks.count = idx;
    leaves.count = idx;

    this.scene.add(trunks, leaves);
  }

  resolveCollisions(pos, radius = 0.5) {
    const dist = Math.hypot(pos.x, pos.z);

    if (dist > this.islandRadius - 6) {
      const ratio = (this.islandRadius - 6) / dist;
      pos.x *= ratio;
      pos.z *= ratio;
    }

    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];

      if (pos.y > c.height - 0.3) continue;

      if (
        pos.x + radius > c.minX &&
        pos.x - radius < c.maxX &&
        pos.z + radius > c.minZ &&
        pos.z - radius < c.maxZ
      ) {
        const penLeft = pos.x + radius - c.minX;
        const penRight = c.maxX - (pos.x - radius);
        const penTop = pos.z + radius - c.minZ;
        const penBottom = c.maxZ - (pos.z - radius);
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);

        if (minPen === penLeft) pos.x = c.minX - radius;
        else if (minPen === penRight) pos.x = c.maxX + radius;
        else if (minPen === penTop) pos.z = c.minZ - radius;
        else pos.z = c.maxZ + radius;
      }
    }
  }

  checkRayBlocked(origin, target) {
    const dir = new THREE.Vector3().subVectors(target, origin);
    const len = dir.length();

    if (len < 0.1) return false;

    dir.normalize();
    const step = 2.0;

    for (let d = 1.5; d < len; d += step) {
      const px = origin.x + dir.x * d;
      const py = origin.y + dir.y * d;
      const pz = origin.z + dir.z * d;

      for (let i = 0; i < this.colliders.length; i++) {
        const c = this.colliders[i];

        if (
          py < c.height &&
          px > c.minX &&
          px < c.maxX &&
          pz > c.minZ &&
          pz < c.maxZ
        ) {
          return true;
        }
      }
    }

    return false;
  }
}
