
import * as THREE from 'three';

export class IslandWorld {
  constructor(scene, quality = 'medium') {
    this.scene = scene;
    this.quality = quality;
    this.colliders = [];
    this.islandRadius = 1050;
    this.dummy = new THREE.Object3D();

    // مولّد عشوائي ثابت حتى لا تتغير مواقع المباني بكل تشغيل.
    this.randomSeed = 82731;

    this.setupLighting();
    this.buildTerrainAndWater();
    this.buildRoadsAndBridges();
    this.buildZones();
    this.buildFoliageInstanced();
    this.buildNaturalDetails();
    this.buildGroundDetails();
  }

  random() {
    this.randomSeed = (this.randomSeed * 16807) % 2147483647;
    return (this.randomSeed - 1) / 2147483646;
  }

  randomRange(min, max) {
    return min + this.random() * (max - min);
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

  setupLighting() {
    this.scene.background = new THREE.Color(0x87b9d6);
    this.scene.fog = new THREE.Fog(0x9bbfd1, 350, 2300);

    this.scene.add(
      new THREE.HemisphereLight(0xd9edff, 0x596044, 2.0)
    );

    const sun = new THREE.DirectionalLight(0xffedcf, 2.4);
    sun.position.set(420, 650, 300);
    sun.castShadow = this.quality !== 'low';

    if (sun.castShadow) {
      const size = this.quality === 'high' ? 4096 : 2048;
      sun.shadow.mapSize.set(size, size);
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

    const north = Math.exp(
      -Math.pow((z + 820 + Math.sin(x * 0.006) * 65) / 125, 2)
    );
    const west = Math.exp(
      -Math.pow((x + 820 + Math.sin(z * 0.006) * 55) / 125, 2)
    );
    const east = Math.exp(
      -Math.pow((x - 820 + Math.sin(z * 0.007) * 55) / 125, 2)
    );

    h += north * 42;
    h += west * 38;
    h += east * 40;

    h -= this.gauss(x, z, 0, -550, 260, 150, 20);
    h -= this.gauss(x, z, 520, 20, 180, 260, 17);
    h -= this.gauss(x, z, -500, 500, 230, 180, 18);

    h *= 1 - this.smooth(0, 190, distance) * 0.18;
    h = THREE.MathUtils.lerp(h, -2.5, edge);

    return Math.max(-2.5, h);
  }

  buildTerrainAndWater() {
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(3200, 3200),
      new THREE.MeshStandardMaterial({
        color: 0x287fa4,
        roughness: 0.28,
        metalness: 0.12,
        transparent: true,
        opacity: 0.94
      })
    );

    water.rotation.x = -Math.PI / 2;
    water.position.y = -3.4;
    water.receiveShadow = true;
    this.scene.add(water);

    const segments =
      this.quality === 'low' ? 180 :
      this.quality === 'high' ? 420 : 280;

    const geometry = new THREE.PlaneGeometry(
      2100, 2100, segments, segments
    );

    geometry.rotateX(-Math.PI / 2);

    const positions = geometry.attributes.position;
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

      const distance = Math.hypot(x, z);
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

    geometry.setAttribute(
      'color',
      new THREE.Float32BufferAttribute(colors, 3)
    );

    geometry.computeVertexNormals();

    const terrain = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.94,
        flatShading: false
      })
    );

    terrain.receiveShadow = true;
    this.scene.add(terrain);

    const shore = new THREE.Mesh(
      new THREE.RingGeometry(
        this.islandRadius - 8,
        this.islandRadius + 75,
        160
      ),
      new THREE.MeshStandardMaterial({
        color: 0xd1bd88,
        roughness: 1,
        side: THREE.DoubleSide
      })
    );

    shore.rotation.x = -Math.PI / 2;
    shore.position.y = -2.65;
    this.scene.add(shore);
  }

  getFootprintHeights(x, z, width, depth, rotation = 0) {
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);

    const samples = [
      [-0.5, -0.5], [0, -0.5], [0.5, -0.5],
      [-0.5, 0], [0, 0], [0.5, 0],
      [-0.5, 0.5], [0, 0.5], [0.5, 0.5]
    ];

    let min = Infinity;
    let max = -Infinity;

    for (const [sx, sz] of samples) {
      const lx = sx * width;
      const lz = sz * depth;
      const wx = x + lx * cos + lz * sin;
      const wz = z - lx * sin + lz * cos;
      const h = this.getTerrainHeight(wx, wz);

      min = Math.min(min, h);
      max = Math.max(max, h);
    }

    return { min, max };
  }

  addRoad(x, z, width, length, rotation = 0) {
    const segments = Math.max(2, Math.ceil(length / 3));
    const positions = [];
    const indices = [];

    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);

    for (let i = 0; i <= segments; i++) {
      const along = -length / 2 + length * i / segments;

      for (let side = 0; side <= 2; side++) {
        const across = -width / 2 + width * side / 2;
        const wx = x + across * cos + along * sin;
        const wz = z - across * sin + along * cos;

        positions.push(wx, this.getTerrainHeight(wx, wz) + 0.105, wz);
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

    const road = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color: 0x34383a,
        roughness: 0.95,
        side: THREE.DoubleSide
      })
    );

    road.receiveShadow = true;
    this.scene.add(road);
    return road;
  }

  addRoadMarkings(x, z, length, rotation = 0) {
    const positions = [];
    const indices = [];

    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);

    const dashLength = 3.2;
    const dashWidth = 0.34;
    const spacing = 10;

    const addVertex = (along, across) => {
      const wx = x + across * cos + along * sin;
      const wz = z - across * sin + along * cos;

      // ارتفاع الخط قريب جداً من سطح الطريق لتجنب الطيران.
      const y = this.getTerrainHeight(wx, wz) + 0.108;

      positions.push(wx, y, wz);
    };

    for (
      let along = -length / 2 + 5;
      along < length / 2 - 2;
      along += spacing
    ) {
      const start = positions.length / 3;

      addVertex(along, -dashWidth / 2);
      addVertex(along, dashWidth / 2);
      addVertex(along + dashLength, -dashWidth / 2);
      addVertex(along + dashLength, dashWidth / 2);

      indices.push(
        start, start + 2, start + 1,
        start + 1, start + 2, start + 3
      );
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3)
    );
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const markings = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({
        color: 0xe7c76b,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      })
    );

    this.scene.add(markings);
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
      this.scene.add(barrier);
    }

    for (const z of [370, 400, 430]) {
      const ground = this.getTerrainHeight(0, z);
      const height = Math.max(1, bridgeBase - ground);

      const support = new THREE.Mesh(
        new THREE.BoxGeometry(2.5, height, 2.5),
        new THREE.MeshStandardMaterial({ color: 0x55595a })
      );

      support.position.set(0, ground + height / 2, z);
      this.scene.add(support);
    }
  }

  addBoxObstacle(
    x, z, width, depth, height,
    color = 0x777777,
    options = {}
  ) {
    const rotation = options.rotation || 0;
    const footprint = this.getFootprintHeights(
      x, z, width, depth, rotation
    );

    const baseY = footprint.max + 0.18;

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
      const halfX =
        Math.abs(Math.cos(rotation)) * width / 2 +
        Math.abs(Math.sin(rotation)) * depth / 2;

      const halfZ =
        Math.abs(Math.sin(rotation)) * width / 2 +
        Math.abs(Math.cos(rotation)) * depth / 2;

      this.colliders.push({
        minX: x - halfX,
        maxX: x + halfX,
        minZ: z - halfZ,
        maxZ: z + halfZ,
        height: baseY + height - footprint.min
      });
    }

    return mesh;
  }

  createBuildingPart(
    x, y, z,
    width, height, depth,
    color,
    material = null,
    rotation = 0
  ) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material || new THREE.MeshStandardMaterial({
        color,
        roughness: 0.78
      })
    );

    mesh.position.set(x, y, z);
    mesh.rotation.y = rotation;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    return mesh;
  }

  addWindow(x, y, z, width, height, rotation = 0) {
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x34383b,
      roughness: 0.75
    });

    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x8ed5e7,
      emissive: 0x183b49,
      metalness: 0.45,
      roughness: 0.22
    });

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.28, height + 0.28, 0.2),
      frameMat
    );

    frame.position.set(x, y, z);
    frame.rotation.y = rotation;
    this.scene.add(frame);

    // إزاحة الزجاج باتجاه الخارج حسب اتجاه الواجهة.
    const offset = 0.13;
    const normalX = Math.sin(rotation) * offset;
    const normalZ = Math.cos(rotation) * offset;

    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, 0.22),
      glassMat
    );

    glass.position.set(
      x + normalX,
      y,
      z + normalZ
    );

    glass.rotation.y = rotation;
    this.scene.add(glass);

    const sill = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.45, 0.16, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x55595a })
    );

    sill.position.set(
      x + Math.sin(rotation) * 0.2,
      y - height / 2 - 0.12,
      z + Math.cos(rotation) * 0.2
    );

    sill.rotation.y = rotation;
    this.scene.add(sill);
  }

  addBuildingDetails(x, z, width, depth, height, baseY = null) {
    if (baseY === null) {
      baseY = this.getFootprintHeights(x, z, width, depth).max + 0.18;
    }

    const seed = Math.abs(Math.floor(x * 13 + z * 7));
    const style = seed % 4;

    const trimColors = [
      0xd6c4a0,
      0xc2c6c8,
      0xb78c63,
      0xd5d0c4
    ];

    const trimColor = trimColors[style];

    const trimMat = new THREE.MeshStandardMaterial({
      color: trimColor,
      roughness: 0.78
    });

    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x34383b,
      roughness: 0.85
    });

    const frontZ = z + depth / 2;
    const floors = Math.max(1, Math.floor(height / 5));
    const windowRows = Math.min(4, floors);

    // أعمدة الزوايا.
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        this.createBuildingPart(
          x + sx * (width / 2 - 0.25),
          baseY + height / 2,
          z + sz * (depth / 2 - 0.25),
          0.5,
          height + 0.1,
          0.5,
          trimColor,
          trimMat
        );
      }
    }

    // أحزمة تفصل الطوابق.
    for (let level = 1; level < floors; level++) {
      const y = baseY + level * 5;

      this.createBuildingPart(
        x, y, z,
        width + 0.5, 0.2, depth + 0.5,
        trimColor,
        trimMat
      );
    }

    // النوافذ الأمامية والخلفية.
    for (let row = 0; row < windowRows; row++) {
      const y = baseY + 3.1 + row * 4.2;
      if (y + 1.2 > baseY + height - 0.4) continue;

      const columns = Math.max(1, Math.floor(width / 5));

      for (let col = 0; col < columns; col++) {
        const px = x - width / 2 + (col + 0.5) * width / columns;
        const windowWidth = Math.min(1.8, width / columns * 0.5);

        // نترك مساحة للباب في الطابق الأرضي.
        if (row === 0 && Math.abs(px - x) < 2.0) continue;

        this.addWindow(
          px, y, frontZ + 0.12,
          windowWidth, 2.0, 0
        );

        this.addWindow(
          px, y, z - depth / 2 - 0.12,
          windowWidth, 2.0, Math.PI
        );
      }
    }

    // نوافذ الجوانب.
    for (let row = 0; row < windowRows; row++) {
      const y = baseY + 3.1 + row * 4.2;
      if (y + 1.2 > baseY + height - 0.4) continue;

      for (const side of [-1, 1]) {
        for (let i = 0; i < 2; i++) {
          const pz = z + (i - 0.5) * depth * 0.42;

          this.addWindow(
            x + side * (width / 2 + 0.12),
            y,
            pz,
            1.4,
            2.0,
            side === 1 ? Math.PI / 2 : -Math.PI / 2
          );
        }
      }
    }

    // المدخل: الباب أولاً، ثم الإطار على جانبيه.
    const doorWidth = Math.min(2.2, width * 0.22);
    const doorHeight = Math.min(3.1, height * 0.55);
    const doorZ = frontZ + 0.2;

    this.createBuildingPart(
      x,
      baseY + doorHeight / 2,
      doorZ,
      doorWidth,
      doorHeight,
      0.2,
      0x493b2d,
      darkMat
    );

    // إطار جانبي للباب.
    for (const side of [-1, 1]) {
      this.createBuildingPart(
        x + side * (doorWidth / 2 + 0.16),
        baseY + doorHeight / 2,
        doorZ - 0.04,
        0.22,
        doorHeight + 0.18,
        0.28,
        trimColor,
        trimMat
      );
    }

    // عتبة فوق الباب.
    this.createBuildingPart(
      x,
      baseY + doorHeight + 0.12,
      doorZ - 0.04,
      doorWidth + 0.55,
      0.25,
      0.3,
      trimColor,
      trimMat
    );

    // مقبض الباب.
    this.createBuildingPart(
      x + doorWidth * 0.32,
      baseY + 1.35,
      doorZ + 0.13,
      0.1,
      0.28,
      0.08,
      0xd4b46d
    );

    // مظلة فوق المدخل.
    this.createBuildingPart(
      x,
      baseY + doorHeight + 0.48,
      frontZ + 0.85,
      Math.min(width * 0.65, 5),
      0.25,
      1.5,
      0x34383b,
      darkMat
    );

    // الدرج: أعلى درجة عند الباب، وأخفض درجة في الخارج.
    const stairWidth = Math.min(3.6, width * 0.55);
    const stepCount = 3;
    const stepHeight = 0.18;
    const stepDepth = 0.48;

    for (let i = 0; i < stepCount; i++) {
      const level = stepCount - 1 - i;

      this.createBuildingPart(
        x,
        baseY + stepHeight * (level + 0.5),
        frontZ + 0.45 + i * stepDepth,
        stairWidth,
        stepHeight * (level + 1),
        stepDepth,
        0x777b7d
      );
    }

    // أرضية صغيرة أمام الدرج.
    this.createBuildingPart(
      x,
      baseY + 0.08,
      frontZ + 2.0,
      stairWidth + 0.4,
      0.16,
      0.6,
      0x666a6c
    );

    // السطح.
    const roofY = baseY + height + 0.22;

    this.createBuildingPart(
      x, roofY, z,
      width + 0.8, 0.4, depth + 0.8,
      0x34383c,
      darkMat
    );

    // سور السطح.
    const parapetHeight = 0.8;

    this.createBuildingPart(
      x,
      roofY + 0.55,
      z + depth / 2,
      width + 0.8,
      parapetHeight,
      0.3,
      trimColor,
      trimMat
    );

    this.createBuildingPart(
      x,
      roofY + 0.55,
      z - depth / 2,
      width + 0.8,
      parapetHeight,
      0.3,
      trimColor,
      trimMat
    );

    this.createBuildingPart(
      x + width / 2,
      roofY + 0.55,
      z,
      0.3,
      parapetHeight,
      depth + 0.8,
      trimColor,
      trimMat
    );

    this.createBuildingPart(
      x - width / 2,
      roofY + 0.55,
      z,
      0.3,
      parapetHeight,
      depth + 0.8,
      trimColor,
      trimMat
    );

    // تفاصيل سطح مختلفة حسب نوع المبنى.
    if (style === 0 || style === 2) {
      this.createBuildingPart(
        x,
        roofY + 1.35,
        z,
        width * 0.3,
        1.3,
        depth * 0.3,
        0x777b80
      );
    }

    if (style === 1) {
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.1, 2.2, 12),
        new THREE.MeshStandardMaterial({ color: 0x526b78 })
      );

      tank.position.set(
        x + width * 0.2,
        roofY + 1.5,
        z
      );

      tank.castShadow = true;
      this.scene.add(tank);
    }

    // شرفة للمباني الكبيرة.
    if (width > 20 && height > 15) {
      const balconyY = baseY + height * 0.55;

      this.createBuildingPart(
        x,
        balconyY - 1.0,
        frontZ + 0.9,
        width * 0.55,
        0.22,
        1.7,
        0x777b80
      );

      this.createBuildingPart(
        x,
        balconyY - 0.35,
        frontZ + 1.65,
        width * 0.55,
        0.12,
        0.12,
        0x45494b
      );

      for (let i = -2; i <= 2; i++) {
        this.createBuildingPart(
          x + i * 1.5,
          balconyY - 0.65,
          frontZ + 1.65,
          0.1,
          0.8,
          0.1,
          0x45494b
        );
      }
    }
  }

  isNearRoad(x, z, extra = 0) {
    return (
      Math.abs(x) < 14 + extra ||
      Math.abs(z) < 14 + extra ||
      (Math.abs(x) < 10 + extra && Math.abs(z) < 760) ||
      (Math.abs(z) < 10 + extra && Math.abs(x) < 760)
    );
  }

  isNearBuildings(x, z, extra = 0) {
    return this.buildingLocations?.some(building =>
      Math.hypot(x - building.x, z - building.z) <
      building.radius + extra
    ) || false;
  }

  canPlaceBuilding(x, z, width, depth) {
    const radius = Math.hypot(width, depth) * 0.65;

    if (Math.hypot(x, z) > this.islandRadius - 170) return false;
    if (this.isNearRoad(x, z, radius + 15)) return false;
    if (this.isNearBuildings(x, z, radius + 13)) return false;

    const heights = this.getFootprintHeights(x, z, width, depth);

    // تجنب القمم الشديدة والمنحدرات الكبيرة.
    if (heights.max > 75) return false;
    if (heights.max - heights.min > 15) return false;

    return true;
  }

  placeRandomBuilding(x, z, type = 'house') {
    let width;
    let depth;
    let height;
    let color;

    if (type === 'house') {
      width = this.randomRange(12, 19);
      depth = this.randomRange(11, 17);
      height = this.randomRange(7, 12);

      const colors = [0xb5a080, 0x92775d, 0xc4b69a, 0xaaa39a];
      color = colors[Math.floor(this.random() * colors.length)];
    } else if (type === 'large') {
      width = this.randomRange(20, 29);
      depth = this.randomRange(17, 24);
      height = this.randomRange(14, 23);

      const colors = [0x777b80, 0xb0a48f, 0xaaaeb0, 0x988b78];
      color = colors[Math.floor(this.random() * colors.length)];
    } else {
      width = this.randomRange(14, 21);
      depth = this.randomRange(9, 14);
      height = this.randomRange(6, 9);

      const colors = [0x9b453c, 0x315b75, 0x777b45, 0x9a7840];
      color = colors[Math.floor(this.random() * colors.length)];
    }

    const rotation = this.random() > 0.5 ? 0 : Math.PI / 2;

    const building = this.addBoxObstacle(
      x, z, width, depth, height, color,
      { rotation }
    );

    this.addBuildingDetails(
      x, z,
      width, depth, height,
      building.userData.baseY
    );

    this.buildingLocations.push({
      x,
      z,
      radius: Math.max(width, depth) * 0.85
    });
  }

  buildZones() {
    this.buildingLocations = [];

    // بلدة صغيرة قرب المركز، لكن بدون تكديس المباني.
    const centralTown = [
      [-85, -75], [-40, -90], [20, -95], [75, -65],
      [105, -10], [65, 55], [10, 90], [-55, 75],
      [-115, 25], [-10, 10], [45, -20], [-65, -15]
    ];

    for (let i = 0; i < centralTown.length; i++) {
      const [x, z] = centralTown[i];
      this.placeRandomBuilding(x, z, i % 4 === 0 ? 'large' : 'house');
    }

    // مبانٍ موزعة عشوائياً على مناطق مختلفة من الجزيرة.
    let placed = 0;
    let attempts = 0;
    const targetBuildings = 48;

    while (placed < targetBuildings && attempts < 2500) {
      attempts++;

      const angle = this.random() * Math.PI * 2;
      const radius = this.randomRange(230, 850);

      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      const typeRoll = this.random();
      const type =
        typeRoll > 0.84 ? 'large' :
        typeRoll > 0.68 ? 'industrial' :
        'house';

      const width = type === 'large' ? 27 : 18;
      const depth = type === 'large' ? 22 : 15;

      if (!this.canPlaceBuilding(x, z, width, depth)) continue;

      this.placeRandomBuilding(x, z, type);
      placed++;
    }

    // مستودعات صناعية في منطقة منفصلة.
    const containerColors = [
      0x9b453c, 0x315b75, 0x777b45, 0x9a7840
    ];

    for (let i = 0; i < 12; i++) {
      const x = 300 + (i % 4) * 20;
      const z = -100 + Math.floor(i / 4) * 23;

      this.addBoxObstacle(
        x, z, 15, 7, 6,
        containerColors[i % containerColors.length]
      );
    }

    // أبراج مراقبة موزعة حول الجزيرة.
    const towers = [
      [-570, -400],
      [570, -420],
      [-580, 420],
      [580, 430]
    ];

    for (const [x, z] of towers) {
      const tower = this.addBoxObstacle(
        x, z, 9, 9, 30, 0x777b80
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

    // صخور كبيرة موزعة طبيعياً.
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

      const angle = this.random() * Math.PI * 2;
      const radius = 180 + this.random() * 780;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      if (Math.hypot(x, z) > this.islandRadius - 100) continue;
      if (this.isNearRoad(x, z)) continue;
      if (this.isNearBuildings(x, z, 15)) continue;

      const y = this.getTerrainHeight(x, z);
      if (y > 105) continue;

      const scale = 0.75 + this.random() * 0.9;
      const rotation = this.random() * Math.PI * 2;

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

      const angle = this.random() * Math.PI * 2;
      const radius = 130 + this.random() * 830;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      if (radius > this.islandRadius - 90) continue;
      if (this.isNearRoad(x, z)) continue;

      const y = this.getTerrainHeight(x, z);
      const scale = 1 + this.random() * 5;

      this.dummy.position.set(x, y + scale * 0.35, z);
      this.dummy.rotation.set(
        this.random() * 0.6,
        this.random() * Math.PI,
        this.random() * 0.6
      );

      this.dummy.scale.set(
        scale * (0.8 + this.random() * 0.6),
        scale * 0.6,
        scale * (0.8 + this.random() * 0.6)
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

      const angle = this.random() * Math.PI * 2;
      const radius = 30 + this.random() * 950;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      if (radius > this.islandRadius - 100) continue;
      if (this.isNearRoad(x, z)) continue;
      if (this.isNearBuildings(x, z, 12)) continue;

      const y = this.getTerrainHeight(x, z);
      if (y > 110) continue;

      this.dummy.position.set(x, y + 0.35, z);
      this.dummy.rotation.set(0, this.random() * Math.PI, 0);
      this.dummy.scale.setScalar(0.5 + this.random() * 1.4);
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
