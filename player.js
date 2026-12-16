import * as THREE from 'three';
import { WEAPON_CATALOG, createWeaponMesh } from './weapons.js';

export const CHARACTERS = [
  {
    id: 'moayad',
    name: 'مؤيد',
    title: 'الزعيم الملكي',
    desc: 'البطل الأساسي بزي أسود وذهبي وتاج ملكي.',
    primaryColor: 0x141419,
    accentColor: 0xf5b942,
    secondaryColor: 0xd92638,
    speedBonus: 1.0,
    armorBonus: 15,
    hasCrown: true
  },
  {
    id: 'fighter',
    name: 'المقاتل',
    title: 'قائد الصاعقة',
    desc: 'زي عسكري تكتيكي مع درع إضافي عالي التحمل.',
    primaryColor: 0x2d3b2d,
    accentColor: 0x84cc16,
    secondaryColor: 0x1f2937,
    speedBonus: 0.96,
    armorBonus: 30,
    hasCrown: false
  },
  {
    id: 'hunter',
    name: 'الصياد',
    title: 'سريع الحركة',
    desc: 'ملابس استطلاع خفيفة تمنح سرعة حركة وركض أعلى.',
    primaryColor: 0x78350f,
    accentColor: 0xfbbf24,
    secondaryColor: 0xd97706,
    speedBonus: 1.12,
    armorBonus: 0,
    hasCrown: false
  },
  {
    id: 'shadow',
    name: 'الظل',
    title: 'شبح الليل',
    desc: 'ملابس سوداء بالكامل مع وشاح قرمزي للتسلل.',
    primaryColor: 0x09090b,
    accentColor: 0xe62e3d,
    secondaryColor: 0x27272a,
    speedBonus: 1.06,
    armorBonus: 10,
    hasCrown: false
  }
];

export function buildCharacterRig(charConfig, castShadow = true) {
  const root = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: charConfig.primaryColor, roughness: 0.55 });
  const accentMat = new THREE.MeshStandardMaterial({ color: charConfig.accentColor, metalness: 0.6, roughness: 0.3 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe0ac8b, roughness: 0.6 });
  const darkMat = new THREE.MeshStandardMaterial({ color: charConfig.secondaryColor, roughness: 0.7 });

  // الجذع
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.34), bodyMat);
  torso.position.y = 1.18;
  torso.castShadow = castShadow;
  root.add(torso);

  // درع الصدر / الزينة الملكية
  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.48, 0.38), accentMat);
  vest.position.y = 1.24;
  vest.castShadow = castShadow;
  root.add(vest);

  // الرأس
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.78;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.42, 0.4), skinMat);
  head.castShadow = castShadow;
  headGroup.add(head);

  // نظارة / قناع تكتيكي
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.12), accentMat);
  visor.position.set(0, 0.04, -0.17);
  headGroup.add(visor);

  // تاج ملكي لشخصية مؤيد
  if (charConfig.hasCrown) {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.14, 6), accentMat);
    crown.position.y = 0.27;
    headGroup.add(crown);
  }
  root.add(headGroup);

  // الأطراف (أرجل وأذرع قابلة للتحريك)
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.78, 0.24), darkMat);
  leftLeg.position.set(-0.17, 0.4, 0);
  leftLeg.castShadow = castShadow;

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.78, 0.24), darkMat);
  rightLeg.position.set(0.17, 0.4, 0);
  rightLeg.castShadow = castShadow;

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.68, 0.2), bodyMat);
  leftArm.position.set(-0.43, 1.18, -0.05);
  leftArm.castShadow = castShadow;

  const rightArm = new THREE.Group();
  rightArm.position.set(0.43, 1.42, 0);
  const rightArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.64, 0.2), bodyMat);
  rightArmMesh.position.set(0, -0.26, -0.14);
  rightArmMesh.rotation.x = Math.PI / 3;
  rightArmMesh.castShadow = castShadow;
  rightArm.add(rightArmMesh);

  // نقطة تثبيت السلاح
  const weaponMount = new THREE.Group();
  weaponMount.position.set(-0.08, -0.35, -0.45);
  rightArm.add(weaponMount);

  root.add(leftLeg, rightLeg, leftArm, rightArm);

  return {
    root,
    torso,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    weaponMount
  };
}

