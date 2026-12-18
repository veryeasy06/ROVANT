
import * as THREE from 'three';

export class IslandWorld {
  constructor(scene, quality = 'medium') {
    this.scene = scene;
    this.quality = quality;
    this.colliders = [];
    this.buildingLocations = [];
    this.islandRadius = 1050;
    this.dummy = new THREE.Object3D();
    this.randomSeed = 82731;

    this.textures = this.createSurfaceTextures();
    this.setupLighting();
    this.buildTerrainAndWater();
    this.buildRoadsAndBridges();
    this.buildZones();
    this.buildFoliageInstanced();
    this.buildNaturalDetails();
    this.buildGroundDetails();
  }

  createSurfaceTextures() {
    // Shared seamless procedural textures; no external downloads.
    const make = (kind) => {
      const canvas = document.createElement('canvas');
      const n = this.quality === 'low' ? 128 : 256;
      canvas.width = canvas.height = n;
      const ctx = canvas.getContext('2d');
      const image = ctx.createImageData(n, n);
      let seed = 137;
      const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const u = x / n, v = y / n;
          const waves = Math.sin(u * Math.PI * 8) * Math.cos(v * Math.PI * 6);
          let a = 215 + waves * 12 + (rand() - 0.5) * 38;
          if (kind === 'ground') a = 180 + waves * 24 + (rand() - 0.5) * 65;
          if (kind === 'asphalt') a = 205 + (rand() - 0.5) * 65;
          if (kind === 'brick') {
            const row = Math.floor(v * 8);
            const bx = (u * 4 + (row % 2) * 0.5) % 1;
            const by = (v * 8) % 1;
            if (bx < 0.035 || by < 0.075) a = 125;
            else a += Math.sin(row * 7 + Math.floor(u * 4)) * 12;
          }
          const i = (y * n + x) * 4;
          image.data[i] = a;
          image.data[i + 1] = a;
          image.data[i + 2] = a;
          image.data[i + 3] = 255;
        }
      }
      ctx.putImageData(image, 0, 0);
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = this.quality === 'low' ? 2 : 4;
      return tex;
    };
    return { concrete: make('concrete'), brick: make('brick'), ground: make('ground'), asphalt: make('asphalt') };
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

    this.scene.add(new THREE.HemisphereLight(0xd9edff, 0x596044, 1.25));

    const sun = new THREE.DirectionalLight(0xffedcf, 2.0);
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
      sun.shadow.normalBias = 0.08;
    }

    this.scene.add(sun);

    const fill = new THREE.DirectionalLight(0x8bbcff, 0.3);
    fill.position.set(-350, 180, -250);
    this.scene.add(fill);
  }

  getTerrainHeight(x, z) {
    const distance = Math.hypot(x, z);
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

    h += north * 42 + west * 38 + east * 40;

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

    const grass = new THREE.Color(0x657b49);
    const lightGrass = new THREE.Color(0x87915c);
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
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, positions.getX(i) / 5, positions.getZ(i) / 5);
    uv.needsUpdate = true;

    const terrain = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        map: this.textures.ground,
        bumpMap: this.quality === 'low' ? null : this.textures.ground,
        bumpScale: 0.08,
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

  getRoadSegments() {
    return [
      { axis: 'z', value: 0, min: -380, max: 380, width: 14 },
      { axis: 'x', value: 0, min: -380, max: 380, width: 14 },

      { axis: 'z', value: 0, min: -520, max: -140, width: 10 },
      { axis: 'z', value: 0, min: 140, max: 520, width: 10 },
      { axis: 'x', value: 0, min: -520, max: -140, width: 10 },
      { axis: 'x', value: 0, min: 140, max: 520, width: 10 },

      { axis: 'z', value: 0, min: -755, max: -425, width: 9 },
      { axis: 'z', value: 0, min: 425, max: 755, width: 9 },
      { axis: 'x', value: 0, min: -755, max: -425, width: 9 },
      { axis: 'x', value: 0, min: 425, max: 755, width: 9 },
      { axis: 'z', value: 0, min: 362.5, max: 437.5, width: 18 }


    ];
  }

  isNearRoad(x, z, extra = 0) {
    const roads = this.getRoadSegments();

    for (const road of roads) {
      const along = road.axis === 'z' ? z : x;
      const across = road.axis === 'z' ? x : z;

      if (
        along >= road.min - extra &&
        along <= road.max + extra &&
        Math.abs(across - road.value) < road.width / 2 + extra
      ) {
        return true;
      }
    }

    return false;
  }

  getRoadFacingRotation(x, z) {
    const roads = this.getRoadSegments();

    let bestDistance = Infinity;
    let bestRotation = 0;

    for (const road of roads) {
      const along = road.axis === 'z' ? z : x;
      const across = road.axis === 'z' ? x : z;

      const closestAlong = THREE.MathUtils.clamp(
        along,
        road.min,
        road.max
      );

      const distance = Math.hypot(
        along - closestAlong,
        across - road.value
      );

      if (distance < bestDistance) {
        bestDistance = distance;

        bestRotation = road.axis === 'z'
          ? (x > road.value ? -Math.PI / 2 : Math.PI / 2)
          : (z > road.value ? Math.PI : 0);
      }
    }

    return bestRotation;
  }

  getRoadFacingRotationForBuilding(x, z, width, depth) {
    const roads = this.getRoadSegments();

    let bestDistance = Infinity;
    let bestRotation = 0;

    const candidates = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

    for (const rotation of candidates) {
      const frontX = x + Math.sin(rotation) * (depth / 2 + 1);
      const frontZ = z + Math.cos(rotation) * (depth / 2 + 1);

      for (const road of roads) {
        const along = road.axis === 'z' ? frontZ : frontX;
        const across = road.axis === 'z' ? frontX : frontZ;

        const closestAlong = THREE.MathUtils.clamp(
          along,
          road.min,
          road.max
        );

        const distance = Math.hypot(
          along - closestAlong,
          across - road.value
        );

        if (distance < bestDistance) {
          bestDistance = distance;
          bestRotation = rotation;
        }
      }
    }

    return bestRotation;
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

    const roadUV = [];
    for (let i = 0; i < positions.length; i += 3) roadUV.push(positions[i] / 3, positions[i + 2] / 3);
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(roadUV, 2));
    const road = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color: 0x45474a,
        map: this.textures.asphalt,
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

      positions.push(
        wx,
        this.getTerrainHeight(wx, wz) + 0.108,
        wz
      );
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
    const bridgeBase = bridgeGround + 1;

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

  addBoxObstacle(x, z, width, depth, height, color = 0x777777, options = {}) {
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

  createBuildingPart(group, x, y, z, width, height, depth, material, rotation = 0) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material
    );

    mesh.position.set(x, y, z);
    mesh.rotation.y = rotation;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    return mesh;
  }

  addWindow(group, x, y, z, width, height, rotation, materials) {
    const { frame, glass, sill } = materials;

    this.createBuildingPart(
      group, x, y, z,
      width + 0.28, height + 0.28, 0.2,
      frame, rotation
    );

    this.createBuildingPart(
      group,
      x + Math.sin(rotation) * 0.13,
      y,
      z + Math.cos(rotation) * 0.13,
      width,
      height,
      0.22,
      glass,
      rotation
    );

    this.createBuildingPart(
      group,
      x + Math.sin(rotation) * 0.2,
      y - height / 2 - 0.12,
      z + Math.cos(rotation) * 0.2,
      width + 0.45,
      0.16,
      0.42,
      sill,
      rotation
    );
    this.createBuildingPart(group,
      x + Math.sin(rotation) * 0.26, y,
      z + Math.cos(rotation) * 0.26,
      0.07, height, 0.07, frame, rotation);
  }

  addBuildingDetails(group, width, depth, height, style, materials) {
    const { trim, dark, glass, frame, sill, roof, accent } = materials;

    const frontZ = depth / 2;
    const floors = Math.max(1, Math.floor(height / 4.2));
    const windowRows = Math.min(5, floors);

    // أعمدة الواجهات.
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        this.createBuildingPart(
          group,
          sx * (width / 2 - 0.3),
          height / 2,
          sz * (depth / 2 - 0.3),
          0.55,
          height + 0.15,
          0.55,
          trim
        );
      }
    }

    // حواف الطوابق.
    for (let level = 1; level < floors; level++) {
      const y = level * 4.2;

      this.createBuildingPart(
        group, 0, y, 0,
        width + 0.45, 0.18, depth + 0.45,
        trim
      );
    }

    // الشبابيك الأمامية والخلفية.
    for (let row = 0; row < windowRows; row++) {
      const y = 2.7 + row * 4.2;
      if (y + 1.1 > height - 0.35) continue;

      const columns = Math.max(1, Math.floor(width / 4.5));

      for (let col = 0; col < columns; col++) {
        const px = -width / 2 + (col + 0.5) * width / columns;
        const ww = Math.min(2.1, width / columns * 0.52);
        const wh = style === 'villa' ? 2.2 : 1.8;

        if (row === 0 && Math.abs(px) < 1.8) continue;

        this.addWindow(
          group, px, y, frontZ + 0.12,
          ww, wh, 0, materials
        );

        this.addWindow(
          group, px, y, -depth / 2 - 0.12,
          ww, wh, Math.PI, materials
        );
      }
    }

    // شبابيك الجوانب.
    for (let row = 0; row < windowRows; row++) {
      const y = 2.7 + row * 4.2;
      if (y + 1.1 > height - 0.35) continue;

      for (const side of [-1, 1]) {
        const count = Math.max(1, Math.floor(depth / 6));

        for (let i = 0; i < count; i++) {
          const pz = -depth / 2 + (i + 0.5) * depth / count;

          this.addWindow(
            group,
            side * (width / 2 + 0.12),
            y,
            pz,
            1.45,
            1.8,
            side * Math.PI / 2,
            materials
          );
        }
      }
    }

    // الباب الرئيسي.
    const doorWidth = Math.min(2.25, width * 0.2);
    const doorHeight = Math.min(3.2, height * 0.48);
    const doorZ = frontZ + 0.19;

    this.createBuildingPart(
      group, 0, doorHeight / 2, doorZ,
      doorWidth, doorHeight, 0.22,
      dark
    );

    // إطار الباب.
    for (const side of [-1, 1]) {
      this.createBuildingPart(
        group,
        side * (doorWidth / 2 + 0.16),
        doorHeight / 2,
        doorZ - 0.05,
        0.22,
        doorHeight + 0.18,
        0.3,
        trim
      );
    }

    this.createBuildingPart(
      group, 0, doorHeight + 0.12, doorZ - 0.05,
      doorWidth + 0.55, 0.25, 0.3,
      trim
    );

    // مقبض الباب.
    this.createBuildingPart(
      group,
      doorWidth * 0.32,
      1.35,
      doorZ + 0.14,
      0.1, 0.28, 0.08,
      accent
    );

    // مظلة المدخل.
    this.createBuildingPart(
      group, 0, doorHeight + 0.48, frontZ + 0.85,
      Math.min(width * 0.65, 5.5), 0.25, 1.5,
      dark
    );

    // درج صغير متدرج ومتصل بمدخل المبنى.
    const stairWidth = Math.min(3.1, doorWidth * 1.45);
    const stepCount = 3;
    const stepDepth = 0.34;

    // حساب ارتفاع الأرض أمام المدخل.
    const frontWorldX = group.position.x +
      Math.sin(group.rotation.y) * (depth / 2 + 0.55);

    const frontWorldZ = group.position.z +
      Math.cos(group.rotation.y) * (depth / 2 + 0.55);

    const groundY = this.getTerrainHeight(frontWorldX, frontWorldZ);
    const bottomY = groundY - group.position.y;

    // رفض الدرج الطويل جداً بصرياً، مع الحفاظ على حد آمن.
    const stairDrop = THREE.MathUtils.clamp(
      -bottomY,
      0.12,
      0.65
    );

    for (let i = 0; i < stepCount; i++) {
      const topY = -stairDrop * (i / stepCount);
      const stepHeight = Math.max(0.12, topY - bottomY);

      this.createBuildingPart(
        group,
        0,
        bottomY + stepHeight / 2,
        frontZ + 0.30 + i * stepDepth,
        stairWidth,
        stepHeight,
        stepDepth,
        sill
      );
    }

    // بسطة صغيرة في نهاية الدرج.
    this.createBuildingPart(
      group,
      0,
      bottomY + 0.06,
      frontZ + 1.42,
      stairWidth + 0.25,
      0.12,
      0.48,
      sill
    );

    // السطح.
    const roofY = height + 0.22;

    this.createBuildingPart(
      group, 0, roofY, 0,
      width + 0.9, 0.42, depth + 0.9,
      roof
    );

    // سور السطح.
    const parapet = 0.8;

    this.createBuildingPart(
      group, 0, roofY + 0.55, depth / 2,
      width + 0.9, parapet, 0.3,
      trim
    );

    this.createBuildingPart(
      group, 0, roofY + 0.55, -depth / 2,
      width + 0.9, parapet, 0.3,
      trim
    );

    this.createBuildingPart(
      group, width / 2, roofY + 0.55, 0,
      0.3, parapet, depth + 0.9,
      trim
    );

    this.createBuildingPart(
      group, -width / 2, roofY + 0.55, 0,
      0.3, parapet, depth + 0.9,
      trim
    );

    // تفاصيل البيوت الريفية.
    if (style === 'rural') {
      const ridgeHeight = 2.4;

      const roofLeft = this.createBuildingPart(
        group, -width * 0.25, height + 1.05, 0,
        width * 0.55, 0.22, depth + 1.1,
        accent,
        Math.PI / 2
      );

      roofLeft.rotation.z = -0.18;

      const roofRight = this.createBuildingPart(
        group, width * 0.25, height + 1.05, 0,
        width * 0.55, 0.22, depth + 1.1,
        accent,
        Math.PI / 2
      );

      roofRight.rotation.z = 0.18;

      this.createBuildingPart(
        group, 0, height + ridgeHeight * 0.55, 0,
        0.45, 0.45, depth + 1.2,
        accent
      );

      this.createBuildingPart(
        group,
        width * 0.28,
        height + 1.55,
        -depth * 0.2,
        0.8, 2.5, 0.8,
        trim
      );
    }

    // تفاصيل الفلل.
    if (style === 'villa') {
      const balconyY = height * 0.55;

      this.createBuildingPart(
        group, 0, balconyY - 0.9, frontZ + 0.9,
        width * 0.58, 0.2, 1.7,
        sill
      );

      this.createBuildingPart(
        group, 0, balconyY - 0.25, frontZ + 1.7,
        width * 0.58, 0.12, 0.12,
        dark
      );

      for (let i = -3; i <= 3; i++) {
        this.createBuildingPart(
          group,
          i * (width * 0.58 / 6),
          balconyY - 0.55,
          frontZ + 1.7,
          0.1, 0.65, 0.1,
          dark
        );
      }

      for (const side of [-1, 1]) {
        this.createBuildingPart(
          group,
          side * width * 0.34,
          2.1,
          frontZ + 0.55,
          0.32, 4.2, 0.32,
          trim
        );
      }
    }

    // واجهات المحلات.
    if (style === 'urban') {
      this.createBuildingPart(
        group, 0, 1.65, frontZ + 0.16,
        width * 0.48, 2.6, 0.12,
        glass
      );

      this.createBuildingPart(
        group, 0, 3.1, frontZ + 0.28,
        width * 0.58, 0.35, 0.5,
        accent
      );

      this.createBuildingPart(
        group, 0, 3.55, frontZ + 0.32,
        width * 0.58, 0.45, 0.18,
        dark
      );
    }

    // أبواب المستودعات.
    if (style === 'industrial') {
      this.createBuildingPart(
        group, 0, Math.min(height * 0.34, 2.5), frontZ + 0.18,
        width * 0.58, Math.min(height * 0.65, 4.5), 0.25,
        dark
      );

      for (let i = -2; i <= 2; i++) {
        this.createBuildingPart(
          group,
          i * 1.1,
          Math.min(height * 0.34, 2.5),
          frontZ + 0.34,
          0.08,
          Math.min(height * 0.62, 4.1),
          0.08,
          trim
        );
      }

      for (let i = -1; i <= 1; i++) {
        this.createBuildingPart(
          group,
          i * 2.2,
          height * 0.78,
          frontZ + 0.16,
          1.1, 0.55, 0.18,
          dark
        );
      }
    }

    // خزانات المياه.
    if (style === 'urban' || style === 'villa') {
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 0.9, 1.8, 12),
        new THREE.MeshStandardMaterial({
          color: 0x526b78,
          roughness: 0.55,
          metalness: 0.25
        })
      );

      tank.position.set(
        width * 0.22,
        roofY + 1.55,
        -depth * 0.18
      );

      tank.castShadow = true;
      group.add(tank);
    }
  }

  getBuildingMaterials(type, color) {
    const palettes = {
      rural: {
        trim: 0xd8c5a2,
        dark: 0x493b2d,
        accent: 0x984c36,
        roof: 0x8d7258
      },
      villa: {
        trim: 0xe1ded4,
        dark: 0x30383d,
        accent: 0xc6a56c,
        roof: 0x555c60
      },
      urban: {
        trim: 0xc2c6c8,
        dark: 0x30383d,
        accent: 0x3c7188,
        roof: 0x41474b
      },
      industrial: {
        trim: 0x8d9699,
        dark: 0x343b40,
        accent: 0xb87936,
        roof: 0x454c50
      }
    };

    const palette = palettes[type] || palettes.rural;

    return {
      body: new THREE.MeshStandardMaterial({
        color,
        map: type === 'rural' ? this.textures.brick : this.textures.concrete,
        bumpMap: this.quality === 'low' ? null : (type === 'rural' ? this.textures.brick : this.textures.concrete),
        bumpScale: 0.07,
        roughness: type === 'industrial' ? 0.9 : 0.82
      }),
      trim: new THREE.MeshStandardMaterial({
        color: palette.trim,
        roughness: 0.8
      }),
      dark: new THREE.MeshStandardMaterial({
        color: palette.dark,
        roughness: 0.82
      }),
      accent: new THREE.MeshStandardMaterial({
        color: palette.accent,
        roughness: 0.78
      }),
      roof: new THREE.MeshStandardMaterial({
        color: palette.roof,
        roughness: 0.9
      }),
      frame: new THREE.MeshStandardMaterial({
        color: 0x34383b,
        roughness: 0.75
      }),
      glass: new THREE.MeshStandardMaterial({
        color: 0x45616e,
        emissive: 0x101b22,
        metalness: 0.15,
        roughness: 0.3
      }),
      sill: new THREE.MeshStandardMaterial({
        color: 0x777b7d,
        roughness: 0.9
      })
    };
  }

  isNearBuildings(x, z, extra = 0) {
    return this.buildingLocations.some(building =>
      Math.hypot(x - building.x, z - building.z) <
      building.radius + extra
    );
  }

  canPlaceBuilding(x, z, width, depth, rotation = 0) {
    if (Math.hypot(x, z) > this.islandRadius - 170) return false;

    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);

    // فحص مساحة المبنى بالكامل على شبكة نقاط.
    const grid = 8;

    for (let ix = 0; ix <= grid; ix++) {
      for (let iz = 0; iz <= grid; iz++) {
        const lx = (ix / grid - 0.5) * width;
        const lz = (iz / grid - 0.5) * depth;

        const px = x + lx * cos + lz * sin;
        const pz = z - lx * sin + lz * cos;

        if (this.isNearRoad(px, pz, 2.5)) return false;
      }
    }

    // هامش يمنع تلاصق المباني.
    if (this.isNearBuildings(
      x,
      z,
      Math.max(width, depth) * 0.72 + 5
    )) {
      return false;
    }

    const heights = this.getFootprintHeights(
      x, z, width, depth, rotation
    );

    if (heights.max > 75) return false;

    // تجنب الأراضي شديدة الانحدار.
    if (heights.max - heights.min > 8) return false;

    // لا نسمح بأن تكون واجهة المدخل على حافة منحدر شديد.
    const frontX = x + Math.sin(rotation) * (depth / 2 + 0.55);
    const frontZ = z + Math.cos(rotation) * (depth / 2 + 0.55);

    const frontHeight = this.getTerrainHeight(frontX, frontZ);

    if (heights.max - frontHeight > 8) return false;

    return true;
  }

  placeRandomBuilding(x, z, type = 'rural', forcedRotation = null) {
    let width;
    let depth;
    let height;
    let color;
    let style = type;

    if (type === 'rural') {
      width = this.randomRange(12, 18);
      depth = this.randomRange(11, 16);
      height = this.randomRange(7, 10);
      color = [
        0xb5a080, 0x92775d, 0xc4b69a, 0xaaa39a
      ][Math.floor(this.random() * 4)];
    } else if (type === 'villa') {
      width = this.randomRange(20, 28);
      depth = this.randomRange(17, 23);
      height = this.randomRange(10, 15);
      color = [
        0xe0d8c8, 0xc8c4b8, 0xd6d1c5
      ][Math.floor(this.random() * 3)];
    } else if (type === 'urban') {
      width = this.randomRange(17, 24);
      depth = this.randomRange(14, 20);
      height = this.randomRange(14, 24);
      color = [
        0x777b80, 0xb0a48f, 0xaaaeb0, 0x988b78
      ][Math.floor(this.random() * 4)];
    } else {
      style = 'industrial';
      width = this.randomRange(19, 27);
      depth = this.randomRange(13, 19);
      height = this.randomRange(7, 11);
      color = [
        0x9b453c, 0x315b75, 0x777b45, 0x9a7840
      ][Math.floor(this.random() * 4)];
    }

    const rotation = forcedRotation !== null
      ? forcedRotation
      : this.getRoadFacingRotationForBuilding(x, z, width, depth);

    if (!this.canPlaceBuilding(x, z, width, depth, rotation)) {
      return false;
    }

    const footprint = this.getFootprintHeights(
      x, z, width, depth, rotation
    );

    const baseY = footprint.max + 0.18;

    const foundationHeight = Math.max(
      0.4,
      footprint.max - footprint.min + 0.35
    );

    const foundation = new THREE.Mesh(
      new THREE.BoxGeometry(
        width + 0.9,
        foundationHeight,
        depth + 0.9
      ),
      new THREE.MeshStandardMaterial({
        color: 0x55585a,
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

    // كل تفاصيل المبنى تدور مع المجموعة.
    const group = new THREE.Group();

    group.position.set(x, baseY, z);
    group.rotation.y = rotation;

    this.scene.add(group);

    const materials = this.getBuildingMaterials(style, color);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      materials.body
    );

    // Scale each face UV by its real dimensions.
    const uv = body.geometry.attributes.uv;
    for (let face = 0; face < 6; face++) {
      const w = face < 2 ? depth : width;
      const h = face === 2 || face === 3 ? depth : height;
      for (let j = 0; j < 4; j++) {
        const i = face * 4 + j;
        uv.setXY(i, uv.getX(i) * w / 3, uv.getY(i) * h / 3);
      }
    }
    uv.needsUpdate = true;
    body.position.y = height / 2;
    body.castShadow = true;
    body.receiveShadow = true;

    group.add(body);

    this.addBuildingDetails(
      group,
      width,
      depth,
      height,
      style,
      materials
    );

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

    this.buildingLocations.push({
      x,
      z,
      radius: Math.max(width, depth) * 0.72
    });

    return true;
  }

  buildZones() {
    this.buildingLocations = [];

    // البلدة المركزية: مواقع خارج الشوارع.
    const centralTown = [
      [-55, -55], [-105, -55], [-155, -55],
      [55, -55], [105, -55], [155, -55],
      [-55, 55], [-105, 55], [-155, 55],
      [55, 55], [105, 55], [155, 55]
    ];

    for (let i = 0; i < centralTown.length; i++) {
      const [x, z] = centralTown[i];

      const type =
        i % 5 === 0 ? 'villa' :
        i % 4 === 0 ? 'urban' :
        'rural';

      this.placeRandomBuilding(x, z, type);
    }

    // مبانٍ متنوعة حول الجزيرة.
    let placed = 0;
    let attempts = 0;

    const targetBuildings = 48;

    while (placed < targetBuildings && attempts < 5000) {
      attempts++;

      const angle = this.random() * Math.PI * 2;
      const radius = this.randomRange(230, 850);

      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      const roll = this.random();

      const type =
        roll > 0.88 ? 'villa' :
        roll > 0.68 ? 'urban' :
        roll > 0.52 ? 'industrial' :
        'rural';

      if (this.placeRandomBuilding(x, z, type)) {
        placed++;
      }
    }

    // مستودعات وحاويات صناعية.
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

    // أبراج مراقبة.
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

    // صخور كبيرة.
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
    const leafGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0, -4), new THREE.Vector2(3.3, -3.8),
      new THREE.Vector2(1.9, -1.5), new THREE.Vector2(2.6, -1.4),
      new THREE.Vector2(1.2, 0.8), new THREE.Vector2(1.8, 0.9),
      new THREE.Vector2(0, 4.5)
    ], this.quality === 'low' ? 7 : 10);

    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x63452c,
      roughness: 1
    });

    const leafMat = new THREE.MeshStandardMaterial({
      color: 0xa5bd91,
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
      if (this.isNearRoad(x, z, 2)) continue;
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
      leaves.setColorAt(placed, new THREE.Color().setHSL(0.25 + (placed % 7) * 0.008, 0.25, 0.48 + (placed % 5) * 0.045));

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
      if (this.isNearRoad(x, z, 2)) continue;
      if (this.isNearBuildings(x, z, 8)) continue;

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
      if (this.isNearRoad(x, z, 2)) continue;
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
      const closestX = THREE.MathUtils.clamp(
        pos.x, c.minX, c.maxX
      );

      const closestZ = THREE.MathUtils.clamp(
        pos.z, c.minZ, c.maxZ
      );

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
