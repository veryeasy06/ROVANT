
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

  const bodyMat = new THREE.MeshStandardMaterial({
    color: charConfig.primaryColor,
    roughness: 0.55
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: charConfig.accentColor,
    metalness: 0.6,
    roughness: 0.3
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe0ac8b,
    roughness: 0.6
  });

  const darkMat = new THREE.MeshStandardMaterial({
    color: charConfig.secondaryColor,
    roughness: 0.7
  });

  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.78, 0.34),
    bodyMat
  );
  torso.position.y = 1.18;
  torso.castShadow = castShadow;
  root.add(torso);

  const vest = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, 0.48, 0.38),
    accentMat
  );
  vest.position.y = 1.24;
  vest.castShadow = castShadow;
  root.add(vest);

  const headGroup = new THREE.Group();
  headGroup.position.y = 1.78;

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.42, 0.4),
    skinMat
  );
  head.castShadow = castShadow;
  headGroup.add(head);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.11, 0.12),
    accentMat
  );
  visor.position.set(0, 0.04, -0.17);
  headGroup.add(visor);

  if (charConfig.hasCrown) {
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.18, 0.14, 6),
      accentMat
    );
    crown.position.y = 0.27;
    headGroup.add(crown);
  }

  root.add(headGroup);

  const leftLeg = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.78, 0.24),
    darkMat
  );
  leftLeg.position.set(-0.17, 0.4, 0);
  leftLeg.castShadow = castShadow;

  const rightLeg = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.78, 0.24),
    darkMat
  );
  rightLeg.position.set(0.17, 0.4, 0);
  rightLeg.castShadow = castShadow;

  const leftArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.68, 0.2),
    bodyMat
  );
  leftArm.position.set(-0.43, 1.18, -0.05);
  leftArm.castShadow = castShadow;

  const rightArm = new THREE.Group();
  rightArm.position.set(0.43, 1.42, 0);

  const rightArmMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.64, 0.2),
    bodyMat
  );
  rightArmMesh.position.set(0, -0.26, -0.14);
  rightArmMesh.rotation.x = Math.PI / 3;
  rightArmMesh.castShadow = castShadow;
  rightArm.add(rightArmMesh);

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

