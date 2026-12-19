import {heading,gunArt} from './battle-ui.js';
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

    document.getElementById('btn-role').onclick = () => openModal('modal-characters');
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
      e.currentTarget.setAttribute('aria-pressed',enabled);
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
      document.getElementById('btn-audio-toggle').setAttribute('aria-pressed',isOn);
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
    const showRole=char=>{
      document.getElementById('lobby-char-name').textContent = char.name;
      document.getElementById('lobby-char-desc').textContent = 'سرعة '+Math.round(char.speedBonus*100)+'٪  ·  درع +'+char.armorBonus;
    };
    showRole(CHARACTERS[0]);
    CHARACTERS.forEach((char, idx) => {
      const card = document.createElement('div');
      card.className = 'select-card' + (idx === 0 ? ' selected' : '');
      card.innerHTML = `
        <h3>${char.name}</h3>
        <p>${char.title}</p>
        <div class="stat-mini">السرعة: ${Math.round(char.speedBonus * 100)}% | الدرع: +${char.armorBonus}</div>
      `;
      card.onclick = () => {
        this.cb.onClickSound();
        document.querySelectorAll('#characters-grid .select-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        showRole(char);
        document.getElementById('modal-characters').classList.add('hidden');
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

    bindBtn('btn-prone', () => this.cb.onProne());
    bindBtn('btn-grenade', () => this.cb.onGrenade());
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
      const specForArt=st&&WEAPON_CATALOG[st.id];
      if(slotEl.dataset.item!==(st?.id||'')){
        slotEl.dataset.item=st?.id||'';
        slotEl.title=specForArt?.name||'فارغ';
        slotEl.querySelector('.gun-art').innerHTML=gunArt(specForArt);
      }
      if (st) {
        const spec = WEAPON_CATALOG[st.id];
        document.getElementById(`slot-${idx + 1}-name`).textContent = spec.name;
        document.getElementById(`slot-${idx + 1}-ammo`).innerHTML =
          player.reloading && player.activeSlot === idx ? 'تلقيم...' : `<b>${st.ammo}</b> / ${st.reserve}`;
      } else {
        document.getElementById(`slot-${idx + 1}-name`).textContent = 'فارغ';
        document.getElementById(`slot-${idx + 1}-ammo`).innerHTML = '--';
      }
    });

    heading(player.yaw);
    for(const [button,active] of [['aim',player.isAiming],['crouch',player.isCrouching],['prone',player.isProne],['sprint',player.isSprinting]]){
      document.getElementById('btn-'+button).setAttribute('aria-pressed',String(!!active));
    }
    document.getElementById('bag-level').textContent=player.gear.bag;
    document.getElementById('grenade-count').textContent=player.grenades;
    document.getElementById('btn-grenade').disabled=player.inVehicle||!player.grenades;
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
      (safeZone.phase==='shrink'?'تتقلّص منطقة الأمان • ':'تتقلّص منطقة الأمان خلال ')+
      String(Math.floor(zSec/60)).padStart(2,'0')+':'+String(zSec%60).padStart(2,'0');
    document.getElementById('zone-warning').classList.toggle('hidden', safeZone.phase !== 'shrink');
    document.getElementById('zone-vignette').style.opacity = safeZone.isOutside(player.position) ? '0.85' : '0';

    // رسم الخريطة المصغرة
    this.drawMinimap(player, bots, safeZone, vehicle);
  }

  // The overview and the radar share the same projection and cached terrain.
  openAtlas(player,zone){
    if(!this.mapImage)return false;
    const dialog=document.getElementById('atlas');
    const canvas=document.getElementById('atlas-canvas');
    const ctx=canvas.getContext('2d');
    const unit=canvas.width/8000;
    const pixel=x=>canvas.width/2+x*unit;
    const dot=(x,z,r,fill,line)=>{
      ctx.beginPath();
      ctx.arc(pixel(x),pixel(z),r,0,Math.PI*2);
      if(fill){ctx.fillStyle=fill;ctx.fill();}
      if(line){ctx.lineWidth=4;ctx.strokeStyle=line;ctx.stroke();}
    };
    const draw=()=>{
      ctx.fillStyle='#103347';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(this.mapImage,0,0,canvas.width,canvas.height);
      // Shade the overview from the authored height field. Compute only on first open.
      if(!this.relief){
        const n=184,relief=document.createElement('canvas');
        relief.width=relief.height=n;
        const pen=relief.getContext('2d');
        const image=pen.createImageData(n,n);
        const heights=new Float32Array(n*n);
        for(let i=0;i<n*n;i++){
          const x=(i%n+.5)*8000/n-4000,z=(Math.floor(i/n)+.5)*8000/n-4000;
          const base=this.mapWorld.baseLandHeight(x,z);
          const h=heights[i]=base>32?this.mapWorld.sculpt(x,z,base):base;
          if(h<0)continue;
          const slope=h-.5*(heights[i-1]+heights[i-n]);
          const snow=100*Math.min(1,Math.max(0,(h-95)/110));
          const light=Math.min(65,Math.max(-60,3.6*slope));
          image.data.set([61+snow+light,107+.64*snow+light,64+snow+light,h>38?222:116],4*i);
        }
        pen.putImageData(image,0,0);
        this.relief=relief;
      }
      ctx.drawImage(this.relief,0,0,canvas.width,canvas.height);
      for(const r of this.mapWorld.roads){
        ctx.strokeStyle=r.bridge?'#f7ca77':'#e2d2a488';
        ctx.lineWidth=r.bridge?6:3;
        ctx.beginPath();ctx.moveTo(pixel(r.ax),pixel(r.az));
        ctx.lineTo(pixel(r.ax+r.dx*r.len),pixel(r.az+r.dz*r.len));ctx.stroke();
      }
      ctx.strokeStyle='#c6ebff33';
      ctx.lineWidth=2;
      for(let n=1;n<8;n++){
        const a=n*1000*unit;
        ctx.beginPath();ctx.moveTo(a,0);ctx.lineTo(a,canvas.height);
        ctx.moveTo(0,a);ctx.lineTo(canvas.width,a);ctx.stroke();
      }
      dot(zone.center.x,zone.center.y,zone.radius*unit,null,'#63c9ff');
      ctx.textAlign='center';
      ctx.lineJoin='round';
      const label=(text,x,z,urban)=>{
        const size=urban?44:36;
        ctx.font='bold '+size+'px system-ui';
        ctx.lineWidth=9;ctx.strokeStyle='#07141e';
        ctx.fillStyle=urban?'#ffe197':'#f6f3eb';
        ctx.strokeText(text,pixel(x),pixel(z)-20);
        ctx.fillText(text,pixel(x),pixel(z)-20);
      };
      const names={port:['الميناء الشمالي','الميناء الجنوبي'],resort:['منتجع الخليج','منتجع البحيرة'],
        industry:['المنطقة الصناعية'],airport:['المطار الدولي'],military:['القاعدة العسكرية'],power:['محطة الطاقة']};
      for(const f of this.mapWorld.facilities){
        const text=names[f.type]?.shift();
        if(!text)continue;
        dot(f.x,f.z,8,'#ece6d3','#132232');
        label(text,f.x,f.z+(f.type==='power'?340:0),false);
      }
      const places=['المدينة الكبرى','المدينة الساحلية','قرية الوادي','قرية الجبل','قرية النهر','قرية الريف','المزارع الكبرى','قرية السهل'];
      this.mapWorld.settlements.forEach((v,i)=>{
        dot(v.x,v.z,v.urban?13:7,'#e3b55f','#182327');
        if(places[i])label(places[i],v.x,v.z,v.urban);
      });
      dot(player.position.x,player.position.z,15,'#5be9ff','#071a2e');
      if(this.pin){
        dot(this.pin.x,this.pin.z,17,'#fd6d50','#fff');
        const distance=Math.round(Math.hypot(this.pin.x-player.position.x,this.pin.z-player.position.z));
        document.getElementById('atlas-distance').textContent='تبعد العلامة '+distance+' م';
      }else document.getElementById('atlas-distance').textContent='اختر وجهتك على الخريطة';
    };
    canvas.onclick=e=>{
      const r=canvas.getBoundingClientRect();
      this.pin={x:8000*((e.clientX-r.left)/r.width-.5),z:8000*((e.clientY-r.top)/r.height-.5)};
      draw();
    };
    document.getElementById('clear-pin').onclick=()=>{this.pin=null;draw();};
    draw();
    dialog.showModal();
    return true;
  }

  drawMinimap(player, bots, safeZone, vehicle) {
    const ctx = this.minimapCtx;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    const world=vehicle.world;
    const scale=w/520;
    const px=player.position.x,pz=player.position.z;
    if(this.mapWorld!==world||this.mapRevision!==world.houseRevision){
      this.mapWorld=world;this.mapRevision=world.houseRevision;this.relief=null;
      const map=document.createElement('canvas');
      map.width=map.height=2048;
      const pen=map.getContext('2d');
      pen.translate(1024,1024);pen.scale(.256,.256);
      pen.fillStyle='#66733b';
      for(const polygon of world.outlines){
        pen.beginPath();
        for(const [x,z] of polygon)pen.lineTo(x,z);
        pen.closePath();
        pen.strokeStyle='#2d777e';pen.lineWidth=55;pen.stroke();
        pen.strokeStyle='#cbb581';pen.lineWidth=22;pen.stroke();
        pen.fill();
      }
      pen.globalCompositeOperation='source-atop';
      for(let i=0;i<2048;i+=4)for(let j=0;j<2048;j+=4){
        const a=world.terrainNoise(i/24,j/24,17)+.32*world.terrainNoise(i/6,j/6,12);
        pen.fillStyle=a<.48?'#24371d55':a>.78?'#bdad6040':'#7c914222';
        pen.beginPath();pen.arc((i-1024)/.256,(j-1024)/.256,12,0,2*Math.PI);pen.fill();
      }
      pen.globalCompositeOperation='source-over';
      pen.fillStyle='#275571';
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
    ctx.translate(w/2,h/2);
    ctx.strokeStyle='#ffffff66';ctx.lineWidth=1.4;
    for(const r of [w*.28,w*.46]){ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.stroke();}
    ctx.setLineDash([5,7]);ctx.beginPath();ctx.moveTo(-w/2,0);ctx.lineTo(w/2,0);
    ctx.moveTo(0,-h/2);ctx.lineTo(0,h/2);ctx.stroke();ctx.setLineDash([]);
    ctx.rotate(-player.yaw);
    const cone=ctx.createLinearGradient(0,0,0,-w*.45);
    cone.addColorStop(0,'#fff7b773');cone.addColorStop(1,'#fffde400');
    ctx.fillStyle=cone;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-66,-145);ctx.lineTo(66,-145);ctx.fill();
    ctx.restore();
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
      ctx.fillRect(w / 2 + vehicle.position.x * scale - 5, h / 2 + vehicle.position.z * scale - 5, 10, 10);
    }

    // الأعداء القريبون
    ctx.fillStyle = '#ef4444';
    bots.forEach(b => {
      if (!b.alive) return;
      if (b.position.distanceTo(player.position) < 95) {
        ctx.beginPath();
        ctx.arc(w / 2 + b.position.x * scale, h / 2 + b.position.z * scale, 5.2, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // اللاعب
    ctx.restore();
    if(this.pin){
      const dx=this.pin.x-px,dz=this.pin.z-pz;
      const factor=Math.min(scale,(w/2-12)/Math.max(1,Math.abs(dx)),(h/2-29)/Math.max(1,Math.abs(dz)));
      const x=w/2+factor*dx,y=h/2+factor*dz;
      ctx.beginPath();ctx.arc(x,y,4,0,2*Math.PI);
      ctx.fillStyle='#fd6d50';ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.fill();ctx.stroke();
      ctx.fillStyle='#fff';ctx.font='bold 22px system-ui';ctx.textAlign='center';
      const offset=Math.min(w-23,Math.max(23,x));
      const distance=Math.round(Math.hypot(dx,dz))+' م';
      ctx.strokeStyle='#0b1522';ctx.lineWidth=3;ctx.strokeText(distance,offset,y-8);
      ctx.fillText(distance,offset,y-8);
    }
    ctx.save();ctx.direction='ltr';ctx.font='bold 20px Arial';ctx.textAlign='center';
    ctx.fillStyle='#fff';ctx.strokeStyle='#151b1b';ctx.lineWidth=3;
    ctx.strokeText('N',w/2,23);ctx.fillText('N',w/2,23);
    ctx.translate(w/2,h/2);ctx.rotate(-player.yaw);
    ctx.fillStyle='#ffdd16';ctx.beginPath();
    ctx.moveTo(0,-25);ctx.lineTo(20,18);ctx.lineTo(0,10);ctx.lineTo(-20,18);
    ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  }
}