export class PlayerController {
  constructor(scene, charConfig) {
    this.scene = scene;
    this.charConfig = charConfig;
    this.rig = buildCharacterRig(charConfig, true);
    this.scene.add(this.rig.root);

    this.position = new THREE.Vector3(0, 0, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.yaw = 0;
    this.pitch = 0.12;

    this.maxHp = 100;
    this.hp = 100;
    this.maxShield = 100;
    this.shield = 50 + (charConfig.armorBonus || 0);
    if (this.shield > 100) this.shield = 100;

    this.isGrounded = true;
    this.isCrouching = false;
    this.isSprinting = false;
    this.isAiming = false;
    this.inVehicle = false;
    this.alive = true;

    this.animTime = 0;
    this.recoilOffset = 0;

    // الأسلحة (خانتان)
    this.slots = [
      { id: 'pistol', ammo: WEAPON_CATALOG.pistol.magSize, reserve: 60 },
      null
    ];
    this.activeSlot = 0;
    this.fireCooldown = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.usedWeapons = new Set(['مسدس ملكي']);

    this.equipMesh();
  }

  get currentWeaponState() {
    return this.slots[this.activeSlot];
  }

  get currentWeaponSpec() {
    const st = this.currentWeaponState;
    return st ? WEAPON_CATALOG[st.id] : null;
  }

  equipMesh() {
    while (this.rig.weaponMount.children.length > 0) {
      this.rig.weaponMount.remove(this.rig.weaponMount.children[0]);
    }
    const st = this.currentWeaponState;
    if (st) {
      const mesh = createWeaponMesh(st.id);
      this.rig.weaponMount.add(mesh);
      this.weaponMesh = mesh;
      this.usedWeapons.add(WEAPON_CATALOG[st.id].name);
    } else {
      this.weaponMesh = null;
    }
  }

  pickupWeapon(weaponId) {
    const spec = WEAPON_CATALOG[weaponId];
    if (!spec) return false;

    // إذا كان نفس السلاح موجوداً، أضف ذخيرة
    for (let i = 0; i < 2; i++) {
      if (this.slots[i] && this.slots[i].id === weaponId) {
        this.slots[i].reserve += spec.magSize * 2;
        return true;
      }
    }

    // إذا كانت الخانة الثانية فارغة
    if (!this.slots[1]) {
      this.slots[1] = { id: weaponId, ammo: spec.magSize, reserve: spec.magSize * 2 };
      this.activeSlot = 1;
      this.reloading = false;
      this.equipMesh();
      return true;
    }

    // استبدال السلاح الحالي
    this.slots[this.activeSlot] = { id: weaponId, ammo: spec.magSize, reserve: spec.magSize * 2 };
    this.reloading = false;
    this.equipMesh();
    return true;
  }

  swapWeapon() {
    if (!this.slots[1]) return;
    this.activeSlot = this.activeSlot === 0 ? 1 : 0;
    this.reloading = false;
    this.equipMesh();
  }

  startReload(sound) {
    const st = this.currentWeaponState;
    const spec = this.currentWeaponSpec;
    if (!st || !spec || this.reloading) return;
    if (st.ammo >= spec.magSize || st.reserve <= 0) return;

    this.reloading = true;
    this.reloadTimer = spec.reloadTime;
    if (sound) sound.playReload();
  }

  takeDamage(amount) {
    if (!this.alive) return;
    let rem = amount;
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, rem * 0.7);
      this.shield = Math.max(0, this.shield - absorbed);
      rem -= absorbed;
    }
    this.hp = Math.max(0, this.hp - rem);
    if (this.hp <= 0) {
      this.alive = false;
    }
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  addShield(amount) {
    this.shield = Math.min(this.maxShield, this.shield + amount);
  }

  update(dt, moveInput, world, sound) {
    if (!this.alive) return;

    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.recoilOffset > 0) this.recoilOffset = Math.max(0, this.recoilOffset - dt * 0.35);

    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.reloading = false;
        const st = this.currentWeaponState;
        const spec = this.currentWeaponSpec;
        if (st && spec) {
          const needed = spec.magSize - st.ammo;
          const load = Math.min(needed, st.reserve);
          st.ammo += load;
          st.reserve -= load;
        }
      }
    }

    if (this.inVehicle) {
      this.rig.root.visible = false;
      return;
    }
    this.rig.root.visible = true;

    // حساب اتجاه الحركة نسبةً لزاوية الكاميرا
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    const moveDir = new THREE.Vector3()
      .addScaledVector(forward, moveInput.y)
      .addScaledVector(right, moveInput.x);

    const isMoving = moveDir.lengthSq() > 0.01;
    if (isMoving) moveDir.normalize();

    let speed = 7.2 * this.charConfig.speedBonus;
    if (this.isCrouching) speed *= 0.55;
    else if (this.isSprinting && isMoving && !this.isAiming) speed *= 1.48;
    if (this.isAiming) speed *= 0.65;

    this.velocity.x = moveDir.x * speed;
    this.velocity.z = moveDir.z * speed;

    // الجاذبية والقفز
    this.velocity.y -= 24 * dt;
    this.position.addScaledVector(this.velocity, dt);

    const groundY = world.getTerrainHeight(this.position.x, this.position.z);
    if (this.position.y <= groundY) {
      this.position.y = groundY;
      this.velocity.y = 0;
      this.isGrounded = true;
    }

    // تصادم مع المباني وحدود الجزيرة
    world.resolveCollisions(this.position, 0.55);

    // تحديث موقع واتجاه المجسم
    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = this.yaw;

    // تحريك الأطراف (Idle / Walk / Sprint / Crouch)
    this.animTime += dt * (isMoving ? (this.isSprinting ? 14 : 9) : 2.5);
    const crouchOffset = this.isCrouching ? -0.32 : 0;
    this.rig.torso.position.y = 1.18 + crouchOffset;
    this.rig.headGroup.position.y = 1.78 + crouchOffset;

    if (isMoving) {
      const swing = Math.sin(this.animTime) * (this.isSprinting ? 0.75 : 0.45);
      this.rig.leftLeg.rotation.x = swing;
      this.rig.rightLeg.rotation.x = -swing;
      this.rig.leftArm.rotation.x = -swing * 0.6;
      if (this.isGrounded && sound) {
        sound.playFootstep(dt, this.isSprinting);
      }
    } else {
      // حركة الوقوف (تنفس خفيف)
      this.rig.leftLeg.rotation.x = 0;
      this.rig.rightLeg.rotation.x = 0;
      this.rig.torso.position.y += Math.sin(this.animTime) * 0.015;
    }

    // حركة ارتداد الذراع اليمنى عند الإطلاق
    this.rig.rightArm.rotation.x = this.recoilOffset * 2.4;
  }

  jump() {
    if (this.isGrounded && !this.inVehicle) {
      this.velocity.y = 9.5;
      this.isGrounded = false;
      this.isCrouching = false;
    }
  }
}
