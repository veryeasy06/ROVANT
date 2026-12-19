import {human,animateHuman} from './avatar.js';
import {clearEquipment} from './performance.js';

import * as THREE from 'three';
import { WEAPON_CATALOG, createWeaponMesh } from './weapons.js';

export const CHARACTERS = [
  {
    id: 'scout',
    name: 'الكشّاف',
    title: 'فريق روفان',
    desc: 'زي ميداني أسود وحقيبة زيتونية وسماعات.',
    primaryColor: 0x202328,
    accentColor: 0xf5b942,
    secondaryColor: 0x282b2e,
    speedBonus: 1.0,
    armorBonus: 15,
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
  }
];

// Each articulated section is one coloured mesh, shared by all bots in that outfit.
const outfits = new Map();
export function buildCharacterRig(config, castShadow = true, detailed=true) {
  const skin=detailed&&human(config,castShadow);
  if(skin)return skin;
  const cached=outfits.get(config.id);
  if(cached){
    const root=cached.clone();
    root.traverse(o=>{if(o.isMesh)o.castShadow=castShadow;});
    const rig=rigBones(root);
    rig.armor.visible=rig.helmet.visible=false;
    return rig;
  }
  const root=new THREE.Group();
  const cloth=config.primaryColor, gold=config.accentColor, trim=config.secondaryColor;
  const black=0x161d23, webbing=0x565743, boot=0x302c28, leather=0x6f5035;
  const fabric=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78});
  function bone(parent,name,x,y,z){
    const joint=new THREE.Group();
    joint.name=name;
    joint.position.set(x,y,z);
    parent.add(joint);
    return joint;
  }
  // Sections are tapered elliptical rings. Keep hard edges on buckles and pads.
  function section(parent,draw){
    const positions=[],colors=[],indices=[];
    function add(geo,color,x,y,z,rx=0,ry=0,rz=0){
      geo.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
      const offset=positions.length/3,c=new THREE.Color(color);
      positions.push(...geo.attributes.position.array);
      for(let i=0;i<geo.attributes.position.count;i++)colors.push(c.r,c.g,c.b);
      for(const index of geo.index.array)indices.push(index+offset);
      geo.dispose();
    }
    const oval=(color,x,y,z,w,h,d,rx,ry,rz)=>add(new THREE.SphereGeometry(1,12,8).scale(w,h,d),color,x,y,z,rx,ry,rz);
    const box=(color,x,y,z,w,h,d,rx,ry,rz)=>add(new THREE.BoxGeometry(w,h,d),color,x,y,z,rx,ry,rz);
    const profile=(color,depth,...rings)=>add(new THREE.LatheGeometry(rings.map(([y,r])=>new THREE.Vector2(r,y)),14).scale(1,1,depth),color,0,0,0);
    draw(oval,box,profile);
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,fabric);
    mesh.castShadow=castShadow;
    mesh.receiveShadow=true;
    parent.add(mesh);
  }
  const torso=bone(root,'torso',0,1.23,0);
  section(torso,(oval,box,profile)=>{
    profile(cloth,.72,[-.42,0],[-.38,.153],[-.3,.179],[-.17,.146],[.03,.205],[.16,.225],[.22,.165],[.25,.075],[.33,.065],[.33,0]);
    profile(black,.8,[-.27,.16],[-.26,.184],[-.195,.182],[-.19,.16]);
    profile(webbing,.77,[-.15,.155],[-.135,.19],[.09,.22],[.17,.195],[.2,.12]);
    oval(trim,0,.242,0,.124,.057,.121);
    for(const side of [-1,1]){
      box(black,side*.133,.055,.121,.052,.37,.049,0,0,-side*.12);
      box(leather,side*.17,-.227,.01,.067,.105,.135);
      box(black,side*.113,.025,-.13,.064,.355,.043,0,0,-side*.15);
      box(cloth,side*.07,-.047,-.156,.115,.154,.075);
      box(webbing,side*.07,-.008,-.2,.115,.05,.023);
    }
    box(gold,0,-.229,-.147,.078,.047,.012);
  });
  const armor=bone(torso,'armor',0,0,0);
  section(armor,(oval,box)=>{
    oval(black,0,.04,-.122,.18,.185,.068);
    for(const sign of [-1,1])oval(webbing,sign*.216,.141,0,.093,.078,.12);
  });
  const pack=bone(torso,'pack',0,.02,.13);
  section(pack,(oval,box)=>{
    oval(0x44482f,0,0,.07,.19,.252,.12);
    for(const side of [-1,1]){
      oval(0x4e5137,side*.15,.047,-.11,.037,.206,.162,-.26,0,side*.12);
      box(0x686647,side*.129,-.028,.17,.05,.28,.056);
      for(let i=0;i<4;i++)box(0x353823,side*.129,-.124+i*.064,.201,.057,.013,.011);
    }
    oval(0x696941,0,.036,.127,.176,.185,.078);
    for(const side of [-1,1]){
      oval(webbing,side*.164,-.065,.108,.054,.114,.068);
      box(black,side*.17,-.054,.161,.055,.021,.018);
    }
    box(0x535234,0,.003,.179,.249,.27,.072);
    oval(webbing,0,.131,.134,.165,.084,.085);
    box(0x393e29,0,-.105,.209,.249,.081,.05);
    for(const side of [-1,1]){
      box(black,side*.088,.005,.222,.022,.318,.026);
      box(0xae9672,side*.088,.087,.236,.032,.025,.012);
    }
    for(let i=0;i<3;i++)box(0x585738,0,-.167+i*.036,.239,.232,.021,.009);
    // Embroidered insignia on the upper fastening patch.
    box(0x373d29,0,.028,.221,.106,.105,.007);
    box(gold,-.041,.018,.229,.019,.112,.012);
    box(gold,0,.067,.229,.098,.018,.012);
    box(gold,.038,.038,.229,.018,.056,.012);
    box(gold,0,.014,.229,.09,.017,.012);
    box(gold,.024,-.014,.229,.018,.077,.012,0,0,.7);
  });
  const head=bone(torso,'headGroup',0,.404,-.021);
  section(head,(oval,box,profile)=>{
    // Neck, jaw, hairline and curved baseball cap with an inset rear strap.
    oval(0xb37750,0,-.136,.009,.075,.083,.079);
    profile(0xc98964,1.15,[-.131,.046],[-.102,.084],[-.052,.102],[.041,.111],[.099,.078]);
    oval(0x33251f,0,.006,.045,.106,.099,.09);
    oval(0xaf7154,0,-.021,-.12,.018,.026,.024);
    oval(0x1b2026,0,.083,.002,.123,.092,.145);
    oval(0x191d20,0,.052,-.138,.122,.011,.095,.09);
    oval(black,0,.169,.002,.016,.008,.016);
    box(0x252929,0,.041,.133,.115,.019,.011);
    box(0x77756d,.033,.04,.142,.021,.015,.006);
    for(const s of [-1,1]){
      oval(0x2f221d,s*.047,.002,-.11,.012,.006,.005);
      oval(0x452e22,s*.047,.02,-.11,.027,.006,.005,0,-s*.25,-s*.09);
      oval(black,s*.117,-.012,.01,.031,.072,.058);
      oval(0x32363a,s*.139,-.01,.01,.024,.055,.047);
      oval(0x171b21,s*.151,-.01,.01,.016,.044,.034);
      for(let i=0;i<9;i++){
        const a=(i+.5)*Math.PI/18;
        box(black,s*.136*Math.cos(a),.018+.17*Math.sin(a),0,.016,.034,.032,0,0,s*a);
      }
    }
  });
  const helmet=bone(head,'helmet',0,0,0);
  section(helmet,(oval,box)=>{
    oval(webbing,0,.084,.012,.145,.115,.158);
    box(black,0,.073,-.126,.22,.035,.088);
    box(gold,0,.115,.154,.062,.022,.01);
  });
  for(const sign of [-1,1]){
    const side=sign<0?'left':'right';
    const thigh=bone(root,side+'Leg',sign*.102,.885,0);
    section(thigh,(oval,box,profile)=>{
      profile(cloth,.97,[-.393,.061],[-.32,.076],[-.28,.083],[-.26,.078],[-.14,.096],[0,.098],[.057,.078],[.068,0]);
      profile(black,1,[-.213,.094],[-.18,.095]);
      box(webbing,sign*.089,-.17,.016,.044,.135,.126);
      box(black,sign*.108,-.134,.016,.022,.038,.131);
    });
    const shin=bone(thigh,side+'Shin',0,-.392,0);
    section(shin,(oval,box,profile)=>{
      profile(cloth,1.06,[-.36,.05],[-.235,.064],[-.161,.079],[-.074,.068],[.02,.068]);
      oval(black,0,0,-.04,.082,.103,.069);
      oval(webbing,0,0,-.09,.062,.069,.025);
      profile(boot,1.06,[-.46,.071],[-.31,.077],[-.295,.089],[-.263,.085],[-.257,.06]);
      oval(boot,0,-.42,-.056,.08,.074,.146);
      oval(black,0,-.462,-.055,.082,.031,.147);
    });
    const arm=bone(torso,side+'Arm',sign*.228,.164,0);
    section(arm,(oval,box)=>{
      oval(cloth,sign*.016,-.084,.007,.081,.145,.091,-.09);
      oval(cloth,sign*.028,-.154,0,.082,.052,.093);
      oval(0xb97a53,sign*.028,-.229,.013,.067,.103,.068);
      oval(0xcc8a61,sign*.013,-.27,-.109,.058,.06,.153,0,sign*.14);
      oval(black,-sign*.007,-.27,-.211,.059,.062,.043);
      oval(boot,-sign*.02,-.257,-.258,.052,.061,.076);
      for(let i=0;i<4;i++)oval(0x453b31,-sign*.047,-.292+.023*i,-.301,.029,.013,.031);
    });
    if(sign>0)bone(arm,'weaponMount',-.03,-.183,-.336);
  }
  outfits.set(config.id,root.clone());
  const rig=rigBones(root);
  rig.armor.visible=rig.helmet.visible=false;
  return rig;
}