// إنشاء ذراع ويد ناعمة لمنظور الشخص الأول
function createFirstPersonArms(charConfig) {
  const group = new THREE.Group();

  const sleeveMat = new THREE.MeshStandardMaterial({
    color: charConfig.primaryColor,
    roughness: 0.82
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe0ac8b,
    roughness: 0.8
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: charConfig.accentColor,
    metalness: 0.25,
    roughness: 0.55
  });

  const darkMat = new THREE.MeshStandardMaterial({
    color: charConfig.secondaryColor,
    roughness: 0.8
  });

  // إنشاء جزء أسطواني ناعم بين نقطتين
  function makeSegment(start, end, radiusStart, radiusEnd, material) {
    const direction = new THREE.Vector3().subVectors(end, start);
    const length = direction.length();

    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(
        radiusEnd,
        radiusStart,
        length,
        12,
        1
      ),
      material
    );

    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.normalize()
    );

    return mesh;
  }

  function makeJoint(position, radius, material) {
    const joint = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 14, 12),
      material
    );

    joint.position.copy(position);
    return joint;
  }

  function makeHand(position, rotationZ = 0) {
    const hand = new THREE.Group();
    hand.position.copy(position);
    hand.rotation.z = rotationZ;

    // راحة اليد
    const palm = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 16, 12),
      skinMat
    );

    palm.scale.set(0.9, 1.15, 1.05);
    hand.add(palm);

    // الإبهام
    const thumb = makeSegment(
      new THREE.Vector3(-0.055, 0.015, -0.015),
      new THREE.Vector3(-0.095, -0.025, -0.045),
      0.035,
      0.026,
      skinMat
    );
    hand.add(thumb);

    // أصابع مبسطة منحنية للإمساك بالسلاح
    for (let i = 0; i < 3; i++) {
      const offset = (i - 1) * 0.035;

      const finger = makeSegment(
        new THREE.Vector3(offset, -0.045, -0.025),
        new THREE.Vector3(offset + 0.01, -0.065, -0.09),
        0.022,
        0.018,
        skinMat
      );

      hand.add(finger);
    }

    // مفاصل الأصابع
    hand.add(
      makeJoint(
        new THREE.Vector3(0.01, -0.065, -0.09),
        0.019,
        skinMat
      )
    );

    return hand;
  }

  // الكتف إلى الرسغ
  function makeArm(start, elbow, wrist, side) {
    const arm = new THREE.Group();

    const localStart = start.clone();
    const localElbow = elbow.clone();
    const localWrist = wrist.clone();

    // الجزء العلوي من الكم
    const upperSleeve = makeSegment(
      localStart,
      localElbow,
      0.105,
      0.09,
      sleeveMat
    );

    // الجزء السفلي من الكم
    const lowerSleeve = makeSegment(
      localElbow,
      localWrist,
      0.09,
      0.07,
      sleeveMat
    );

    arm.add(upperSleeve, lowerSleeve);

    // مفصل الكوع
    arm.add(makeJoint(localElbow, 0.091, sleeveMat));

    // حافة الكم عند المعصم
    const cuff = makeSegment(
      localWrist.clone().add(new THREE.Vector3(0, 0.025, 0)),
      localWrist.clone().add(new THREE.Vector3(0, -0.025, 0)),
      0.075,
      0.075,
      accentMat
    );

    arm.add(cuff);

    // اليد
    const handPosition = localWrist.clone();
    handPosition.z -= 0.015;
    handPosition.y -= 0.055;

    const hand = makeHand(
      handPosition,
      side === 'left' ? -0.12 : 0.12
    );

    arm.add(hand);

    group.add(arm);
    return arm;
  }

  // الذراع اليسرى: تتجه نحو مقدمة السلاح
  const leftArm = makeArm(
    new THREE.Vector3(-0.48, -0.48, -0.63),
    new THREE.Vector3(-0.34, -0.35, -0.95),
    new THREE.Vector3(-0.13, -0.31, -1.27),
    'left'
  );

  // الذراع اليمنى: تمسك مقبض السلاح
  const rightArm = makeArm(
    new THREE.Vector3(0.48, -0.48, -0.63),
    new THREE.Vector3(0.36, -0.37, -0.82),
    new THREE.Vector3(0.17, -0.39, -0.96),
    'right'
  );

  // قاعدة السلاح في منظور الشخص الأول
  const weaponMount = new THREE.Group();

  weaponMount.position.set(0.08, -0.29, -1.02);
  weaponMount.rotation.set(0, 0.02, 0);

  group.add(weaponMount);

  group.userData.leftArm = leftArm;
  group.userData.rightArm = rightArm;
  group.userData.weaponMount = weaponMount;

  return group;
}

export class PlayerController {
  constructor(scene, charConfig) {
    this.scene = scene;
    this.charConfig = charConfig;

    this.rig = buildCharacterRig(charConfig, true);
    this.scene.add(this.rig.root);

    this.firstPersonRig = createFirstPersonArms(charConfig);
    this.firstPersonRig.visible = false;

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

    const fpMount = this.firstPersonRig.userData.weaponMount;

    while (fpMount.children.length > 0) {
      fpMount.remove(fpMount.children[0]);
    }

    const st = this.currentWeaponState;

    if (st) {
      const mesh = createWeaponMesh(st.id);
      this.rig.weaponMount.add(mesh);
      this.weaponMesh = mesh;

      const fpMesh = createWeaponMesh(st.id);

      // حجم السلاح في منظور الشخص الأول
      fpMesh.scale.setScalar(1.2);
      fpMesh.position.set(0, 0, 0);

      fpMount.add(fpMesh);
      this.firstPersonWeaponMesh = fpMesh;

      this.usedWeapons.add(WEAPON_CATALOG[st.id].name);
    } else {
      this.weaponMesh = null;
      this.firstPersonWeaponMesh = null;
    }
  }

