
import * as THREE from 'three';

export class IslandWorld {
  constructor(scene, quality = 'medium') {
    this.scene = scene;
    this.quality = quality;
    this.colliders = [];
    this.islandRadius = 1050;
    this.dummy = new THREE.Object3D();

    this.setupLighting();
    this.buildTerrainAndWater();
    this.buildRoadsAndBridges();
    this.buildZones();
    this.buildFoliageInstanced();
    this.buildNaturalDetails();
    this.buildGroundDetails();
  }

  setupLighting() {
    this.scene.background = new THREE.Color(0x87b9d6);
    this.scene.fog = new THREE.Fog(0x9bbfd1, 350, 2300);

    const hemi = new THREE.HemisphereLight(0xd9edff, 0x596044, 2.0);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffedcf, 2.4);
    sun.position.set(420, 650, 300);
    sun.castShadow = this.quality !== 'low';

    if (sun.castShadow) {
      const shadowSize = this.quality === 'high' ? 4096 : 2048;
      sun.shadow.mapSize.set(shadowSize, shadowSize);
      sun.shadow.camera.left = -500;
      sun.shadow.camera.right = 500;
      sun.shadow.camera.top = 500;
      sun.shadow.camera.bottom = -500;
      sun.shadow.camera.near = 1;
      sun.shadow.camera.far = 1400;
      sun.shadow.bias = -0.0003;
    }

    this.scene.add(sun);

