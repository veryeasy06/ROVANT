
import * as THREE from 'three';
import { CHARACTERS, buildCharacterRig } from './player.js';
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
  'المقاتل_الأخير'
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

    this.spawnBots(20);
  }

  findSpawnPosition(index, count) {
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

  spawnBots(count) {
    const weaponKeys = [
      'ar',
      'smg',
      'shotgun',
      'pistol',
      'sniper'
    ];

    for (let i = 0; i < count; i++) {
      const charTemplate = CHARACTERS[(i + 1) % CHARACTERS.length];
      const rig = buildCharacterRig(charTemplate, false);

      const weaponId = weaponKeys[i % weaponKeys.length];
      const wMesh = createWeaponMesh(weaponId);

      rig.weaponMount.add(wMesh);

      const position = this.findSpawnPosition(i, count);

      rig.root.position.copy(position);
      this.scene.add(rig.root);

      this.bots.push({
        id: i,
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

      setTimeout(() => {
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

      if (safeZone.isOutside(bot.position)) {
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

        bot.yaw = Math.atan2(
          -toTarget.x,
          -toTarget.z
        );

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
          new THREE.Vector3(0, 1.3, 0)
        );

        const blocked = this.world.checkRayBlocked(
          eyeFrom,
          eyeTo
        );

        if (
          !blocked &&
          bot.fireCooldown <= 0 &&
          bot.reloadTimer <= 0
        ) {
          if (bot.ammo <= 0) {
            bot.reloadTimer = spec.reloadTime;

          } else {
            bot.ammo--;

            bot.fireCooldown =
              spec.fireRate * (1.8 + Math.random() * 1.1);

            if (spawnTracer) {
              spawnTracer(eyeFrom, eyeTo);
            }

            const hitChance = Math.max(
              0.18,
              0.58 - dist / 140
            );

            if (Math.random() < hitChance) {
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

      } else {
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
              bot.position.distanceTo(crate.position) < 2.8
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

      bot.position.addScaledVector(
        moveDir,
        speed * dt
      );

      bot.position.y = this.world.getTerrainHeight(
        bot.position.x,
        bot.position.z
      );

      this.world.resolveCollisions(
        bot.position,
        0.55
      );

      bot.position.y = this.world.getTerrainHeight(
        bot.position.x,
        bot.position.z
      );

      bot.rig.root.position.copy(bot.position);
      bot.rig.root.rotation.y = bot.yaw;

      bot.animTime += dt * 8;

      const swing = moveDir.lengthSq() > 0.01
        ? Math.sin(bot.animTime) * 0.45
        : 0;

      bot.rig.leftLeg.rotation.x = swing;
      bot.rig.rightLeg.rotation.x = -swing;
    }
  }
}
