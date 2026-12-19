import {botDetail} from "./avatar.js";
import {clearEquipment} from './performance.js';

import * as THREE from 'three';
import { CHARACTERS, buildCharacterRig, poseCharacter } from './player.js';
import { WEAPON_CATALOG, createWeaponMesh } from './weapons.js';

const BOT_NAMES = [
  'صقر_الجزيرة',
  'ذئب_الليل',
  'فارس_الذهب',
  'قناص_الشرق',
  'أسد_المعركة',
  'نمر_الصحراء',
  'شبح_الميناء',
  'بطل_القمم',
  'حارس_التاج',
  'ظل_الجبل',
  'العقاب_الأسود',
  'صياد_الوديان',
  'رعد_الشرق',
  'الذئب_الذهبي',
  'قاهر_الخصوم',
  'النسر_الحر',
  'شبح_الغابة',
  'ملك_الرمال',
  'الصياد_الملكي',
  'المقاتل_الأخير','نسيم','سراج','برق','ليث','عاصفة','حازم','غيث','عز','سيف','باسل','ثائر','فجر','غسان','عقاب','قيصر'
];

const BEHAVIORS = [
  'aggressive',
  'defensive',
  'looter',
  'stealth',
  'hunter'
];

export class EnemyManager {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.bots = [];
    this.playerProtectionRemaining = 8;

