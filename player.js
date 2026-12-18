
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

  const oval=(w,h,d)=>new THREE.SphereGeometry(1,14,10).scale(w/2,h/2,d/2);
  const torso = new THREE.Mesh(
    oval(0.62, 0.78, 0.34),
    bodyMat
  );
  torso.position.y = 1.18;
  torso.castShadow = castShadow;
  root.add(torso);

  const vest = new THREE.Mesh(
    oval(0.66, 0.48, 0.38),
    accentMat
  );
  vest.position.y = 1.24;
  vest.castShadow = castShadow;
  root.add(vest);

  const headGroup = new THREE.Group();
  headGroup.position.y = 1.78;

  const head = new THREE.Mesh(
    oval(0.4, 0.42, 0.4),
    skinMat
  );
  head.castShadow = castShadow;
  headGroup.add(head);

  const visor = new THREE.Mesh(
    oval(0.42, 0.11, 0.12),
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

  const cap=new THREE.Mesh(new THREE.SphereGeometry(.215,16,8,0,Math.PI*2,0,1.42),darkMat);
  cap.position.y=.055;headGroup.add(cap);
  const mask=new THREE.Mesh(oval(.32,.23,.22),darkMat);
  mask.position.set(0,-.08,-.096);headGroup.add(mask);
  for(const side of [-1,1]){
    const strap=new THREE.Mesh(new THREE.CapsuleGeometry(.035,.38,3,8),darkMat);
    strap.position.set(.155*side,.075,-.142);strap.rotation.z=side*-.18;torso.add(strap);
    const pouch=new THREE.Mesh(oval(.16,.19,.1),bodyMat);
    pouch.position.set(.095*side,-.04,-.17);vest.add(pouch);
  }
  torso.attach(vest);
  root.add(headGroup);

  const leftLeg = new THREE.Mesh(
    new THREE.CapsuleGeometry(.118,.55,4,10),
    darkMat
  );
  leftLeg.position.set(-0.17, 0.4, 0);
  leftLeg.castShadow = castShadow;

  const rightLeg = new THREE.Mesh(
    new THREE.CapsuleGeometry(.118,.55,4,10),
    darkMat
  );
  rightLeg.position.set(0.17, 0.4, 0);
  rightLeg.castShadow = castShadow;

  const leftArm = new THREE.Mesh(
    new THREE.CapsuleGeometry(.097,.49,4,10),
    bodyMat
  );
  leftArm.position.set(-0.43, 1.18, -0.05);
  leftArm.castShadow = castShadow;

  const rightArm = new THREE.Group();
  rightArm.position.set(0.43, 1.42, 0);

  const rightArmMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(.097,.45,4,10),
    bodyMat
  );
  rightArmMesh.position.set(0, -0.26, -0.14);
  rightArmMesh.rotation.x = Math.PI / 3;
  rightArmMesh.castShadow = castShadow;
  rightArm.add(rightArmMesh);

  const weaponMount = new THREE.Group();
  weaponMount.position.set(-0.08, -0.35, -0.45);
  rightArm.add(weaponMount);

  for(const leg of [leftLeg,rightLeg]){
    leg.geometry.translate(0,-.32,0);leg.position.y+=.32;
    const boot=new THREE.Mesh(oval(.235,.18,.36),darkMat);
    boot.position.set(0,-.63,-.05);leg.add(boot);
    const pad=new THREE.Mesh(oval(.2,.21,.10),bodyMat);
    pad.position.set(0,-.31,-.095);leg.add(pad);
  }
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

// إنشاء ذراعين ويدين مرتبطتين بالسلاح
function createFirstPersonArms(charConfig) {
  const group = new THREE.Group();

  const weaponMount = new THREE.Group();

  // موضع السلاح أمام الكاميرا
  weaponMount.position.set(0.10, -0.30, -0.92);
  weaponMount.rotation.set(-0.025, -0.035, -0.025);

  group.add(weaponMount);

  group.userData.weaponMount = weaponMount;
  group.userData.leftArm = null;
  group.userData.rightArm = null;

  return group;
}

