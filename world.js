
import * as THREE from 'three';

export class IslandWorld {
  constructor(scene, quality = 'medium') {
    this.scene = scene;
    this.quality = quality;
    this.colliders = [];
    this.islandRadius = 210;

    this.dummy = new THREE.Object3D();

    this.setupLighting();
    this.buildTerrainAndWater();
    this.buildRoadsAndBridges();
    this.buildZones();
    this.buildFoliageInstanced();
    this.buildNaturalDetails();
    this.buildGroundDetails();
  }

  // ==========================================
  // LIGHTING AND ATMOSPHERE
  // ==========================================

  setupLighting() {
    this.scene.background = new THREE.Color(0x91c5e8);
    this.scene.fog = new THREE.Fog(0x91c5e8, 210, 560);

    const hemiLight = new THREE.HemisphereLight(
      0xdff3ff,
      0x596344,
      1.65
    );

    this.scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffe5bd, 2.6);

    dirLight.position.set(110, 180, 85);

    if (this.quality !== 'low') {
      dirLight.castShadow = true;

      const shadowSize = this.quality === 'high' ? 2048 : 1024;

      dirLight.shadow.mapSize.set(shadowSize, shadowSize);
      dirLight.shadow.camera.near = 20;
      dirLight.shadow.camera.far = 360;

      const d = 160;

      dirLight.shadow.camera.left = -d;
      dirLight.shadow.camera.right = d;
      dirLight.shadow.camera.top = d;
      dirLight.shadow.camera.bottom = -d;

      dirLight.shadow.bias = -0.0002;
      dirLight.shadow.normalBias = 0.025;
      dirLight.shadow.radius = this.quality === 'high' ? 4 : 2;

      dirLight.shadow.camera.updateProjectionMatrix();
    }