function rigBones(root){
  const rig={root};
  root.traverse(node=>{if(node.name)rig[node.name]=node;});
  return rig;
}

export function poseCharacter(rig,phase,stride,sprint,crouch,aim){
  if(rig.mixer)return animateHuman(rig,phase,stride,sprint,crouch,aim);
  const wave=Math.sin(phase)*stride;
  const swing=wave*(sprint?.63:aim?.25:.41);
  const bend=crouch*.89;
  const bob=Math.abs(wave)*(aim?.008:.026);
  const hip=.885-.30*crouch+bob;
  for(const side of [-1,1]){
    const leg=side<0?rig.leftLeg:rig.rightLeg;
    const knee=side<0?rig.leftShin:rig.rightShin;
    leg.position.y=hip;
    leg.rotation.x=bend+side*swing;
    knee.rotation.x=-2*bend-Math.max(0,side*Math.cos(phase))*stride*(sprint?.83:.47);
  }
  rig.torso.position.y=hip+.345+Math.sin(phase)*.005;
  rig.torso.rotation.set(-.19*crouch-(sprint?.13*stride:0),swing*.19,0);
  rig.leftArm.rotation.set(aim?.58:-swing*.4,aim?-.76:-.24,0);
  rig.rightArm.rotation.x=aim?.56:0;
  rig.weaponMount.rotation.x=-rig.rightArm.rotation.x-rig.torso.rotation.x;
}

