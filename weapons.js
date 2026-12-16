import * as THREE from 'three';

export const WEAPON_CATALOG = {
  pistol: {
    id: 'pistol',
    name: 'مسدس ملكي',
    category: 'مسدس',
    damage: 24,
    fireRate: 0.28,
    range: 75,
    magSize: 12,
    reloadTime: 1.1,
    recoil: 0.025,
    spread: 0.018,
    pellets: 1,
    color: 0xd4af37,
    desc: 'سلاح ثانوي خفيف وسريع التلقيم للاشتباكات القريبة.'
  },
  ar: {
    id: 'ar',
    name: 'بندقية هجومية',
    category: 'بندقية',
    damage: 30,
    fireRate: 0.13,
    range: 135,
    magSize: 30,
    reloadTime: 1.7,
    recoil: 0.032,
    spread: 0.022,
    pellets: 1,
    color: 0x2b2b33,
    desc: 'توازن مثالي بين القوة والمدى ومعدل إطلاق النار.'
  },
  smg: {
    id: 'smg',
    name: 'رشاش سريع',
    category: 'رشاش',
    damage: 20,
    fireRate: 0.08,
    range: 85,
    magSize: 35,
    reloadTime: 1.4,
    recoil: 0.024,
    spread: 0.038,
    pellets: 1,
    color: 0x4b5563,
    desc: 'كثافة نيران عالية جداً لتمزيق الدروع عن قرب.'
  },
  shotgun: {
    id: 'shotgun',
    name: 'شوزن مدمر',
    category: 'شوزن',
    damage: 18,
    fireRate: 0.78,
    range: 42,
    magSize: 6,
    reloadTime: 1.9,
    recoil: 0.085,
    spread: 0.095,
    pellets: 6,
    color: 0x7f1d1d,
    desc: 'يطلق 6 شظايا دفعة واحدة بضرر هائل في المسافات القريبة.'
  },
  sniper: {
    id: 'sniper',
    name: 'قناصة الصقر',
    category: 'قناصة',
    damage: 88,
    fireRate: 1.15,
    range: 240,
    magSize: 5,
    reloadTime: 2.1,
    recoil: 0.11,
    spread: 0.003,
    pellets: 1,
    color: 0xf5b942,
    desc: 'دقة فائقة ومدى بعيد لإقصاء الخصوم بطلقة حاسمة.'
  }
};

export function createWeaponMesh(weaponId) {
  const spec = WEAPON_CATALOG[weaponId] || WEAPON_CATALOG.pistol;
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: spec.color,
    metalness: 0.75,
    roughness: 0.28
  });
  const goldTrim = new THREE.MeshStandardMaterial({
    color: 0xf5b942,
    metalness: 0.9,
    roughness: 0.2
  });

  if (weaponId === 'pistol') {
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.32), bodyMat);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.09), goldTrim);
    grip.position.set(0, -0.1, 0.08);
    grip.rotation.x = 0.25;
    group.add(slide, grip);
  } else if (weaponId === 'sniper') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.95), bodyMat);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 8), goldTrim);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.65);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 10), goldTrim);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.11, -0.05);
    group.add(body, barrel, scope);
  } else if (weaponId === 'shotgun') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.78), bodyMat);
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.26), goldTrim);
    pump.position.set(0, -0.03, -0.25);
    group.add(body, pump);
  } else {
    // AR & SMG
    const len = weaponId === 'ar' ? 0.76 : 0.56;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, len), bodyMat);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.1), goldTrim);
    mag.position.set(0, -0.14, -0.05);
    mag.rotation.x = -0.2;
    group.add(body, mag);
  }

  // وميض فوهة السلاح
  const muzzle = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0 })
  );
  muzzle.position.set(0, 0.02, weaponId === 'sniper' ? -0.95 : -0.48);
  muzzle.name = 'muzzleFlash';
  group.add(muzzle);

  return group;
}
