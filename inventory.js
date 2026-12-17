
import * as THREE from 'three';
import { WEAPON_CATALOG } from './weapons.js';

const LOOT_POOL = [
  { type: 'weapon', id: 'ar', label: 'بندقية هجومية' },
  { type: 'weapon', id: 'smg', label: 'رشاش سريع' },
  { type: 'weapon', id: 'sniper', label: 'قناصة الصقر' },
  { type: 'weapon', id: 'shotgun', label: 'شوزن مدمر' },
  { type: 'medkit', amount: 1, label: 'حقيبة إسعاف' },
  { type: 'shield', amount: 40, label: 'درع ملكي +40' },
  { type: 'ammo', amount: 45, label: 'صندوق ذخيرة +45' }
];

export class LootManager {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.crates = [];
    this.medkits = 1;
    this.bagLog = ['مسدس ملكي', 'حقيبة إسعاف ×1'];

    this.spawnCrates(45);
  }

  findCratePosition(index, count) {
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let attempt = 0; attempt < 35; attempt++) {
      const angle = index * goldenAngle + attempt * 1.73;
      const ring = index % 5;

      const distances = [175, 310, 465, 620, 790];
      const distance = distances[ring] + (attempt % 5) * 13;

      const x = Math.cos(angle) * distance;
      const z = Math.sin(angle) * distance;

      const height = this.world.getTerrainHeight(x, z);

      if (height > 105 || height < -1) continue;

      // الابتعاد عن نقطة البداية
      if (Math.hypot(x, z) < 110) continue;

      return { x, z, y: height };
    }

    // موقع احتياطي إذا لم نجد أرضاً مناسبة
    const angle = index * goldenAngle;
    const distance = 180 + (index % 5) * 100;
    const x = Math.cos(angle) * distance;
    const z = Math.sin(angle) * distance;

    return {
      x,
      z,
      y: this.world.getTerrainHeight(x, z)
    };
  }

  spawnCrates(count) {
    const boxGeo = new THREE.BoxGeometry(1.1, 0.85, 1.1);

    const ringGeo = new THREE.RingGeometry(0.7, 0.95, 20);
    ringGeo.rotateX(-Math.PI / 2);

    for (let i = 0; i < count; i++) {
      const pos = this.findCratePosition(i, count);

      const x = pos.x;
      const z = pos.z;
      const y = pos.y;

      const item = LOOT_POOL[i % LOOT_POOL.length];

      const color =
        item.type === 'weapon' ? 0xf5b942 :
        item.type === 'shield' ? 0x38bdf8 :
        item.type === 'medkit' ? 0x4ade80 :
        item.type === 'ammo' ? 0xf97316 :
        0xa78bfa;

      const material = new THREE.MeshStandardMaterial({
        color,
        metalness: 0.5,
        roughness: 0.3,
        emissive: color,
        emissiveIntensity: 0.25
      });

      const mesh = new THREE.Mesh(boxGeo, material);
      mesh.position.set(x, y + 0.45, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.8
        })
      );

      ring.position.set(x, y + 0.08, z);

      this.scene.add(mesh, ring);

      this.crates.push({
        mesh,
        ring,
        position: new THREE.Vector3(x, y, z),
        item,
        opened: false,
        baseY: y + 0.45,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  update(dt) {
    for (const c of this.crates) {
      if (c.opened) continue;

      c.mesh.rotation.y += dt * 1.1;
      c.mesh.position.y =
        c.baseY + Math.sin(performance.now() * 0.0018 + c.phase) * 0.09;
    }
  }

  getNearestCrate(pos, maxDist = 3.2) {
    let best = null;
    let bestDist = maxDist;

    for (const c of this.crates) {
      if (c.opened) continue;

      const dx = pos.x - c.position.x;
      const dz = pos.z - c.position.z;
      const d = Math.sqrt(dx * dx + dz * dz);

      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }

    return best;
  }

  collectCrate(crate, player, sound) {
    if (!crate || crate.opened) return null;

    crate.opened = true;

    this.scene.remove(crate.mesh, crate.ring);

    crate.mesh.geometry.dispose();
    crate.mesh.material.dispose();
    crate.ring.geometry.dispose();
    crate.ring.material.dispose();

    if (sound) sound.playLoot();

    const item = crate.item;

    if (item.type === 'weapon') {
      player.pickupWeapon(item.id);
    } else if (item.type === 'medkit') {
      this.medkits++;
    } else if (item.type === 'shield') {
      player.addShield(item.amount);
    } else if (item.type === 'ammo') {
      const state = player.currentWeaponState;
      if (state) state.reserve += item.amount;
    }

    this.bagLog.unshift(item.label);

    if (this.bagLog.length > 8) {
      this.bagLog.pop();
    }

    return item.label;
  }

  useMedkit(player, sound) {
    if (this.medkits <= 0 || player.hp >= player.maxHp) {
      return false;
    }

    this.medkits--;
    player.heal(45);

    if (sound) sound.playLoot();

    return true;
  }
}