// إنشاء ذراعين ويدين مرتبطتين بالسلاح
function createFirstPersonArms(charConfig) {
  const group = new THREE.Group();

  const weaponMount = new THREE.Group();

  // موضع السلاح أمام الكاميرا
  weaponMount.position.set(.226, -.269, -.927);
  weaponMount.rotation.set(-.025, .178, -.047);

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
    color: 0x403e39,
    roughness: 0.85
  });

  const cuffMat = new THREE.MeshStandardMaterial({
    color: 0x555741,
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

    for(const t of [.28,.33,.83]){
      const start=elbow.clone().lerp(wrist,t);
      arm.add(createArmSegment(start,elbow.clone().lerp(wrist,t+.042),.098-.02*t,.096-.02*t,cuffMat));
    }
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
    this.isProne=false;
    this.grenades=2;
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
    const fpMount=this.firstPersonRig.userData.weaponMount;
    clearEquipment(this.rig.weaponMount);
    clearEquipment(fpMount);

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
        WEAPON_CATALOG[st.id].family||st.id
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

    if(this.isProne)speed*=.22;
    else if (this.isCrouching) {
      speed *= 0.55;
    } else if (this.isSprinting && isMoving && !this.isAiming) {
      speed *= 1.48;
    }

    if (this.isAiming) speed *= 0.65;

    this.velocity.x = moveDir.x * speed;
    this.velocity.z = moveDir.z * speed;

    const startX=this.position.x,startZ=this.position.z;
    const steps=Math.max(1,Math.ceil(Math.max(Math.hypot(this.velocity.x,this.velocity.z)*dt/.10,dt/.01)));
    const body=this.isProne?.62:this.isCrouching?1.25:1.8, radius=.34;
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

    const walked=Math.hypot(this.position.x-startX,this.position.z-startZ);
    const sprint=this.isSprinting&&!this.isAiming;
    this.animTime+=walked>.0001?walked*(sprint?1.56:2.05):dt*2.5;
    const damp=THREE.MathUtils.damp;
    this.stride=damp(this.stride||0,this.isGrounded?Math.min(1,walked/Math.max(.0001,speed*dt)):0,12,dt);
    this.crouch=damp(this.crouch||0,this.isCrouching?1:0,16,dt);
    this.air=damp(this.air||0,this.isGrounded?0:1,14,dt);
    if(this.isGrounded&&this.air>.5)this.landing=.11;
    this.landing=damp(this.landing||0,0,10,dt);
    const turn=Math.sin(this.yaw-(this.previousYaw??this.yaw));
    this.previousYaw=this.yaw;
    this.lean=damp(this.lean||0,THREE.MathUtils.clamp(turn,-.12,.12)-moveInput.x*.063,9,dt);
    if(this.rig.mixer){
      animateHuman(this.rig,this.animTime,this.stride,sprint,this.crouch,this.isAiming,this.air,this.prone);
      this.rig.pelvis.position.y-=this.landing;
    }else poseCharacter(this.rig,this.animTime,this.stride,sprint,this.crouch,this.isAiming);
    this.rig.torso.rotation.z=this.lean;
    if(!this.rig.mixer)this.rig.torso.position.y-=this.landing;
    this.rig.leftLeg.rotation.x+=this.air*.48;
    this.rig.rightShin.rotation.x-=this.air*.66;
    const strafe=Math.sin(this.animTime)*this.stride*moveInput.x*.26;
    this.rig.leftLeg.rotation.z=strafe;
    this.rig.rightLeg.rotation.z=-strafe;
    this.prone=THREE.MathUtils.damp(this.prone||0,this.isProne?1:0,16,dt);
    const lean=this.prone*Math.PI/2,rig=this.rig;
    rig.root.rotation.order='YXZ';
    rig.root.rotation.x=-lean;
    rig.root.position.y+=.26*this.prone;
    rig.root.translateY(-.88*this.prone);
    rig.headGroup.rotation.x=lean*.82;
    if(this.prone>.001&&!rig.mixer){
      rig.rightArm.rotation.x+=lean*1.02;
      rig.leftArm.rotation.x+=lean*1.05;
      rig.weaponMount.rotation.x=lean-rig.rightArm.rotation.x-rig.torso.rotation.x;
      rig.leftLeg.rotation.x*=1-this.prone;
      rig.rightLeg.rotation.x*=1-this.prone;
    }
    this.rig.rightArm.rotation.x+=this.recoilOffset*2.4;
    this.rig.helmet.visible=this.gear.helmet>0;
    this.rig.armor.visible=this.gear.armor>0;
    this.rig.pack.scale.setScalar(.97+.08*this.gear.bag);
    if(isMoving&&this.isGrounded&&sound)sound.playFootstep(dt,this.isSprinting);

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
      (this.isAiming?-.242:-.269) - this.recoilOffset * .08;
    const mount=fpArms.weaponMount;
    mount.position.x=damp(mount.position.x,this.isAiming?.01:.226,16,dt);
    mount.rotation.y=damp(mount.rotation.y,this.isAiming?0:.178,16,dt);

    this.firstPersonRig.userData.weaponMount.rotation.x =
      -0.025 - this.recoilOffset * 0.35;

    if (this.reloading) {
      this.firstPersonRig.rotation.x =
        Math.sin(this.reloadTimer * 5) * 0.035;
    } else {
      this.firstPersonRig.rotation.x = 0;
    }
  }

  get eyeHeight(){return this.isProne?.43:this.isCrouching?1.12:1.58;}

  changeStance(mode,world){
    if(!this.isGrounded||this.inVehicle)return;
    const prone=mode==='prone'&&!this.isProne;
    const crouch=mode==='crouch'&&!this.isCrouching;
    const {x,y,z}=this.position;
    if(world.playerBlocked(x,z,y,.34,prone?.62:crouch?1.25:1.8,.38))return;
    this.isProne=prone;this.isCrouching=crouch;this.isSprinting=false;
  }

  jump() {
    if(this.isProne){this.isProne=false;this.isCrouching=true;return;}
    if (this.isGrounded && !this.inVehicle) {
      this.velocity.y = 9.5;
      this.isGrounded = false;
      this.isCrouching = false;
    }
  }
}
