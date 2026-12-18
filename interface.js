import { CHARACTERS } from './player.js';
import { WEAPON_CATALOG } from './weapons.js';

export class UIController {
  constructor(callbacks) {
    this.cb = callbacks;
    this.minimapCanvas = document.getElementById('minimap-canvas');
    this.minimapCtx = this.minimapCanvas.getContext('2d');

    this.bindNavigation();
    this.renderCharacterCards();
    this.renderArmoryCards();
    this.bindTouchControls();
  }

  bindNavigation() {
    const openModal = (id) => {
      this.cb.onClickSound();
      document.getElementById(id).classList.remove('hidden');
    };
    const closeModal = (id) => {
      this.cb.onClickSound();
      document.getElementById(id).classList.add('hidden');
    };

    document.getElementById('btn-characters').onclick = () => openModal('modal-characters');
    document.getElementById('btn-armory').onclick = () => openModal('modal-armory');
    document.getElementById('btn-settings').onclick = () => openModal('modal-settings');
    document.getElementById('btn-how-to').onclick = () => openModal('modal-howto');

    document.querySelectorAll('.close-modal').forEach(btn => {
      btn.onclick = () => closeModal(btn.dataset.close);
    });

    document.getElementById('btn-start-battle').onclick = () => {
      this.cb.onClickSound();
      this.cb.onStartBattle();
    };

    document.getElementById('btn-audio-toggle').onclick = (e) => {
      const enabled = this.cb.onToggleAudio();
      e.target.textContent = enabled ? '🔊' : '🔇';
    };

    document.getElementById('setting-quality').onchange = (e) => {
      this.cb.onQualityChange(e.target.value);
    };

    const sensSlider = document.getElementById('setting-sensitivity');
    sensSlider.oninput = (e) => {
      const val = parseFloat(e.target.value);
      document.getElementById('sens-val').textContent = val.toFixed(1);
      this.cb.onSensitivityChange(val);
    };

    document.getElementById('setting-sound').onchange = (e) => {
      const isOn = e.target.value === 'on';
      this.cb.onSetAudio(isOn);
      document.getElementById('btn-audio-toggle').textContent = isOn ? '🔊' : '🔇';
    };

    // أزرار المعركة
    document.getElementById('btn-pause-match').onclick = () => {
      this.cb.onPause(true);
      document.getElementById('pause-menu').classList.remove('hidden');
    };
    document.getElementById('btn-resume').onclick = () => {
      this.cb.onPause(false);
      document.getElementById('pause-menu').classList.add('hidden');
    };
    document.getElementById('btn-leave-match').onclick = () => {
      document.getElementById('pause-menu').classList.add('hidden');
      this.cb.onLeaveMatch();
    };
    document.getElementById('btn-rematch').onclick = () => {
      this.cb.onRematch();
    };
    document.getElementById('btn-end-home').onclick = () => {
      this.cb.onLeaveMatch();
    };

    // الحقيبة والعلاج وتبديل الخانات
    document.getElementById('slot-weapon-1').onclick = () => this.cb.onSelectSlot(0);
    document.getElementById('slot-weapon-2').onclick = () => this.cb.onSelectSlot(1);
    document.getElementById('btn-medkit').onclick = () => this.cb.onUseMedkit();
    document.getElementById('btn-bag').onclick = () => {
      document.getElementById('bag-panel').classList.toggle('hidden');
    };
    document.getElementById('btn-close-bag').onclick = () => {
      document.getElementById('bag-panel').classList.add('hidden');
    };
  }

  renderCharacterCards() {
    const grid = document.getElementById('characters-grid');
    grid.innerHTML = '';
    CHARACTERS.forEach((char, idx) => {
      const card = document.createElement('div');
      card.className = 'select-card' + (idx === 0 ? ' selected' : '');
      card.innerHTML = `
        <h3>${char.name}</h3>
        <p>${char.desc}</p>
        <div class="stat-mini">السرعة: ${Math.round(char.speedBonus * 100)}% | الدرع: +${char.armorBonus}</div>
      `;
      card.onclick = () => {
        this.cb.onClickSound();
        document.querySelectorAll('#characters-grid .select-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        document.getElementById('lobby-char-name').textContent = char.name;
        document.getElementById('lobby-char-desc').textContent = char.desc;
        this.cb.onSelectCharacter(char);
      };
      grid.appendChild(card);
    });
  }

  renderArmoryCards() {
    const grid = document.getElementById('armory-grid');
    grid.innerHTML = '';
    Object.values(WEAPON_CATALOG).forEach(w => {
      const card = document.createElement('div');
      card.className = 'select-card';
      card.innerHTML = `
        <h3>${w.name}</h3>
        <p>${w.desc}</p>
        <div class="stat-mini">الضرر: ${w.damage * w.pellets} | المخزن: ${w.magSize} | المدى: ${w.range}م</div>
      `;
      grid.appendChild(card);
    });
  }

  bindTouchControls() {
    // عصا التحكم الافتراضية Multi-touch
    const zone = document.getElementById('joystick-zone');
    const stick = document.getElementById('joystick-stick');
    let joyTouchId = null;

    const updateStick = (clientX, clientY) => {
      const rect = zone.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = rect.width*.31;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      stick.style.transform = `translate(${dx}px, ${dy}px)`;
      this.cb.onMoveInput(dx / maxR, -dy / maxR);
    };

    zone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      joyTouchId = t.identifier;
      updateStick(t.clientX, t.clientY);
    }, { passive: false });