    this.homes=world.editBuildings.filter(b=>!b.deleted&&Math.hypot(b.x,b.z)>135);
    this.spawnBots(35);
  }

  findSpawnPosition(index, count) {
    const house=this.homeFor(index);
    if(house)return this.atDoor(house,4.2);
    const angle = (index / count) * Math.PI * 2 + 0.35;

    // توزيع دائري واسع مع اختلاف نصف القطر
    const radius = 390 + (index % 5) * 95;

    let x = Math.cos(angle) * radius;
    let z = Math.sin(angle) * radius;

    // محاولة الابتعاد عن قمم الجبال
    let attempts = 0;

    while (
      this.world.getTerrainHeight(x, z) > 105 &&
      attempts < 15
    ) {
      const newAngle = angle + attempts * 0.47;
      const newRadius = radius - attempts * 12;

      x = Math.cos(newAngle) * newRadius;
      z = Math.sin(newAngle) * newRadius;

      attempts++;
    }

    const y = this.world.getTerrainHeight(x, z);

    return new THREE.Vector3(x, y, z);
  }

  homeFor(index){
    return this.homes[Math.floor(index*this.homes.length/35)];
  }

  atDoor(b,offset){
    const v=b.depth/2+offset;
    const x=b.x+Math.sin(b.r)*v,z=b.z+Math.cos(b.r)*v;
    return new THREE.Vector3(x,offset<0?b.y:this.world.getTerrainHeight(x,z),z);
  }

  patrol(bot,dt,loot){
    const b=bot.home;
    if(!b||b.deleted)return null;
    const g=b.gate,o=g.collider.obb;
    const distance=Math.hypot(bot.position.x-o.x,bot.position.z-o.z);
    if(distance<2.6&&g.hits<6)g.open=true;
    const stops=[1.5,-b.depth/2,1.6,5.8];
    const goal=this.atDoor(b,stops[bot.stop]);
    const dir=goal.sub(bot.position);dir.y=0;
    if(dir.length()<.38){
      if(bot.stop===1){
        bot.visits++;
        const crate=loot.getNearestCrate(bot.position,2);
        if(crate&&crate.item.type==='weapon'){
          bot.weaponId=crate.item.id;bot.ammo=WEAPON_CATALOG[bot.weaponId].magSize;
          clearEquipment(bot.rig.weaponMount);bot.weaponMesh=createWeaponMesh(bot.weaponId);
          bot.rig.weaponMount.add(bot.weaponMesh);
          crate.opened=true;crate.mesh.removeFromParent();
        }
      }
      if(++bot.stop===stops.length){
        bot.home=null;bot.stop=0;bot.aiTimer=0;bot.cooldown=10;
      }
      return dir.set(0,0,0);
    }
    dir.normalize();
    const delta=Math.atan2(-dir.x,-dir.z)-bot.yaw;
    bot.yaw+=THREE.MathUtils.clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-dt*5,dt*5);
    return dir.multiplyScalar(.68);
  }

  spawnBots(count) {
    const weaponKeys=Object.keys(WEAPON_CATALOG);
    for (let i = 0; i < count; i++) {
      const charTemplate = CHARACTERS[(i + 1) % CHARACTERS.length];
      const rig = buildCharacterRig(charTemplate, true, this.world.quality==='ultra'||this.world.quality==='high');

      const weaponId = weaponKeys[i % weaponKeys.length];
      const wMesh = createWeaponMesh(weaponId);

      rig.weaponMount.add(wMesh);

      const position = this.findSpawnPosition(i, count);

      rig.root.position.copy(position);
      this.scene.add(rig.root);

      this.bots.push({
        id: i,home:this.homeFor(i),stop:0,visits:0,cooldown:0,
        name: BOT_NAMES[i],
        behavior: BEHAVIORS[i % BEHAVIORS.length],
        rig,
        weaponMesh: wMesh,
        position,
        yaw: Math.random() * Math.PI * 2,
        hp: 100,
        shield: 40,
        alive: true,
        weaponId,
        ammo: WEAPON_CATALOG[weaponId].magSize,
        fireCooldown: 0.5 + Math.random(),
        reloadTimer: 0,
        waypoint: new THREE.Vector3(
          position.x + 15,
          position.y,
          position.z - 15
        ),
        aiTimer: Math.random() * 3,
        animTime: Math.random() * 5
      });
    }
  }

  pickNewWaypoint(bot, safeZone) {
    const angle = Math.random() * Math.PI * 2;

    const rad = Math.random() * Math.max(
      15,
      safeZone.radius * 0.75
    );

    let wx = safeZone.center.x + Math.cos(angle) * rad;
    let wz = safeZone.center.y + Math.sin(angle) * rad;

    // منع اختيار نقطة خارج حدود الجزيرة
    const distance = Math.hypot(wx, wz);
    const maxDistance = this.world.islandRadius - 35;

    if (distance > maxDistance) {
      const factor = maxDistance / distance;
      wx *= factor;
      wz *= factor;
    }

    bot.waypoint.set(
      wx,
      this.world.getTerrainHeight(wx, wz),
      wz
    );
  }

  damageBot(bot, amount, attackerName, onKillCallback) {
    if (!bot.alive) return false;

    let rem = amount;

    if (bot.shield > 0) {
      const absorbed = Math.min(bot.shield, rem * 0.6);
      bot.shield -= absorbed;
      rem -= absorbed;
    }

    bot.hp -= rem;

    if (bot.hp <= 0) {
      bot.hp = 0;
      bot.alive = false;

      bot.rig.root.rotation.x = Math.PI / 2;
      bot.rig.root.position.y += 0.25;

      bot.removalTimer=setTimeout(() => {
        if (bot.rig.root.parent) {
          this.scene.remove(bot.rig.root);
        }
      }, 4500);

      if (onKillCallback) {
        onKillCallback(attackerName, bot.name);
      }

      return true;
    }

    return false;
  }

  update(
    dt,
    player,
    safeZone,
    lootManager,
    onPlayerHit,
    onKillFeed,
    spawnTracer
  ) {
    this.playerProtectionRemaining = Math.max(
      0,
      this.playerProtectionRemaining - dt
    );

    const playerProtected =
      this.playerProtectionRemaining > 0;

    for (let i = 0; i < this.bots.length; i++) {
      const bot = this.bots[i];

      if (!bot.alive) continue;

      bot.aiTimer -= dt;
      bot.cooldown-=dt;
      if(!bot.home&&bot.cooldown<=0&&bot.aiTimer<=0){
        let nearest=95;
        for(const b of this.homes){
          if(b.deleted)continue;
          const d=Math.hypot(bot.position.x-b.x,bot.position.z-b.z);
          if(d<nearest&&b!==bot.previous){bot.home=b;nearest=d;}
        }
        bot.previous=bot.home;bot.cooldown=12;
      }

      if (bot.fireCooldown > 0) {
        bot.fireCooldown -= dt;
      }

      if (bot.reloadTimer > 0) {
        bot.reloadTimer -= dt;

        if (bot.reloadTimer <= 0) {
          bot.ammo = WEAPON_CATALOG[bot.weaponId].magSize;
        }
      }

      if (safeZone.isOutside(bot.position)) {
        this.damageBot(
          bot,
          safeZone.damagePerSec * dt,
          'المنطقة الآمنة',
          onKillFeed
        );

        if (!bot.alive) continue;
      }

      let targetPos = null;
      let targetType = null;
      let targetBot = null;

      let closestDist =
        bot.behavior === 'hunter' ? 85 : 62;

      // حماية اللاعب في بداية المباراة
      if (!playerProtected && player.alive) {
        const dPlayer = bot.position.distanceTo(
          player.position
        );

        if (dPlayer < closestDist) {
          closestDist = dPlayer;
          targetPos = player.position;
          targetType = 'player';
        }
      }

      // قتال الأعداء لبعضهم
      for (let j = 0; j < this.bots.length; j++) {
        if (i === j || !this.bots[j].alive) continue;

        const otherBot = this.bots[j];

        const dOther = bot.position.distanceTo(
          otherBot.position
        );

        if (dOther < closestDist) {
          closestDist = dOther;
          targetPos = otherBot.position;
          targetType = 'bot';
          targetBot = otherBot;
        }
      }

      const moveDir = new THREE.Vector3();
      const spec = WEAPON_CATALOG[bot.weaponId];

      if(bot.home?.deleted)bot.home=null;
      if (safeZone.isOutside(bot.position)&&!bot.home) {
        moveDir.set(
          safeZone.center.x - bot.position.x,
          0,
          safeZone.center.y - bot.position.z
        ).normalize();

      } else if (
        targetPos &&
        closestDist <= spec.range * 0.85
      ) {
        const toTarget = new THREE.Vector3().subVectors(
          targetPos,
          bot.position
        );

        toTarget.y = 0;

        const dist = toTarget.length();
        toTarget.normalize();

        const desired=Math.atan2(-toTarget.x,-toTarget.z);
        const delta=Math.atan2(Math.sin(desired-bot.yaw),Math.cos(desired-bot.yaw));
        bot.yaw+=THREE.MathUtils.clamp(delta,-dt*2.3,dt*2.3);

        if (
          bot.behavior === 'aggressive' ||
          bot.behavior === 'hunter'
        ) {
          if (dist > 14) {
            moveDir.copy(toTarget);
          }

        } else if (
          bot.behavior === 'defensive' ||
          bot.behavior === 'stealth'
        ) {
          moveDir.set(
            -toTarget.z,
            0,
            toTarget.x
          ).multiplyScalar(
            Math.sin(bot.animTime * 0.6)
          );
        }

        const eyeFrom = bot.position.clone().add(
          new THREE.Vector3(0, 1.4, 0)
        );

        const eyeTo = targetPos.clone().add(
          new THREE.Vector3(0, targetType==="player"?player.eyeHeight*.83:1.3, 0)
        );

        const blocked = this.world.checkRayBlocked(
          eyeFrom,
          eyeTo
        );

        if(blocked||bot.tracked!==targetPos){
          bot.tracked=blocked?null:targetPos;
          bot.reaction=.32+Math.random()*.48;
          bot.focus=eyeTo.clone();
        }
        if(blocked||bot.reloadTimer>0){
          moveDir.set(-toTarget.z,0,toTarget.x).multiplyScalar(i%2?1:-1);
        }
        bot.reaction-=dt;
        bot.focus.lerp(eyeTo,1-Math.exp(-dt*4.5));
        if (
          !blocked && bot.reaction<=0 && Math.abs(delta)<.14 &&
          bot.fireCooldown <= 0 &&
          bot.reloadTimer <= 0
        ) {
          if (bot.ammo <= 0) {
            bot.reloadTimer = spec.reloadTime;

          } else {
            bot.ammo--;

            bot.fireCooldown =
              spec.fireRate * (1.8 + Math.random() * 1.1);

            const error=.48+dist*(.012+spec.spread*.42)+moveDir.length()*.18;
            const impact=bot.focus.clone();
            impact.x+=(Math.random()*2-1)*error;
            impact.z+=(Math.random()*2-1)*error;
            impact.y+=(Math.random()*2-1)*error;
            const muzzle=bot.weaponMesh.getObjectByName('muzzleFlash');
            const start=muzzle?muzzle.getWorldPosition(new THREE.Vector3()):eyeFrom;
            if(spawnTracer)spawnTracer(start,impact);
            const ray=new THREE.Ray(start,impact.clone().sub(start).normalize());
            const low=targetPos.clone();low.y+=.38;
            const high=targetPos.clone();high.y+=targetType==='player'?player.eyeHeight:1.55;
            if(ray.distanceSqToSegment(low,high)<.36**2&&!this.world.checkRayBlocked(start,impact)){
              const dmg = spec.damage * 0.55;

              if (targetType === 'player') {
                if (
                  !playerProtected &&
                  player.alive &&
                  onPlayerHit
                ) {
                  onPlayerHit(dmg, bot.position);
                }

              } else if (
                targetType === 'bot' &&
                targetBot
              ) {
                this.damageBot(
                  targetBot,
                  dmg,
                  bot.name,
                  onKillFeed
                );
              }
            }
          }
        }

      } else if(bot.home){
        bot.tracked=null;
        moveDir.copy(this.patrol(bot,dt,lootManager));
      } else {
        bot.tracked=null;
        // سلوك البحث عن الصناديق
        if (
          bot.behavior === 'looter' &&
          bot.aiTimer <= 0
        ) {
          const crate = lootManager.getNearestCrate(
            bot.position,
            40
          );

          if (crate) {
            bot.waypoint.copy(crate.position);

            if (
              bot.position.distanceTo(crate.position) < 2.8 &&
              lootManager.getNearestCrate(bot.position,2.8) === crate
            ) {
              lootManager.collectCrate(
                crate,
                {
                  pickupWeapon: (wId) => {
                    bot.weaponId = wId;
                  },
                  addShield: (s) => {
                    bot.shield = Math.min(
                      100,
                      bot.shield + s
                    );
                  },
                  currentWeaponState: null
                },
                null
              );
            }
          }
        }

        if (
          bot.aiTimer <= 0 ||
          bot.position.distanceTo(bot.waypoint) < 3
        ) {
          bot.aiTimer = 3.5 + Math.random() * 3;
          this.pickNewWaypoint(bot, safeZone);
        }

        moveDir.subVectors(
          bot.waypoint,
          bot.position
        );

        moveDir.y = 0;

        if (moveDir.lengthSq() > 0.1) {
          moveDir.normalize();

          bot.yaw = Math.atan2(
            -moveDir.x,
            -moveDir.z
          );
        }
      }

      const speed =
        bot.behavior === 'stealth' ? 4.6 : 5.4;

      const pos=bot.position;
      const travel=speed*dt;
      const attempt=(dx,dz)=>{
        const x=pos.x+dx*travel,z=pos.z+dz*travel;
        if(this.world.playerBlocked(x,z,pos.y,.34,1.8,.38,pos.x,pos.z))return false;
        const y=this.world.playerSupport(x,z,pos.y,.38);
        if(y-pos.y>.42||y<-.5)return false;
        pos.set(x,y,z);return true;
      };
      const moved=attempt(moveDir.x,moveDir.z);
      if(!moved){
        bot.stuck=(bot.stuck||0)+dt;
        if(!bot.home||bot.stuck>.8){
          const side=i%2?1:-1;
          attempt(moveDir.z*side,-moveDir.x*side);
        }
        if(bot.stuck>3){bot.home=null;bot.stop=0;bot.stuck=0;bot.aiTimer=0;}
      }else bot.stuck=0;
      const distance2=bot.position.distanceToSquared(player.position);
      bot.rig.root.visible=distance2<550**2;
      if(bot.rig.root.visible&&bot.rig.body)botDetail(bot.rig,distance2);
      bot.rig.root.position.copy(bot.position);
      bot.rig.root.rotation.y = bot.yaw;

      bot.animTime += dt * (bot.home?6:8);

      bot.stride=THREE.MathUtils.damp(bot.stride||0,moveDir.lengthSq()>.01?1:0,12,dt);
      if(bot.rig.root.visible)poseCharacter(bot.rig,bot.animTime,bot.stride,false,0,false);
    }
  }
}