    this.scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0xa8d8ff, 0.45);
    fillLight.position.set(-100, 55, -80);
    this.scene.add(fillLight);
  }

  // ==========================================
  // TERRAIN HEIGHT
  // Keep this unchanged for gameplay compatibility
  // ==========================================

  getTerrainHeight(x, z) {
    const dist = Math.hypot(x, z);

    if (dist > this.islandRadius) return -2.5;

    const mountainDist = Math.hypot(x + 95, z + 95);
    let h = 0;

    if (mountainDist < 75) {
      h += Math.cos(
        (mountainDist / 75) * (Math.PI / 2)
      ) * 14;
    }

    if (Math.abs(x) > 8 && Math.abs(z) > 8) {
      h += Math.sin(x * 0.04) *
        Math.cos(z * 0.04) * 1.1;
    }

    if (dist > this.islandRadius - 25) {
      h -= (
        (dist - (this.islandRadius - 25)) / 25
      ) * 2.5;
    }

    return Math.max(-2.2, h);
  }

  // ==========================================
  // TERRAIN AND WATER
  // ==========================================

  buildTerrainAndWater() {
    const waterGeo = new THREE.PlaneGeometry(1200, 1200, 1, 1);

    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x087ca8,
      roughness: 0.22,
      metalness: 0.12,
      clearcoat: 0.8,
      clearcoatRoughness: 0.18
    });

    const water = new THREE.Mesh(waterGeo, waterMat);

    water.rotation.x = -Math.PI / 2;
    water.position.y = -1.2;
    water.receiveShadow = true;

    this.scene.add(water);

    // Subtle darker ocean ring
    const oceanRing = new THREE.Mesh(
      new THREE.RingGeometry(212, 255, 100),
      new THREE.MeshStandardMaterial({
        color: 0x075477,
        roughness: 0.35,
        metalness: 0.15,
        side: THREE.DoubleSide
      })
    );

    oceanRing.rotation.x = -Math.PI / 2;
    oceanRing.position.y = -1.15;
    this.scene.add(oceanRing);

    const segs = this.quality === 'low' ? 64 :
      this.quality === 'high' ? 180 : 120;

    const geo = new THREE.PlaneGeometry(
      440,
      440,
      segs,
      segs
    );

    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = [];

    const grassColor = new THREE.Color(0x638b43);
    const darkGrass = new THREE.Color(0x354f2c);
    const lightGrass = new THREE.Color(0x85a957);
    const sandColor = new THREE.Color(0xc9b080);
    const rockColor = new THREE.Color(0x858176);
    const mountainColor = new THREE.Color(0x55534e);

    const finalColor = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);

      const y = this.getTerrainHeight(x, z);
      pos.setY(i, y);

      const dist = Math.hypot(x, z);

      const noise =
        Math.sin(x * 0.17 + z * 0.09) *
        Math.cos(z * 0.13 - x * 0.07);

      const detail =
        Math.sin(x * 0.42) *
        Math.cos(z * 0.37);

      if (dist > this.islandRadius - 25) {
        finalColor.copy(sandColor);
        finalColor.multiplyScalar(0.94 + (noise + 1) * 0.06);
      } else if (y > 9) {
        finalColor.copy(mountainColor);
        finalColor.multiplyScalar(0.9 + (noise + 1) * 0.1);
      } else if (y > 5) {
        finalColor.copy(rockColor);
        finalColor.multiplyScalar(0.9 + (detail + 1) * 0.1);
      } else {
        const variation = (noise + 1) * 0.5;

        finalColor.copy(darkGrass).lerp(
          grassColor,
          0.25 + variation * 0.55
        );

        if (detail > 0.55) {
          finalColor.lerp(lightGrass, 0.18);
        }

        finalColor.multiplyScalar(0.93 + variation * 0.12);
      }

      colors.push(
        finalColor.r,
        finalColor.g,
        finalColor.b
      );
    }

    geo.setAttribute(
      'color',
      new THREE.Float32BufferAttribute(colors, 3)
    );

    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 1,
      metalness: 0
    });

    const terrain = new THREE.Mesh(geo, terrainMat);

    terrain.receiveShadow = true;
    terrain.castShadow = false;

    this.scene.add(terrain);
  }

  // ==========================================
  // ROADS AND BRIDGES
  // ==========================================

  buildRoadsAndBridges() {
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x292e34,
      roughness: 0.95
    });

    const roadEdgeMat = new THREE.MeshStandardMaterial({
      color: 0x777b7d,
      roughness: 0.9
    });

    const stripeMat = new THREE.MeshBasicMaterial({
      color: 0xf5c65d
    });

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

    // Road edge lines
    for (const side of [-1, 1]) {
      const edgeNS = new THREE.Mesh(
        new THREE.PlaneGeometry(0.22, 360),
        roadEdgeMat
      );

      edgeNS.rotation.x = -Math.PI / 2;
      edgeNS.position.set(side * 5.35, 0.075, 0);
      this.scene.add(edgeNS);

      const edgeEW = new THREE.Mesh(
        new THREE.PlaneGeometry(360, 0.22),
        roadEdgeMat
      );

      edgeEW.rotation.x = -Math.PI / 2;
      edgeEW.position.set(0, 0.08, side * 5.35);
      this.scene.add(edgeEW);
    }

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
      s2.position.set(i, 0.1, 0);
      this.scene.add(s2);
    }

    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(13, 0.8, 22),
      new THREE.MeshStandardMaterial({
        color: 0x62666b,
        roughness: 0.85
      })
    );

    bridge.position.set(0, 0.45, 115);
    bridge.castShadow = true;
    bridge.receiveShadow = true;
    this.scene.add(bridge);

    // Bridge side barriers
    const barrierMat = new THREE.MeshStandardMaterial({
      color: 0x9ba2a7,
      metalness: 0.55,
      roughness: 0.5
    });

    for (const side of [-1, 1]) {
      const barrier = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.8, 22),
        barrierMat
      );

      barrier.position.set(side * 6.2, 1.15, 115);
      barrier.castShadow = true;
      this.scene.add(barrier);
    }
  }

  // ==========================================
  // OBSTACLES AND COLLIDERS
  // ==========================================

  addBoxObstacle(x, z, w, h, d, color, yOffset = 0) {
    const baseY = this.getTerrainHeight(x, z) + yOffset;

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.72,
        metalness: 0.04
      })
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

  // ==========================================
  // BUILDING VISUAL DETAILS
  // ==========================================

  addBuildingDetails(x, z, w, h, d, color, windows = true) {
    const baseY = this.getTerrainHeight(x, z);

    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xb5b6b2,
      roughness: 0.65
    });

    const roofMat = new THREE.MeshStandardMaterial({
      color: 0x252a30,
      roughness: 0.82
    });

    const darkWindowMat = new THREE.MeshStandardMaterial({
      color: 0x142b3a,
      roughness: 0.22,
      metalness: 0.35,
      emissive: 0x102333,
      emissiveIntensity: 0.22
    });

    // Roof edge
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.5, 0.25, d + 0.5),
      roofMat
    );

    roof.position.set(x, baseY + h + 0.12, z);
    roof.castShadow = this.quality !== 'low';
    this.scene.add(roof);

    // Front facade windows
    if (windows && h > 5) {
      const floors = Math.max(1, Math.floor(h / 4));
      const columns = Math.max(1, Math.floor(w / 4));

      const windowW = Math.min(1.8, w / (columns + 1));
      const windowH = 1.45;

      for (let floor = 0; floor < floors; floor++) {
        for (let col = 0; col < columns; col++) {
          const wx = x - w / 2 + (col + 1) * (w / (columns + 1));
          const wy = baseY + 2 + floor * 3.5;

          const windowMesh = new THREE.Mesh(
            new THREE.BoxGeometry(windowW, windowH, 0.08),
            darkWindowMat
          );

          windowMesh.position.set(
            wx,
            wy,
            z + d / 2 + 0.055
          );

          this.scene.add(windowMesh);

          const frame = new THREE.Mesh(
            new THREE.BoxGeometry(windowW + 0.16, windowH + 0.16, 0.07),
            trimMat
          );

          frame.position.set(
            wx,
            wy,
            z + d / 2 + 0.015
          );

          this.scene.add(frame);

          // Re-add glass slightly forward so it remains visible
          windowMesh.position.z = z + d / 2 + 0.11;
        }
      }
    }

    // Entrance panel
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(
        Math.min(1.7, w * 0.22),
        Math.min(2.6, h * 0.55),
        0.12
      ),
      new THREE.MeshStandardMaterial({
        color: 0x352a22,
        roughness: 0.9
      })
    );

    door.position.set(
      x,
      baseY + Math.min(1.3, h * 0.25),
      z + d / 2 + 0.1
    );

    this.scene.add(door);
  }

  // ==========================================
  // ZONES
  // ==========================================

  buildZones() {
    const cityBuildings = [
      [24, -24, 14, 14, 14, 0x334155],
      [48, -22, 16, 20, 14, 0x1e293b],
      [26, -52, 15, 12, 15, 0x475569],
      [54, -55, 18, 16, 16, 0x27272a],
      [-26, -24, 14, 15, 14, 0x3f3f46]
    ];

    cityBuildings.forEach(b => {
      this.addBoxObstacle(...b);
      this.addBuildingDetails(
        b[0], b[1], b[2], b[3], b[4], b[5], true
      );
    });

    const containerColors = [
      0xb91c1c,
      0x1d4ed8,
      0xd97706,
      0x047857
    ];

    for (let i = 0; i < 8; i++) {
      const cx = 115 + (i % 2) * 16;
      const cz = -35 + Math.floor(i / 2) * 18;

      this.addBoxObstacle(
        cx,
        cz,
        11,
        4.5,
        5,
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

    villageHouses.forEach(h => {
      this.addBoxObstacle(...h);
      this.addBuildingDetails(
        h[0], h[1], h[2], h[3], h[4], h[5], false
      );
    });

    this.addBoxObstacle(-95, -95, 10, 7, 10, 0x713f12);

    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      const rad = 35 + (i % 4) * 28;

      const px = Math.cos(angle) * rad;
      const pz = Math.sin(angle) * rad;

      if (Math.abs(px) < 10 || Math.abs(pz) < 10) continue;

      if (i % 3 === 0) {
        this.addBoxObstacle(
          px, pz, 4.2, 1.3, 1.1, 0x9ca3af
        );
      } else if (i % 3 === 1) {
        this.addBoxObstacle(
          px, pz, 2.2, 2.0, 2.2, 0xb45309
        );
      } else {
        this.addBoxObstacle(
          px, pz, 2.4, 1.6, 4.6, 0x374151
        );
      }
    }

    // Street lights
    const poleMat = new THREE.MeshStandardMaterial({
      color: 0x71717a,
      metalness: 0.7,
      roughness: 0.4
    });

    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xffdf80,
      emissive: 0xffb52e,
      emissiveIntensity: 1.1
    });

    for (let z = -140; z <= 140; z += 35) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.22, 8, 8),
        poleMat
      );

      pole.position.set(7.5, 4, z);

      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.12, 0.12),
        poleMat
      );

      arm.position.set(7, 7.8, z);

      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 10, 10),
        bulbMat
      );

      bulb.position.set(6.5, 7.7, z);

      if (this.quality !== 'low') {
        pole.castShadow = true;
        arm.castShadow = true;
      }

      this.scene.add(pole, arm, bulb);
    }
  }

  // ==========================================
  // TREES
  // ==========================================

  buildFoliageInstanced() {
    const treeCount = this.quality === 'low' ? 55 :
      this.quality === 'high' ? 180 : 120;

    const trunkGeo = new THREE.CylinderGeometry(
      0.3, 0.48, 4.5, 7
    );

    // Rounded foliage instead of simple cones
    const leavesGeo = new THREE.IcosahedronGeometry(2.5, 1);

    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x65452b,
      roughness: 1
    });

    const leavesMat = new THREE.MeshStandardMaterial({
      color: 0x286b38,
      roughness: 0.95
    });

    const upperLeavesMat = new THREE.MeshStandardMaterial({
      color: 0x438b46,
      roughness: 0.95
    });

    const trunks = new THREE.InstancedMesh(
      trunkGeo, trunkMat, treeCount
    );

    const lowerLeaves = new THREE.InstancedMesh(
      leavesGeo, leavesMat, treeCount
    );

    const middleLeaves = new THREE.InstancedMesh(
      leavesGeo, leavesMat, treeCount
    );

    const upperLeaves = new THREE.InstancedMesh(
      leavesGeo, upperLeavesMat, treeCount
    );

    const dummy = new THREE.Object3D();
    let idx = 0;

    for (let i = 0; i < treeCount * 3 && idx < treeCount; i++) {
      const x = (
        Math.sin(i * 19.3) * 0.5 +
        Math.cos(i * 7.1) * 0.5
      ) * 175;

      const z = (
        Math.cos(i * 13.7) * 0.5 +
        Math.sin(i * 11.3) * 0.5
      ) * 175;

      if (Math.abs(x) < 12 || Math.abs(z) < 12) continue;
      if (Math.hypot(x, z) > this.islandRadius - 25) continue;

      const y = this.getTerrainHeight(x, z);
      const scale = 0.85 + (i % 5) * 0.15;

      dummy.position.set(x, y + 2.25 * scale, z);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();

      trunks.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, y + 5.0 * scale, z);
      dummy.rotation.set(0, i * 0.9, 0);
      dummy.scale.set(
        1.15 * scale,
        0.95 * scale,
        1.05 * scale
      );
      dummy.updateMatrix();

      lowerLeaves.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(
        x + Math.sin(i) * 0.45,
        y + 6.7 * scale,
        z + Math.cos(i) * 0.35
      );

      dummy.scale.setScalar(0.78 * scale);
      dummy.updateMatrix();

      middleLeaves.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(
        x - Math.sin(i * 0.6) * 0.3,
        y + 8.1 * scale,
        z - Math.cos(i * 0.6) * 0.3
      );

      dummy.scale.setScalar(0.58 * scale);
      dummy.updateMatrix();

      upperLeaves.setMatrixAt(idx, dummy.matrix);

      idx++;
    }

    trunks.count = idx;
    lowerLeaves.count = idx;
    middleLeaves.count = idx;
    upperLeaves.count = idx;

    trunks.instanceMatrix.needsUpdate = true;
    lowerLeaves.instanceMatrix.needsUpdate = true;
    middleLeaves.instanceMatrix.needsUpdate = true;
    upperLeaves.instanceMatrix.needsUpdate = true;

    if (this.quality !== 'low') {
      trunks.castShadow = true;
      lowerLeaves.castShadow = true;
      middleLeaves.castShadow = true;
      upperLeaves.castShadow = true;
    }

    trunks.receiveShadow = true;

    this.scene.add(
      trunks,
      lowerLeaves,
      middleLeaves,
      upperLeaves
    );
  }

  // ==========================================
  // ROCKS
  // ==========================================

  buildNaturalDetails() {
    const rockCount = this.quality === 'low' ? 35 :
      this.quality === 'high' ? 95 : 65;

    const rockGeo = new THREE.DodecahedronGeometry(1, 1);

    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x77766f,
      roughness: 1,
      flatShading: true
    });

    const rocks = new THREE.InstancedMesh(
      rockGeo,
      rockMat,
      rockCount
    );

    const dummy = new THREE.Object3D();
    const rockColors = [
      new THREE.Color(0x77766f),
      new THREE.Color(0x89867d),
      new THREE.Color(0x625f59),
      new THREE.Color(0x9b9487)
    ];

    let idx = 0;

    for (let i = 0; i < rockCount * 4 && idx < rockCount; i++) {
      const angle = i * 2.399;
      const radius = 25 + ((i * 37) % 165);

      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      if (Math.hypot(x, z) > this.islandRadius - 30) continue;
      if (Math.abs(x) < 12 || Math.abs(z) < 12) continue;

      // Keep the main city area clear
      if (x > 12 && x < 68 && z < -10 && z > -65) continue;

      // Keep the container area clear
      if (x > 105 && x < 150 && z > -45 && z < 45) continue;

      const scaleX = 0.7 + (i % 4) * 0.28;
      const scaleY = 0.5 + (i % 3) * 0.22;
      const scaleZ = 0.7 + (i % 5) * 0.2;

      const y = this.getTerrainHeight(x, z);

      dummy.position.set(
        x,
        y + scaleY * 0.55,
        z
      );

      dummy.rotation.set(
        i * 0.31,
        i * 0.73,
        i * 0.19
      );

      dummy.scale.set(scaleX, scaleY, scaleZ);
      dummy.updateMatrix();

      rocks.setMatrixAt(idx, dummy.matrix);
      rocks.setColorAt(idx, rockColors[i % rockColors.length]);

      idx++;
    }

    rocks.count = idx;
    rocks.instanceMatrix.needsUpdate = true;

    if (rocks.instanceColor) {
      rocks.instanceColor.needsUpdate = true;
    }

    if (this.quality !== 'low') {
      rocks.castShadow = true;
    }

    rocks.receiveShadow = true;

    this.scene.add(rocks);
  }

  // ==========================================
  // SMALL GROUND VEGETATION
  // ==========================================

  buildGroundDetails() {
    const grassCount = this.quality === 'low' ? 180 :
      this.quality === 'high' ? 650 : 380;

    const grassGeo = new THREE.ConeGeometry(0.16, 0.75, 4);

    const grassMat = new THREE.MeshStandardMaterial({
      color: 0x638e3e,
      roughness: 1
    });

    const grass = new THREE.InstancedMesh(
      grassGeo,
      grassMat,
      grassCount
    );

    const dummy = new THREE.Object3D();
    let idx = 0;

    for (let i = 0; i < grassCount * 4 && idx < grassCount; i++) {
      const x = Math.sin(i * 12.9898) * 155;
      const z = Math.cos(i * 7.233) * 155;

      if (Math.hypot(x, z) > this.islandRadius - 32) continue;
      if (Math.abs(x) < 13 || Math.abs(z) < 13) continue;

      // Avoid the central city and container yard
      if (x > 10 && x < 70 && z < -8 && z > -68) continue;
      if (x > 105 && x < 150 && z > -45 && z < 45) continue;

      const y = this.getTerrainHeight(x, z);

      if (y > 7) continue;

      const scale = 0.55 + (i % 5) * 0.15;

      dummy.position.set(
        x,
        y + 0.3 * scale,
        z
      );

      dummy.rotation.set(
        0,
        i * 1.7,
        (i % 3 - 1) * 0.12
      );

      dummy.scale.set(
        scale,
        scale,
        scale
      );

      dummy.updateMatrix();
      grass.setMatrixAt(idx, dummy.matrix);

      idx++;
    }

    grass.count = idx;
    grass.instanceMatrix.needsUpdate = true;

    this.scene.add(grass);
  }

  // ==========================================
  // COLLISION RESOLUTION
  // ==========================================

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

        const minPen = Math.min(
          penLeft,
          penRight,
          penTop,
          penBottom
        );

        if (minPen === penLeft) {
          pos.x = c.minX - radius;
        } else if (minPen === penRight) {
          pos.x = c.maxX + radius;
        } else if (minPen === penTop) {
          pos.z = c.minZ - radius;
        } else {
          pos.z = c.maxZ + radius;
        }
      }
    }
  }

  // ==========================================
  // RAY BLOCKING
  // ==========================================

  checkRayBlocked(origin, target) {
    const dir = new THREE.Vector3().subVectors(
      target,
      origin
    );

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