    const fill = new THREE.DirectionalLight(0x8bbcff, 0.65);
    fill.position.set(-350, 180, -250);
    this.scene.add(fill);
  }

  smooth(a, b, x) {
    const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }

  gauss(x, z, cx, cz, sx, sz, height) {
    const dx = (x - cx) / sx;
    const dz = (z - cz) / sz;
    return height * Math.exp(-(dx * dx + dz * dz));
  }

  getTerrainHeight(x, z) {
    const distance = Math.sqrt(x * x + z * z);

    if (distance >= this.islandRadius) return -3;

    const edge = this.smooth(
      this.islandRadius - 115,
      this.islandRadius - 5,
      distance
    );

    let h = 0;

    h += Math.sin(x * 0.006) * 7;
    h += Math.cos(z * 0.007) * 6;
    h += Math.sin((x + z) * 0.012) * 3.5;
    h += Math.cos((x - z) * 0.017) * 2.2;

    h += this.gauss(x, z, 350, 220, 230, 190, 28);
    h += this.gauss(x, z, -350, 300, 210, 250, 24);
    h += this.gauss(x, z, 420, -390, 230, 220, 32);
    h += this.gauss(x, z, -420, -350, 240, 210, 26);
    h += this.gauss(x, z, 20, 550, 250, 180, 20);
    h += this.gauss(x, z, -40, -570, 260, 190, 24);

    h += this.gauss(x, z, -450, -780, 170, 220, 115);
    h += this.gauss(x, z, -200, -850, 150, 190, 145);
    h += this.gauss(x, z, 80, -790, 180, 210, 105);
    h += this.gauss(x, z, 350, -750, 170, 220, 125);

    h += this.gauss(x, z, 760, -350, 190, 170, 125);
    h += this.gauss(x, z, 820, -70, 170, 190, 150);
    h += this.gauss(x, z, 760, 250, 190, 190, 115);
    h += this.gauss(x, z, 700, 520, 180, 190, 95);

    h += this.gauss(x, z, -780, -300, 180, 210, 120);
    h += this.gauss(x, z, -820, 20, 160, 180, 155);
    h += this.gauss(x, z, -760, 350, 200, 200, 110);

    h += this.gauss(x, z, -350, 800, 180, 180, 120);
    h += this.gauss(x, z, -40, 850, 170, 190, 150);
    h += this.gauss(x, z, 280, 800, 180, 180, 115);
    h += this.gauss(x, z, 550, 700, 180, 170, 90);

    const northRidge = Math.exp(
      -Math.pow((z + 820 + Math.sin(x * 0.006) * 65) / 125, 2)
    );

    const westRidge = Math.exp(
      -Math.pow((x + 820 + Math.sin(z * 0.006) * 55) / 125, 2)
    );

    const eastRidge = Math.exp(
      -Math.pow((x - 820 + Math.sin(z * 0.007) * 55) / 125, 2)
    );

    h += northRidge * 42;
    h += westRidge * 38;
    h += eastRidge * 40;

    h -= this.gauss(x, z, 0, -550, 260, 150, 20);
    h -= this.gauss(x, z, 520, 20, 180, 260, 17);
    h -= this.gauss(x, z, -500, 500, 230, 180, 18);

    h *= 1 - this.smooth(0, 190, distance) * 0.18;
    h = THREE.MathUtils.lerp(h, -2.5, edge);

    return Math.max(-2.5, h);
  }

  buildTerrainAndWater() {
    const waterGeo = new THREE.PlaneGeometry(3200, 3200);

    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x287fa4,
      roughness: 0.28,
      metalness: 0.12,
      transparent: true,
      opacity: 0.94
    });

    const water = new THREE.Mesh(waterGeo, waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = -3.4;
    water.receiveShadow = true;
    this.scene.add(water);

    const segments =
      this.quality === 'low' ? 180 :
      this.quality === 'high' ? 420 : 280;

    const terrainGeo = new THREE.PlaneGeometry(
      2100,
      2100,
      segments,
      segments
    );

    terrainGeo.rotateX(-Math.PI / 2);

    const positions = terrainGeo.attributes.position;
    const colors = [];

    const grass = new THREE.Color(0x648b42);
    const lightGrass = new THREE.Color(0x83a653);
    const sand = new THREE.Color(0xd5c18b);
    const rock = new THREE.Color(0x777b78);
    const snow = new THREE.Color(0xc6d0d2);

    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i);
      const h = this.getTerrainHeight(x, z);

      positions.setY(i, h);

      const distance = Math.sqrt(x * x + z * z);
      const color = new THREE.Color();

      if (distance > this.islandRadius - 95) {
        color.copy(sand);
      } else if (h > 100) {
        color.copy(snow);
        color.lerp(rock, this.smooth(100, 180, h) * 0.65);
      } else if (h > 48) {
        color.copy(rock);
        color.lerp(lightGrass, 0.22);
      } else {
        color.copy(grass);
        const variation = Math.sin(x * 0.035) * Math.cos(z * 0.035);
        color.lerp(
          lightGrass,
          THREE.MathUtils.clamp(variation * 0.2 + 0.2, 0, 0.4)
        );
      }

      colors.push(color.r, color.g, color.b);
    }

    terrainGeo.setAttribute(
      'color',
      new THREE.Float32BufferAttribute(colors, 3)
    );

    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0,
      flatShading: false
    });

    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.receiveShadow = true;
    terrain.castShadow = false;
    this.scene.add(terrain);

    const shoreGeo = new THREE.RingGeometry(
      this.islandRadius - 8,
      this.islandRadius + 75,
      160
    );

    const shoreMat = new THREE.MeshStandardMaterial({
      color: 0xd1bd88,
      roughness: 1,
      side: THREE.DoubleSide
    });

    const shore = new THREE.Mesh(shoreGeo, shoreMat);
    shore.rotation.x = -Math.PI / 2;
    shore.position.y = -2.65;
    this.scene.add(shore);
  }

  // يحسب ارتفاع الأرض تحت كامل مساحة المبنى، وليس مركزه فقط.
  getFootprintHeights(x, z, width, depth, rotation = 0) {
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);

    const samples = [
      [-0.5, -0.5],
      [0, -0.5],
      [0.5, -0.5],
      [-0.5, 0],
      [0, 0],
      [0.5, 0],
      [-0.5, 0.5],
      [0, 0.5],
      [0.5, 0.5]
    ];

    let min = Infinity;
    let max = -Infinity;

    for (const [sx, sz] of samples) {
      const localX = sx * width;
      const localZ = sz * depth;

      const worldX = x + localX * cos + localZ * sin;
      const worldZ = z - localX * sin + localZ * cos;

      const height = this.getTerrainHeight(worldX, worldZ);

      min = Math.min(min, height);
      max = Math.max(max, height);
    }

    return { min, max };
  }

  // الطريق مقسم إلى مقاطع قصيرة، وكل مقطع يتبع ارتفاع الأرض تحته.
  addRoad(x, z, width, length, rotation = 0) {
    const step = 5;
    const segments = Math.max(2, Math.ceil(length / step));
    const positions = [];
    const indices = [];

    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);

    for (let i = 0; i <= segments; i++) {
      const along = -length / 2 + (length * i / segments);

      for (let side = 0; side <= 2; side++) {
        const across = -width / 2 + width * side / 2;

        const worldX = x + across * cos + along * sin;
        const worldZ = z - across * sin + along * cos;

        const groundY = this.getTerrainHeight(worldX, worldZ);
        const roadY = groundY + 0.10;

        positions.push(worldX, roadY, worldZ);
      }
    }

    for (let i = 0; i < segments; i++) {
      const a = i * 3;
      const b = a + 3;

      indices.push(
        a, a + 1, b,
        a + 1, b + 1, b,
        a + 1, a + 2, b + 1,
        a + 2, b + 2, b + 1
      );
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3)
    );
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({
      color: 0x34383a,
      roughness: 0.95,
      side: THREE.DoubleSide
    });

    const road = new THREE.Mesh(geometry, material);
    road.receiveShadow = true;
    this.scene.add(road);

    return road;
  }

  addRoadMarkings(x, z, length, rotation = 0) {
    const dashMaterial = new THREE.MeshBasicMaterial({
      color: 0xe7c76b
    });

    for (let along = -length / 2 + 5; along < length / 2; along += 10) {
      const worldX = x + along * Math.sin(rotation);
      const worldZ = z + along * Math.cos(rotation);

      const groundY = this.getTerrainHeight(worldX, worldZ);

      const dash = new THREE.Mesh(
        new THREE.BoxGeometry(0.35, 0.045, 3.2),
        dashMaterial
      );

      dash.position.set(worldX, groundY + 0.17, worldZ);
      dash.rotation.y = rotation;
      this.scene.add(dash);
    }
  }

  buildRoadsAndBridges() {
    this.addRoad(0, 0, 14, 760, 0);
    this.addRoad(0, 0, 14, 760, Math.PI / 2);

    this.addRoad(0, -330, 10, 380, 0);
    this.addRoad(0, 330, 10, 380, 0);
    this.addRoad(-330, 0, 10, 380, Math.PI / 2);
    this.addRoad(330, 0, 10, 380, Math.PI / 2);

    this.addRoad(0, -590, 9, 330, 0);
    this.addRoad(0, 590, 9, 330, 0);
    this.addRoad(-590, 0, 9, 330, Math.PI / 2);
    this.addRoad(590, 0, 9, 330, Math.PI / 2);

    this.addRoadMarkings(0, 0, 760, 0);
    this.addRoadMarkings(0, 0, 760, Math.PI / 2);

    // الجسر مضبوط على ارتفاع الأرض عند موقعه.
    const bridgeGround = this.getTerrainHeight(0, 400);
    const bridgeBase = bridgeGround + 1.0;

    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(18, 1.2, 75),
      new THREE.MeshStandardMaterial({
        color: 0x686b6b,
        roughness: 0.82
      })
    );

    bridge.position.set(0, bridgeBase, 400);
    bridge.castShadow = true;
    bridge.receiveShadow = true;
    this.scene.add(bridge);

    for (const side of [-1, 1]) {
      const barrier = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 2.1, 75),
        new THREE.MeshStandardMaterial({ color: 0x45494b })
      );

      barrier.position.set(side * 9, bridgeBase + 1.55, 400);
      barrier.castShadow = true;
      this.scene.add(barrier);
    }

    // دعامات الجسر.
    for (const z of [370, 400, 430]) {
      const supportHeight = Math.max(
        1,
        bridgeBase - this.getTerrainHeight(0, z)
      );

      const support = new THREE.Mesh(
        new THREE.BoxGeometry(2.5, supportHeight, 2.5),
        new THREE.MeshStandardMaterial({ color: 0x55595a })
      );

      support.position.set(
        0,
        this.getTerrainHeight(0, z) + supportHeight / 2,
        z
      );

      this.scene.add(support);
    }
  }

  addBoxObstacle(
    x,
    z,
    width,
    depth,
    height,
    color = 0x777777,
    options = {}
  ) {
    const rotation = options.rotation || 0;

    const footprint = this.getFootprintHeights(
      x,
      z,
      width,
      depth,
      rotation
    );

    // سطح الأساس أفقي عند أعلى نقطة من مساحة المبنى.
    const baseY = footprint.max + 0.18;

    // قاعدة تغطي اختلاف ارتفاع الأرض أسفل المبنى.
    if (options.foundation !== false) {
      const foundationHeight = Math.max(
        0.35,
        baseY - footprint.min + 0.12
      );

      const foundation = new THREE.Mesh(
        new THREE.BoxGeometry(
          width + 0.8,
          foundationHeight,
          depth + 0.8
        ),
        new THREE.MeshStandardMaterial({
          color: options.foundationColor || 0x55585a,
          roughness: 0.95
        })
      );

      foundation.position.set(
        x,
        baseY - foundationHeight / 2,
        z
      );

      foundation.rotation.y = rotation;
      foundation.castShadow = true;
      foundation.receiveShadow = true;
      this.scene.add(foundation);
    }

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.85,
        metalness: 0.05
      })
    );

    mesh.position.set(x, baseY + height / 2, z);
    mesh.rotation.y = rotation;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    this.scene.add(mesh);

    mesh.userData.baseY = baseY;
    mesh.userData.buildingHeight = height;

    if (options.collide !== false) {
      this.colliders.push({
        minX: x - width / 2,
        maxX: x + width / 2,
        minZ: z - depth / 2,
        maxZ: z + depth / 2,
        height: baseY + height - footprint.min
      });
    }

    return mesh;
  }

  addBuildingDetails(x, z, width, depth, height, baseY = null) {
    if (baseY === null) {
      baseY = this.getFootprintHeights(
        x,
        z,
        width,
        depth
      ).max + 0.18;
    }

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(width + 1, 0.7, depth + 1),
      new THREE.MeshStandardMaterial({ color: 0x34383c })
    );

    roof.position.set(x, baseY + height + 0.35, z);
    roof.castShadow = true;
    this.scene.add(roof);

    const windowMat = new THREE.MeshStandardMaterial({
      color: 0x9bd9e8,
      emissive: 0x234653,
      metalness: 0.45,
      roughness: 0.25
    });

    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 2; i++) {
        const windowMesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 1.8, 0.12),
          windowMat
        );

        windowMesh.position.set(
          x + side * (width / 2 + 0.07),
          baseY + height * 0.58,
          z + (i - 0.5) * depth * 0.38
        );

        windowMesh.rotation.y = Math.PI / 2;
        this.scene.add(windowMesh);
      }
    }

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 2.8, 0.15),
      new THREE.MeshStandardMaterial({ color: 0x493b2d })
    );

    door.position.set(
      x,
      baseY + 1.4,
      z + depth / 2 + 0.08
    );

    this.scene.add(door);
  }

  buildZones() {
    const city = [
      [35, 35, 24, 20, 18],
      [75, 35, 22, 20, 16],
      [115, 35, 26, 22, 20],
      [35, 80, 22, 24, 15],
      [80, 85, 28, 22, 22],
      [130, 85, 24, 22, 17],
      [-35, 35, 22, 20, 17],
      [-75, 35, 24, 22, 19],
      [-115, 35, 22, 20, 15],
      [-40, 85, 24, 20, 18],
      [-90, 90, 25, 22, 20]
    ];

    for (const [x, z, w, d, h] of city) {
      const building = this.addBoxObstacle(
        x, z, w, d, h,
        0x777b80,
        { foundation: true }
      );

      this.addBuildingDetails(
        x, z, w, d, h,
        building.userData.baseY
      );
    }

    const containerColors = [
      0x9b453c,
      0x315b75,
      0x777b45,
      0x9a7840
    ];

    for (let i = 0; i < 16; i++) {
      const x = 300 + (i % 4) * 18;
      const z = -80 + Math.floor(i / 4) * 20;

      this.addBoxObstacle(
        x, z, 15, 7, 6,
        containerColors[i % containerColors.length],
        { foundation: true }
      );
    }

    const settlements = [
      { x: -390, z: 330 },
      { x: 420, z: 350 },
      { x: -390, z: -350 },
      { x: 380, z: -370 }
    ];

    for (const area of settlements) {
      for (let i = 0; i < 7; i++) {
        const x = area.x + (i % 3) * 24 - 24;
        const z = area.z + Math.floor(i / 3) * 25 - 25;
        const w = 13 + (i % 2) * 3;
        const d = 12 + (i % 3);
        const h = 7 + (i % 3) * 2;

        const building = this.addBoxObstacle(
          x, z, w, d, h,
          i % 2 ? 0xb5a080 : 0x92775d,
          { foundation: true }
        );

        this.addBuildingDetails(
          x, z, w, d, h,
          building.userData.baseY
        );
      }
    }

    const towers = [
      [-570, -400],
      [570, -420],
      [-580, 420],
      [580, 430]
    ];

    for (const [x, z] of towers) {
      const tower = this.addBoxObstacle(
        x, z, 9, 9, 30, 0x777b80,
        { foundation: true }
      );

      const top = new THREE.Mesh(
        new THREE.CylinderGeometry(6, 7, 3, 8),
        new THREE.MeshStandardMaterial({ color: 0x393d40 })
      );

      top.position.set(
        x,
        tower.userData.baseY + 31.5,
        z
      );

      this.scene.add(top);
    }

    for (let i = 0; i < 35; i++) {
      const angle = i * 2.399;
      const radius = 470 + (i % 5) * 65;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      const h = this.getTerrainHeight(x, z);

      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(5 + (i % 4) * 2, 0),
        new THREE.MeshStandardMaterial({
          color: 0x777b78,
          roughness: 1
        })
      );

      rock.position.set(x, h + 3, z);
      rock.rotation.set(i * 0.4, i * 0.7, i * 0.2);
      rock.scale.y = 0.7 + (i % 3) * 0.25;
      rock.castShadow = true;
      rock.receiveShadow = true;
      this.scene.add(rock);
    }
  }

  isNearRoad(x, z) {
    return (
      Math.abs(x) < 12 ||
      Math.abs(z) < 12 ||
      (Math.abs(x) < 8 && Math.abs(z) < 760) ||
      (Math.abs(z) < 8 && Math.abs(x) < 760)
    );
  }

  isNearBuildings(x, z) {
    const areas = [
      [80, 60, 190],
      [-390, 330, 95],
      [420, 350, 95],
      [-390, -350, 95],
      [380, -370, 95],
      [320, -40, 100]
    ];

    return areas.some(([cx, cz, radius]) =>
      Math.hypot(x - cx, z - cz) < radius
    );
  }

  buildFoliageInstanced() {
    const count =
      this.quality === 'low' ? 900 :
      this.quality === 'high' ? 3200 : 1900;

    const trunkGeo = new THREE.CylinderGeometry(0.45, 0.7, 5, 6);
    const leafGeo = new THREE.ConeGeometry(3.2, 8, 7);

    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x63452c,
      roughness: 1
    });

    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x376b36,
      roughness: 1
    });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    const leaves = new THREE.InstancedMesh(leafGeo, leafMat, count);

    trunks.castShadow = this.quality !== 'low';
    leaves.castShadow = this.quality !== 'low';
    trunks.receiveShadow = true;
    leaves.receiveShadow = true;

    let placed = 0;
    let attempts = 0;

    while (placed < count && attempts < count * 5) {
      attempts++;

      const angle = Math.random() * Math.PI * 2;
      const radius = 180 + Math.random() * 780;

      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      if (Math.hypot(x, z) > this.islandRadius - 100) continue;
      if (this.isNearRoad(x, z)) continue;
      if (this.isNearBuildings(x, z)) continue;

      const y = this.getTerrainHeight(x, z);
      if (y > 105) continue;

      const scale = 0.75 + Math.random() * 0.9;
      const rotation = Math.random() * Math.PI * 2;

      this.dummy.position.set(x, y + 2.5 * scale, z);
      this.dummy.rotation.set(0, rotation, 0);
      this.dummy.scale.set(scale, scale, scale);
      this.dummy.updateMatrix();
      trunks.setMatrixAt(placed, this.dummy.matrix);

      this.dummy.position.set(x, y + 7 * scale, z);
      this.dummy.rotation.set(0, rotation, 0);
      this.dummy.scale.set(scale, scale, scale);
      this.dummy.updateMatrix();
      leaves.setMatrixAt(placed, this.dummy.matrix);

      placed++;
    }

    trunks.count = placed;
    leaves.count = placed;

    this.scene.add(trunks);
    this.scene.add(leaves);
  }

  buildNaturalDetails() {
    const count =
      this.quality === 'low' ? 280 :
      this.quality === 'high' ? 850 : 520;

    const rockGeo = new THREE.DodecahedronGeometry(1, 0);

    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x777c7b,
      roughness: 1
    });

    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, count);
    rocks.castShadow = this.quality !== 'low';
    rocks.receiveShadow = true;

    let placed = 0;
    let attempts = 0;

    while (placed < count && attempts < count * 5) {
      attempts++;

      const angle = Math.random() * Math.PI * 2;
      const radius = 130 + Math.random() * 830;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      if (radius > this.islandRadius - 90) continue;
      if (this.isNearRoad(x, z)) continue;

      const y = this.getTerrainHeight(x, z);
      const scale = 1 + Math.random() * 5;

      this.dummy.position.set(x, y + scale * 0.35, z);
      this.dummy.rotation.set(
        Math.random() * 0.6,
        Math.random() * Math.PI,
        Math.random() * 0.6
      );

      this.dummy.scale.set(
        scale * (0.8 + Math.random() * 0.6),
        scale * 0.6,
        scale * (0.8 + Math.random() * 0.6)
      );

      this.dummy.updateMatrix();
      rocks.setMatrixAt(placed, this.dummy.matrix);
      placed++;
    }

    rocks.count = placed;
    this.scene.add(rocks);
  }

  buildGroundDetails() {
    const count =
      this.quality === 'low' ? 700 :
      this.quality === 'high' ? 2200 : 1300;

    const grassGeo = new THREE.ConeGeometry(0.18, 0.9, 3);

    const grassMat = new THREE.MeshStandardMaterial({
      color: 0x9aaa56,
      roughness: 1
    });

    const grass = new THREE.InstancedMesh(grassGeo, grassMat, count);
    grass.castShadow = false;

    let placed = 0;
    let attempts = 0;

    while (placed < count && attempts < count * 5) {
      attempts++;

      const angle = Math.random() * Math.PI * 2;
      const radius = 30 + Math.random() * 950;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      if (radius > this.islandRadius - 100) continue;
      if (this.isNearRoad(x, z)) continue;
      if (this.isNearBuildings(x, z)) continue;

      const y = this.getTerrainHeight(x, z);
      if (y > 110) continue;

      this.dummy.position.set(x, y + 0.35, z);
      this.dummy.rotation.set(0, Math.random() * Math.PI, 0);
      this.dummy.scale.setScalar(0.5 + Math.random() * 1.4);
      this.dummy.updateMatrix();

      grass.setMatrixAt(placed, this.dummy.matrix);
      placed++;
    }

    grass.count = placed;
    this.scene.add(grass);
  }

  resolveCollisions(pos, radius = 0.5) {
    const distance = Math.sqrt(pos.x * pos.x + pos.z * pos.z);
    const maxRadius = this.islandRadius - 8 - radius;

    if (distance > maxRadius) {
      const factor = maxRadius / distance;
      pos.x *= factor;
      pos.z *= factor;
    }

    for (const c of this.colliders) {
      const closestX = THREE.MathUtils.clamp(pos.x, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(pos.z, c.minZ, c.maxZ);

      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);

        if (dist > 0.0001) {
          const push = radius - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        } else {
          const left = Math.abs(pos.x - c.minX);
          const right = Math.abs(c.maxX - pos.x);
          const top = Math.abs(pos.z - c.minZ);
          const bottom = Math.abs(c.maxZ - pos.z);
          const min = Math.min(left, right, top, bottom);

          if (min === left) pos.x = c.minX - radius;
          else if (min === right) pos.x = c.maxX + radius;
          else if (min === top) pos.z = c.minZ - radius;
          else pos.z = c.maxZ + radius;
        }
      }
    }

    return pos;
  }

  checkRayBlocked(origin, target) {
    const dx = target.x - origin.x;
    const dy = target.y - origin.y;
    const dz = target.z - origin.z;

    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const steps = Math.max(2, Math.ceil(distance / 4));

    for (let i = 1; i < steps; i++) {
      const t = i / steps;

      const x = origin.x + dx * t;
      const y = origin.y + dy * t;
      const z = origin.z + dz * t;

      for (const c of this.colliders) {
        if (
          x >= c.minX &&
          x <= c.maxX &&
          z >= c.minZ &&
          z <= c.maxZ
        ) {
          const ground = this.getTerrainHeight(x, z);

          if (y <= ground + c.height) return true;
        }
      }
    }

    return false;
  }
}