    zone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === joyTouchId) {
          updateStick(t.clientX, t.clientY);
        }
      }
    }, { passive: false });

    const resetJoy = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyTouchId) {
          joyTouchId = null;
          stick.style.transform = 'translate(0px, 0px)';
          this.cb.onMoveInput(0, 0);
        }
      }
    };
    zone.addEventListener('touchend', resetJoy);
    zone.addEventListener('touchcancel', resetJoy);

    // زر إطلاق النار (يدعم الضغط المستمر + السحب للتصويب في نفس الوقت)
    const fireBtn = document.getElementById('btn-fire');
    let fireTouchId = null;
    let lastFireX = 0;
    let lastFireY = 0;

    fireBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      fireTouchId = t.identifier;
      lastFireX = t.clientX;
      lastFireY = t.clientY;
      this.cb.onFireState(true);
    }, { passive: false });

    fireBtn.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === fireTouchId) {
          this.cb.onCameraDelta(t.clientX - lastFireX, t.clientY - lastFireY);
          lastFireX = t.clientX;
          lastFireY = t.clientY;
        }
      }
    }, { passive: false });

    const stopFire = () => {
      fireTouchId = null;
      this.cb.onFireState(false);
    };
    fireBtn.addEventListener('touchend', stopFire);
    fireBtn.addEventListener('touchcancel', stopFire);

    // باقي أزرار الهاتف
    const bindBtn = (id, fn) => {
      const el = document.getElementById(id);
      el.addEventListener('touchstart', (e) => { e.preventDefault(); fn(); }, { passive: false });
      el.addEventListener('click', fn);
    };

    bindBtn('btn-jump', () => this.cb.onJump());
    bindBtn('btn-crouch', () => this.cb.onToggleCrouch());
    bindBtn('btn-sprint', () => this.cb.onToggleSprint());
    bindBtn('btn-aim', () => this.cb.onToggleAim());
    bindBtn('btn-reload', () => this.cb.onReload());
    bindBtn('btn-swap', () => this.cb.onSwapWeapon());
    bindBtn('btn-loot', () => this.cb.onLoot());
    bindBtn('btn-vehicle', () => this.cb.onToggleVehicle());
  }

  showHitMarker() {
    const hm = document.getElementById('hit-marker');
    hm.classList.add('show');
    clearTimeout(this.hmTimer);
    this.hmTimer = setTimeout(() => hm.classList.remove('show'), 140);
  }

  flashDamage() {
    const vig = document.getElementById('damage-vignette');
    vig.style.opacity = '1';
    clearTimeout(this.dmgTimer);
    this.dmgTimer = setTimeout(() => { vig.style.opacity = '0'; }, 260);
  }

  pushKillFeed(killer, victim) {
    const feed = document.getElementById('kill-feed');
    const div = document.createElement('div');
    div.className = 'kill-msg';
    div.textContent = `⚔️ ${killer} أقصى ${victim}`;
    feed.prepend(div);
    setTimeout(() => div.remove(), 4500);
  }

  updateHUD(state) {
    const { player, aliveCount, kills, matchTime, safeZone, lootManager, nearCrate, nearVehicle, bots, vehicle } = state;

    document.getElementById('hud-alive').textContent = aliveCount;
    document.getElementById('hud-kills').textContent = kills;

    const mins = String(Math.floor(matchTime / 60)).padStart(2, '0');
    const secs = String(Math.floor(matchTime % 60)).padStart(2, '0');
    document.getElementById('hud-timer').textContent = `${mins}:${secs}`;

    // أشرطة الصحة والدرع
    document.getElementById('hud-hp-bar').style.width = `${player.hp}%`;
    document.getElementById('hud-hp-text').textContent = Math.ceil(player.hp);
    document.getElementById('hud-shield-bar').style.width = `${player.shield}%`;
    document.getElementById('hud-shield-text').textContent = Math.ceil(player.shield);

    // خانات الأسلحة
    [0, 1].forEach(idx => {
      const slotEl = document.getElementById(`slot-weapon-${idx + 1}`);
      slotEl.classList.toggle('active', player.activeSlot === idx);
      const st = player.slots[idx];
      if (st) {
        const spec = WEAPON_CATALOG[st.id];
        document.getElementById(`slot-${idx + 1}-name`).textContent = spec.name;
        document.getElementById(`slot-${idx + 1}-ammo`).textContent =
          player.reloading && player.activeSlot === idx ? 'تلقيم...' : `${st.ammo} / ${st.reserve}`;
      } else {
        document.getElementById(`slot-${idx + 1}-name`).textContent = 'فارغ';
        document.getElementById(`slot-${idx + 1}-ammo`).textContent = '--';
      }
    });

    document.getElementById('hud-medkits').textContent = lootManager.medkits;

    // الحقيبة
    const bagList = document.getElementById('bag-items-list');
    const bag=lootManager.describe(player).join('|');
    if(bagList.dataset.contents!==bag){
      bagList.dataset.contents=bag;
      bagList.innerHTML=bag.split('|').map(item=>`<span class="bag-chip">${item}</span>`).join('');
    }

    // أزرار التفاعل القريبة
    const lootBtn = document.getElementById('btn-loot');
    if (nearCrate && !player.inVehicle) {
      lootBtn.classList.remove('hidden');
      lootBtn.textContent = `📦 جمع: ${nearCrate.item.label}`;
    } else {
      lootBtn.classList.add('hidden');
    }

    const vehBtn = document.getElementById('btn-vehicle');
    if (player.inVehicle) {
      vehBtn.classList.remove('hidden');
      vehBtn.textContent = '🚪 النزول من السيارة';
    } else if (nearVehicle) {
      vehBtn.classList.remove('hidden');
      vehBtn.textContent = '🏎️ قيادة السيارة';
    } else {
      vehBtn.classList.add('hidden');
    }

    // المنطقة الآمنة
    const zSec = Math.max(0, Math.ceil(safeZone.timer));
    document.getElementById('zone-timer-badge').textContent =
      safeZone.phase === 'shrink' ? `تقلص: ${zSec}ث` : `المنطقة: ${zSec}ث`;
    document.getElementById('zone-warning').classList.toggle('hidden', safeZone.phase !== 'shrink');
    document.getElementById('zone-vignette').style.opacity = safeZone.isOutside(player.position) ? '0.85' : '0';

    // رسم الخريطة المصغرة
    this.drawMinimap(player, bots, safeZone, vehicle);
  }

  drawMinimap(player, bots, safeZone, vehicle) {
    const ctx = this.minimapCtx;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    const world=vehicle.world;
    const scale=w/520;
    const px=player.position.x,pz=player.position.z;
    if(this.mapWorld!==world||this.mapRevision!==world.houseRevision){
      this.mapWorld=world;this.mapRevision=world.houseRevision;
      const map=document.createElement('canvas');
      map.width=map.height=2048;
      const pen=map.getContext('2d');
      pen.translate(1024,1024);pen.scale(.256,.256);
      pen.fillStyle='#334b39';
      for(const polygon of world.outlines){
        pen.beginPath();
        for(const [x,z] of polygon)pen.lineTo(x,z);
        pen.closePath();pen.fill();
      }
      pen.fillStyle='#153a50';
      for(const [x,z,rx,rz] of world.lakes){
        pen.beginPath();pen.ellipse(x,z,rx,rz,0,0,Math.PI*2);pen.fill();
      }
      for(const r of [...world.streams,...world.roads]){
        pen.strokeStyle=r.bridge?'#ffda98':r.width?'#b9b099':'#153a50';
        pen.lineWidth=r.width||36;
        pen.beginPath();pen.moveTo(r.ax,r.az);pen.lineTo(r.ax+r.dx*r.len,r.az+r.dz*r.len);pen.stroke();
      }
      pen.fillStyle='#d2c7a9';
      for(const b of world.editBuildings)if(!b.deleted)pen.fillRect(b.x-b.width/2,b.z-b.depth/2,b.width,b.depth);
      this.mapImage=map;
    }
    ctx.fillStyle='#153a50';ctx.fillRect(0,0,w,h);
    ctx.drawImage(this.mapImage,(px+3740)*.256,(pz+3740)*.256,520*.256,520*.256,0,0,w,h);
    ctx.save();
    ctx.translate(-px*scale,-pz*scale);
    // الدائرة الزرقاء (المنطقة الآمنة)
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(
      w / 2 + safeZone.center.x * scale,
      h / 2 + safeZone.center.y * scale,
      safeZone.radius * scale,
      0,
      Math.PI * 2
    );
    ctx.stroke();

    // السيارة
    if (vehicle) {
      ctx.fillStyle = '#f5b942';
      ctx.fillRect(w / 2 + vehicle.position.x * scale - 3, h / 2 + vehicle.position.z * scale - 3, 6, 6);
    }

    // الأعداء القريبون
    ctx.fillStyle = '#ef4444';
    bots.forEach(b => {
      if (!b.alive) return;
      if (b.position.distanceTo(player.position) < 95) {
        ctx.beginPath();
        ctx.arc(w / 2 + b.position.x * scale, h / 2 + b.position.z * scale, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // اللاعب
    ctx.restore();
    const markerX=w/2,markerZ=h/2;
    ctx.fillStyle = '#ffe07d';
    ctx.beginPath();
    ctx.arc(markerX, markerZ, 4, 0, Math.PI * 2);
    ctx.fill();

    // مؤشر اتجاه النظر
    ctx.strokeStyle = '#ffe07d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(markerX, markerZ);
    ctx.lineTo(markerX - Math.sin(player.yaw) * 10, markerZ - Math.cos(player.yaw) * 10);
    ctx.stroke();
  }
}
