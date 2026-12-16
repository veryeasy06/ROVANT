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

    this.spawnCrates(28);
  }

  spawnCrates(count) {
    const boxGeo = new THREE.BoxGeometry(1.1, 0.85, 1.1);
    const ringGeo = new THREE.RingGeometry(0.7, 0.95, 16);
    ringGeo.rotateX(-Math.PI / 2);

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.4;
      const dist = 18 + ((i * 37) % 155);
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      const y = this.world.getTerrainHeight(x, z);

      const item = LOOT_POOL[i % LOOT_POOL.length];
      const color = item.type === 'weapon' ? 0xf5b942 : item.type === 'shield' ? 0x38bdf8 : 0x4ade80;

      const mesh = new THREE.Mesh(
        boxGeo,
        new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.3, emissive: color, emissiveIntensity: 0.25 })
      );
      mesh.position.set(x, y + 0.45, z);

      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
      );
      ring.position.set(x, y + 0.08, z);

      this.scene.add(mesh, ring);
      this.crates.push({ mesh, ring, position: new THREE.Vector3(x, y, z), item, opened: false });
    }
  }

  update(dt) {
    for (let i = 0; i < this.crates.length; i++) {
      const c = this.crates[i];
      if (!c.opened) {
        c.mesh.rotation.y += dt * 1.4;
      }
    }
  }

  getNearestCrate(pos, maxDist = 3.2) {
    let best = null;
    let bestDist = maxDist;
    for (const c of this.crates) {
      if (c.opened) continue;
      const d = pos.distanceTo(c.position);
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
    if (sound) sound.playLoot();

    const item = crate.item;
    if (item.type === 'weapon') {
      player.pickupWeapon(item.id);
    } else if (item.type === 'medkit') {
      this.medkits++;
    } else if (item.type === 'shield') {
      player.addShield(item.amount);
    } else if (item.type === 'ammo') {
      const st = player.currentWeaponState;
      if (st) st.reserve += item.amount;
    }

    this.bagLog.unshift(item.label);
    if (this.bagLog.length > 8) this.bagLog.pop();
    return item.label;
  }

  useMedkit(player, sound) {
    if (this.medkits <= 0 || player.hp >= player.maxHp) return false;
    this.medkits--;
    player.heal(45);
    if (sound) sound.playLoot();
    return true;
  }
}