// إنشاء قطعة ذراع ناعمة بين نقطتين
function createArmSegment(start, end, radiusStart, radiusEnd, material) {
  const direction = new THREE.Vector3().subVectors(end, start);
  const length = direction.length();

  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(
      radiusEnd,
      radiusStart,
      length,
      16,
      1
    ),
    material
  );

  mesh.position.copy(start).add(end).multiplyScalar(0.5);

  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.normalize()
  );

  mesh.castShadow = false;
  mesh.receiveShadow = false;

  return mesh;
}

// إضافة يدين حسب نوع السلاح
function attachWeaponHands(weaponMount, charConfig, weaponId) {
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: charConfig.primaryColor,
    roughness: 0.8
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe0ac8b,
    roughness: 0.85
  });

  const cuffMat = new THREE.MeshStandardMaterial({
    color: charConfig.accentColor,
    metalness: 0.25,
    roughness: 0.55
  });

  const handGroups = [];

  const isPistol = weaponId === 'pistol';

  // إضافة كف اليد والأصابع
  function createHand() {
    const hand = new THREE.Group();

    const palm = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 16, 12),
      skinMat
    );

    palm.scale.set(0.9, 1.1, 0.85);
    hand.add(palm);

    // أصابع ملتفة حول المقبض
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.027;

      const finger = createArmSegment(
        new THREE.Vector3(x, -0.025, -0.025),
        new THREE.Vector3(x, -0.055, -0.075),
        0.018,
        0.014,
        skinMat
      );

      hand.add(finger);
    }

    // الإبهام
    hand.add(
      createArmSegment(
        new THREE.Vector3(-0.055, 0.015, 0),
        new THREE.Vector3(-0.07, -0.025, -0.045),
        0.026,
        0.019,
        skinMat
      )
    );

    return hand;
  }

  // إنشاء ذراع كامل ينتهي عند اليد
  function createArm(side, handPosition, elbowPosition, shoulderPosition) {
    const arm = new THREE.Group();

    const shoulder = new THREE.Vector3(...shoulderPosition);
    const elbow = new THREE.Vector3(...elbowPosition);
    const wrist = new THREE.Vector3(...handPosition);

    arm.add(
      createArmSegment(
        shoulder,
        elbow,
        0.105,
        0.09,
        sleeveMat
      )
    );

    arm.add(
      createArmSegment(
        elbow,
        wrist,
        0.09,
        0.068,
        sleeveMat
      )
    );

    const elbowJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 16, 12),
      sleeveMat
    );

    elbowJoint.position.copy(elbow);
    arm.add(elbowJoint);

    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.071, 0.071, 0.065, 16),
      cuffMat
    );

    cuff.position.copy(wrist);
    cuff.rotation.x = Math.PI / 2;
    arm.add(cuff);

    const hand = createHand();

    hand.position.copy(wrist);
    hand.position.z -= 0.045;

    if (side === 'left') {
      hand.rotation.set(-0.45, 0.15, -0.15);
    } else {
      hand.rotation.set(-0.3, -0.12, 0.12);
    }

    arm.add(hand);

    weaponMount.add(arm);
    handGroups.push(arm);

    return arm;
  }

  // اليد اليمنى: تمسك مقبض السلاح
  const rightArm = createArm(
    'right',
    [0.015, -0.105, 0.13],
    [0.28, -0.25, 0.30],
    [0.53, -0.48, 0.43]
  );

  // المسدس يحتاج يد واحدة فقط
  let leftArm = null;

  if (!isPistol) {
    let supportZ = -0.30;

    if (weaponId === 'sniper') {
      supportZ = -0.48;
    }

    if (weaponId === 'shotgun') {
      supportZ = -0.28;
    }

    // اليد اليسرى تسند مقدمة السلاح من الأسفل
    leftArm = createArm(
      'left',
      [0.005, -0.105, supportZ],
      [-0.24, -0.28, supportZ + 0.12],
      [-0.52, -0.49, supportZ + 0.30]
    );
  }

  return {
    leftArm,
    rightArm
  };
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
    this.gear={bag:0,helmet:0,armor:0,scope:0,mag:0};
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
    if(!st)return null;
    const spec=WEAPON_CATALOG[st.id];
    if(!this.gear.mag)return spec;
    return {...spec,magSize:Math.ceil(spec.magSize*1.3)};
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
      const mesh = createWeaponMesh(st.id,this.gear.scope);

      this.rig.weaponMount.add(mesh);
      this.weaponMesh = mesh;

      const fpMesh = createWeaponMesh(st.id,this.gear.scope);

      fpMesh.scale.setScalar(1.35);
      fpMesh.position.set(0, 0, 0);

      fpMount.add(fpMesh);

      this.firstPersonWeaponMesh = fpMesh;

      // تركيب اليدين على نفس مجموعة السلاح
      const hands = attachWeaponHands(
        fpMount,
        this.charConfig,
        st.id
      );

      this.firstPersonRig.userData.leftArm = hands.leftArm;
      this.firstPersonRig.userData.rightArm = hands.rightArm;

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
    if (!this.alive || this.adminGod) return;

    let rem = amount*(1-.055*this.gear.armor-.035*this.gear.helmet);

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

    const steps=Math.max(1,Math.ceil(Math.max(Math.hypot(this.velocity.x,this.velocity.z)*dt/.10,dt/.01)));
    const body=this.isCrouching?1.25:1.8, radius=.34;
    for(let i=0;i<steps;i++){
      const t=dt/steps, oldY=this.position.y, grounded=this.isGrounded;
      const step=grounded&&this.velocity.y<=0?.38:0;
      this.velocity.y-=24*t;
      let nextY=oldY+this.velocity.y*t;
      const y=Math.max(oldY,nextY);
      const move=(axis,delta)=>{
        const x=this.position.x+(axis==='x'?delta:0),z=this.position.z+(axis==='z'?delta:0);
        if(!world.playerBlocked(x,z,y,radius,body,step,this.position.x,this.position.z))this.position[axis]+=delta;
      };
      const dx=this.velocity.x*t,dz=this.velocity.z*t;
      if(!world.playerBlocked(this.position.x+dx,this.position.z+dz,y,radius,body,step,this.position.x,this.position.z)){
        this.position.x+=dx;this.position.z+=dz;
      }else if(Math.abs(dx)>=Math.abs(dz)){move('x',dx);move('z',dz);}
      else{move('z',dz);move('x',dx);}
      if(this.velocity.y>0){
        const ceiling=world.ceilingHeight(this.position.x,this.position.z,oldY,oldY+body);
        if(nextY+body>ceiling){nextY=Math.max(oldY,ceiling-body);this.velocity.y=0;}
      }
      this.isGrounded=false;
      if(this.velocity.y<=0){
        const support=world.playerSupport(this.position.x,this.position.z,oldY,step+.025);
        if(nextY<=support+.005){nextY=support;this.velocity.y=0;this.isGrounded=true;}
      }
      this.position.y=nextY;
    }

    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = this.yaw;

    this.animTime += dt * (
      isMoving ? (this.isSprinting ? 14 : 9) : 2.5
    );

    const crouchOffset = this.isCrouching ? -0.32 : 0;

    this.rig.torso.position.y = 1.18 + crouchOffset;
    this.rig.headGroup.position.y = 1.78 + crouchOffset;

    this.stride=THREE.MathUtils.damp(this.stride||0,isMoving?1:0,12,dt);
    const bob=this.stride*Math.abs(Math.sin(this.animTime))*(this.isAiming?.009:.035);
    this.rig.torso.position.y+=bob;this.rig.headGroup.position.y+=bob;
    this.rig.torso.rotation.y=Math.cos(this.animTime)*.09*this.stride;
    if (this.stride>.01) {
      const swing = Math.sin(this.animTime) *
        (this.isSprinting ? 0.65 : 0.38)*this.stride;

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

    // حركة السلاح واليدين كمجموعة واحدة
    const fpArms = this.firstPersonRig.userData;

    const walkBob = isMoving
      ? Math.sin(this.animTime * 1.5) * 0.012
      : Math.sin(this.animTime) * 0.004;

    this.firstPersonRig.position.y = walkBob;

    if (this.isSprinting && isMoving && !this.isAiming) {
      this.firstPersonRig.position.y -= 0.035;
    }

    // ارتداد خفيف عند إطلاق النار
    this.firstPersonRig.userData.weaponMount.position.y =
      -0.30 - this.recoilOffset * 0.08;

    this.firstPersonRig.userData.weaponMount.rotation.x =
      -0.025 - this.recoilOffset * 0.35;

    if (this.reloading) {
      this.firstPersonRig.rotation.x =
        Math.sin(this.reloadTimer * 5) * 0.035;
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