  pickupWeapon(weaponId) {
    const spec = WEAPON_CATALOG[weaponId];
    if (!spec) return false;

    for (let i = 0; i < 2; i++) {
      if (this.slots[i] && this.slots[i].id === weaponId) {
        this.slots[i].reserve += spec.magSize * 2;
        return true;
      }
    }

    if (!this.slots[1]) {
      this.slots[1] = {
        id: weaponId,
        ammo: spec.magSize,
        reserve: spec.magSize * 2
      };

      this.activeSlot = 1;
      this.reloading = false;
      this.equipMesh();
      return true;
    }

    this.slots[this.activeSlot] = {
      id: weaponId,
      ammo: spec.magSize,
      reserve: spec.magSize * 2
    };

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

    if (this.fireCooldown > 0) {
      this.fireCooldown -= dt;
    }

    if (this.recoilOffset > 0) {
      this.recoilOffset = Math.max(0, this.recoilOffset - dt * 0.35);
    }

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
      this.firstPersonRig.visible = false;
      return;
    }

    this.rig.root.visible = true;

    const forward = new THREE.Vector3(
      -Math.sin(this.yaw), 0, -Math.cos(this.yaw)
    );

    const right = new THREE.Vector3(
      Math.cos(this.yaw), 0, -Math.sin(this.yaw)
    );

    const moveDir = new THREE.Vector3()
      .addScaledVector(forward, moveInput.y)
      .addScaledVector(right, moveInput.x);

    const isMoving = moveDir.lengthSq() > 0.01;

    if (isMoving) moveDir.normalize();

    let speed = 7.2 * this.charConfig.speedBonus;

    if (this.isCrouching) {
      speed *= 0.55;
    } else if (this.isSprinting && isMoving && !this.isAiming) {
      speed *= 1.48;
    }

    if (this.isAiming) speed *= 0.65;

    this.velocity.x = moveDir.x * speed;
    this.velocity.z = moveDir.z * speed;

    this.velocity.y -= 24 * dt;
    this.position.addScaledVector(this.velocity, dt);

    const groundY = world.getTerrainHeight(
      this.position.x,
      this.position.z
    );

    if (this.position.y <= groundY) {
      this.position.y = groundY;
      this.velocity.y = 0;
      this.isGrounded = true;
    }

    world.resolveCollisions(this.position, 0.55);

    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = this.yaw;

    this.animTime += dt * (
      isMoving ? (this.isSprinting ? 14 : 9) : 2.5
    );

    const crouchOffset = this.isCrouching ? -0.32 : 0;

    this.rig.torso.position.y = 1.18 + crouchOffset;
    this.rig.headGroup.position.y = 1.78 + crouchOffset;

    if (isMoving) {
      const swing = Math.sin(this.animTime) *
        (this.isSprinting ? 0.75 : 0.45);

      this.rig.leftLeg.rotation.x = swing;
      this.rig.rightLeg.rotation.x = -swing;
      this.rig.leftArm.rotation.x = -swing * 0.6;

      if (this.isGrounded && sound) {
        sound.playFootstep(dt, this.isSprinting);
      }
    } else {
      this.rig.leftLeg.rotation.x = 0;
      this.rig.rightLeg.rotation.x = 0;
      this.rig.torso.position.y += Math.sin(this.animTime) * 0.015;
    }

    this.rig.rightArm.rotation.x = this.recoilOffset * 2.4;

    // حركة الذراعين والسلاح في منظور الشخص الأول
    const fpArms = this.firstPersonRig.userData;

    const walkBob = isMoving
      ? Math.sin(this.animTime * 1.5) * 0.018
      : Math.sin(this.animTime) * 0.006;

    this.firstPersonRig.position.y = walkBob;

    fpArms.leftArm.rotation.x = this.recoilOffset * 0.8;
    fpArms.rightArm.rotation.x = this.recoilOffset * 1.2;

    if (this.isSprinting && isMoving && !this.isAiming) {
      this.firstPersonRig.position.y -= 0.045;
    }

    if (this.reloading) {
      this.firstPersonRig.rotation.x =
        Math.sin(this.reloadTimer * 5) * 0.06;
    } else {
      this.firstPersonRig.rotation.x = 0;
    }
  }

  jump() {
    if (this.isGrounded && !this.inVehicle) {
      this.velocity.y = 9.5;
      this.isGrounded = false;
      this.isCrouching = false;
    }
  }
}
