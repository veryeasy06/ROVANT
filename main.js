import {prepareAvatar} from './avatar.js';
import {PerformanceMonitor} from './performance.js';
import {contactPatch,fleetOcclusion} from './lighting.js';
import {prepareSurfaces} from './surfaces.js';
import {setupPreferences} from './preferences.js';

import * as THREE from 'three';
import { WorldEditor } from './editor.js';
import { SoundEngine } from './audio.js';
import { CHARACTERS, PlayerController, buildCharacterRig } from './player.js';
import { WEAPON_CATALOG } from './weapons.js';
import { IslandWorld } from './world.js';
import { SafeZone } from './safezone.js';
import { RoyalVehicle, spawnFleet } from './vehicles.js';
import { LootManager } from './inventory.js';
import { EnemyManager } from './enemies.js';
import { UIController } from './interface.js';

class ROVANTGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });

    const mobile=matchMedia('(pointer:coarse)').matches;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio,mobile?1:1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(
      62,
      window.innerWidth / window.innerHeight,
      0.2,
      3000
    );

    this.scene.add(this.camera);

    this.sound = new SoundEngine();
    this.selectedCharacter = CHARACTERS[0];
    this.quality = mobile?'low':'medium';
    document.getElementById('setting-quality').value=this.quality;
    this.renderer.shadowMap.enabled=!mobile;
    this.sensitivity = 1.0;

    document.body.classList.remove('scoped');
    this.mode = 'lobby';
    this.paused = false;
    this.matchTime = 0;
    this.kills = 0;
    this.moveInput = { x: 0, y: 0 };
    this.isFiring = false;
    this.tracers = [];
    this.particles = [];
    this.keys = {};
    this.cameraMode = 'third';

    this.ui = new UIController({
      onClickSound: () => this.sound.playClick(),
      onStartBattle: () => this.startBattle(),
      onRematch: () => this.startBattle(),
      onLeaveMatch: () => this.enterLobby(),
      onPause: (p) => { this.paused = p; },

      onToggleAudio: () => {
        const next = !this.sound.enabled;
        this.sound.setEnabled(next);
        if (next) this.sound.startBGM(this.mode === 'battle' ? 'battle' : 'lobby');
        return next;
      },

      onSetAudio: (val) => {
        this.sound.setEnabled(val);
        if (val) this.sound.startBGM(this.mode === 'battle' ? 'battle' : 'lobby');
      },

      onQualityChange: (q) => {
        this.quality = q;

        this.renderer.setPixelRatio(
          q === 'low' ? 0.85 :
          q === 'medium' ? Math.min(window.devicePixelRatio, 1.5) :
          Math.min(window.devicePixelRatio, 2)
        );

        this.renderer.shadowMap.enabled = q !== 'low';
      },

      onSensitivityChange: (s) => { this.sensitivity = s; },

      onSelectCharacter: (char) => {
        this.selectedCharacter = char;
        if (this.mode === 'lobby') this.buildLobbyShowcase();
      },

      onMoveInput: (x, y) => {
        this.moveInput.x = x;
        this.moveInput.y = y;
      },

      onCameraDelta: (dx, dy) => this.rotateCamera(dx, dy),
      onFireState: (f) => { this.isFiring = f; },
      onProne: () => this.player?.changeStance('prone',this.world),
      onGrenade: () => this.throwGrenade(),
      onJump: () => this.player && this.player.jump(),

      onToggleCrouch: () => {
        this.player?.changeStance('crouch',this.world);
      },

      onToggleSprint: () => {
        if (this.player) this.player.isSprinting = !this.player.isSprinting;
      },

      onToggleAim: () => {
        if (this.player) this.player.isAiming = !this.player.isAiming;
      },

      onReload: () => this.player && this.player.startReload(this.sound),
      onSwapWeapon: () => this.player && this.player.swapWeapon(),

      onSelectSlot: (idx) => {
        if (this.player && this.player.slots[idx]) {
          this.player.activeSlot = idx;
          this.player.reloading = false;
          this.player.equipMesh();
        }
      },

      onUseMedkit: () =>
        this.player && this.lootManager &&
        this.lootManager.useMedkit(this.player, this.sound),

      onLoot: () => this.collectNearbyLoot(),
      onToggleVehicle: () => this.toggleVehicle()
    });

    this.admin = false;
    this.adminFly = false;
    this.adminFree = false;
    this.adminBots = false;
    this.adminZone = false;
    this.adminNoclip = true;
    this.adminSpeed = 45;
    this.adminPanel = document.createElement('div');
    this.adminPanel.className='rvadmin';
    this.adminPanel.style.display='none';
    this.adminPanel.innerHTML='<strong>ROVANT / ADMIN</strong><small data-stats></small><div class="grid"></div>';
    document.body.appendChild(this.adminPanel);
    this.editor=new WorldEditor(this);
    this.monitor=new PerformanceMonitor(this);
    this.adminStats=this.adminPanel.querySelector('[data-stats]');
    for(const [label,fn] of [['محرر F2',()=>this.editor.active?this.editor.close():this.editor.open()],['طيران F9',()=>{this.editor.close();this.adminKey('F9');}],['كاميرا F7',()=>{this.editor.close();this.adminKey('F7');}],['تصادم F10',()=>this.adminKey('F10')],['بوتات F6',()=>this.adminKey('F6')],['زون F4',()=>this.adminKey('F4')],['سرعة +',()=>this.adminKey('Equal')],['سرعة −',()=>this.adminKey('Minus')],['الأداء',()=>this.monitor.set(this.monitor.panel.hidden)],['خروج F8',()=>this.adminKey('F8')]]){
      const b=document.createElement('button');b.textContent=label;b.dataset.adminAction=label;b.onclick=()=>{this.keys={};fn();};this.adminPanel.querySelector('.grid').append(b);
    }
    const atlas=this.atlas=document.getElementById('atlas');
    document.getElementById('open-atlas').onclick=()=>{
      if(this.mode!=='battle'||this.paused||this.editor.active||this.winUntil)return;
      if(!this.ui.openAtlas(this.player,this.safeZone))return;
      if(document.pointerLockElement)document.exitPointerLock();
      this.keys={};
      this.isFiring=false;
      this.moveInput={x:0,y:0};
    };
    // The close event may arrive a frame after the dialog has disappeared.
    // Read .open directly so the next keyboard action is never swallowed.
    atlas.onclose=()=>{
      if(atlas.open)return;
      document.getElementById('atlas-canvas').onclick=null;
      document.getElementById('clear-pin').onclick=null;
      document.getElementById('open-atlas').blur();
    };
    this.doorButton=document.getElementById('btn-door');
    this.doorButton.onclick=()=>{
      const gate=this.world?.nearestDoor;
      if(gate&&!this.adminFly&&!this.player.inVehicle)gate.open=!gate.open;
    };
    setupPreferences(this);
    document.getElementById('skip-win').onclick=()=>{if(this.winUntil)this.endMatch(true);};
    this.bindGlobalControls();
    this.enterLobby();
    this.renderer.render(this.scene,this.camera);
    document.getElementById('loading-screen').classList.add('hidden');
    this.lastTime=performance.now();
    requestAnimationFrame((t) => this.loop(t));
    // The fitting room does not need terrain or asphalt. Load them while
    // the player selects a kit. A failed transfer can be retried at launch.
    this.surfacesReady=prepareSurfaces().then(()=>true,error=>{
      console.warn('World textures not ready',error);
      return false;
    }).finally(()=>{window.__GAME_BOOTED__=true;});
  }

  resetAdmin() {
    this.monitor.set(false);
    this.editor?.close();
    if(this.player) this.player.adminGod = false;
    this.admin = this.adminFly = this.adminFree = false;
    this.adminPanel.style.display = 'none';
    this.camera.far = 3000;
    this.camera.updateProjectionMatrix();
  }

  adminKey(code) {
    const p = this.player;
    if(code === 'F8') {
      if(this.admin) { this.stopAdminFlight(); this.resetAdmin(); }
      else {
        if(p.inVehicle) this.vehicle.exit(p);
        this.admin = true; p.adminGod = true;
        this.adminBots = false; this.adminZone = false;
        this.adminNoclip = true;
        this.camera.far = 18000; this.camera.updateProjectionMatrix();
        this.adminPanel.style.display = 'block';
        if(document.pointerLockElement)document.exitPointerLock();
      }
      return;
    }
    if(!this.admin) return;
    if(code === 'F9' || code === 'F7') {
      if(p.inVehicle) this.vehicle.exit(p);
      const free = code === 'F7';
      if(this.adminFly && this.adminFree === free) this.stopAdminFlight();
      else {
        if(this.adminFly) this.stopAdminFlight();
        this.adminFly = true; this.adminFree = free;
        this.adminPosition = p.position.clone().add(new THREE.Vector3(0,3,0));
        p.velocity.set(0,0,0); this.isFiring = false;
      }
    }
    if(code === 'F10') this.adminNoclip = !this.adminNoclip;
    if(code === 'F6') this.adminBots = !this.adminBots;
    if(code === 'F4') this.adminZone = !this.adminZone;
    if(code === 'Equal') this.adminSpeed = Math.min(250,this.adminSpeed+15);
    if(code === 'Minus') this.adminSpeed = Math.max(5,this.adminSpeed-15);
  }

  stopAdminFlight() {
    if(!this.adminFly) return;
    const p = this.player;
    if(!this.adminFree) {
      // Return to the safe takeoff position, never land inside a roof or wall.
      p.position.copy(this.adminTakeoff || p.position);
      p.rig.root.position.copy(p.position);
    }
    p.velocity.set(0,0,0);
    this.adminFly = this.adminFree = false;
    this.adminTakeoff = null;
    this.updatePlayerVisibility();
  }

  updateAdminFlight(dt, input) {
    const p = this.player;
    if(!this.adminTakeoff) this.adminTakeoff = p.position.clone();
    const pos = this.adminPosition;
    const dir = new THREE.Vector3(-Math.sin(p.yaw)*input.y+Math.cos(p.yaw)*input.x, (this.keys.Space?1:0)-(this.keys.ControlLeft||this.keys.ControlRight?1:0), -Math.cos(p.yaw)*input.y-Math.sin(p.yaw)*input.x);
    if(dir.lengthSq()>1) dir.normalize();
    const delta = dir.multiplyScalar(dt*this.adminSpeed*(this.keys.ShiftLeft||this.keys.ShiftRight?3:1));
    const count = Math.max(1,Math.ceil(delta.length()/.2));
    for(let i=0;i<count;i++) {
      const next=pos.clone().addScaledVector(delta,1/count);
      next.x=THREE.MathUtils.clamp(next.x,this.world.mapBounds.minX,this.world.mapBounds.maxX);
      next.z=THREE.MathUtils.clamp(next.z,this.world.mapBounds.minZ,this.world.mapBounds.maxZ);
      next.y=THREE.MathUtils.clamp(next.y,-5,2500);
      if(this.adminNoclip || (next.y>=this.world.getTerrainHeight(next.x,next.z,next.y) && !this.world.playerBlocked(next.x,next.z,next.y,.34,1.8,0,pos.x,pos.z))) pos.copy(next);
    }
    if(!this.adminFree) {p.position.copy(pos);p.rig.root.position.copy(pos);}
    p.rig.root.visible=false; p.firstPersonRig.visible=false;
    this.camera.position.copy(pos).add(new THREE.Vector3(0,1.6,0));
    this.camera.lookAt(this.camera.position.clone().add(new THREE.Vector3(-Math.sin(p.yaw)*Math.cos(p.pitch),-Math.sin(p.pitch),-Math.cos(p.yaw)*Math.cos(p.pitch))));
  }

  updateCameraButton() {
    const btn = document.getElementById('btn-camera');
    if (!btn) return;

    btn.title=this.cameraMode==='third'?'منظور أول':'منظور ثالث';
  }

  toggleCamera() {
    if (this.mode !== 'battle' || !this.player) return;

    this.cameraMode = this.cameraMode === 'third' ? 'first' : 'third';
    this.updateCameraButton();
    this.updatePlayerVisibility();
  }

  clearFirstPersonRig() {
    if (this.player && this.player.firstPersonRig) {
      this.detachedHands=this.player.firstPersonRig;
      this.detachedHands.removeFromParent();
    }
  }

  clearScene() {
    // Streamed-out meshes still own GPU buffers. Release each shared resource once.
    const resources = new Set();
    const collect = obj => {
      if (obj.geometry) resources.add(obj.geometry);
      if(obj.userData.skinLevels)for(const g of obj.userData.skinLevels)resources.add(g);
      if(obj.isSkinnedMesh)resources.add(obj.skeleton);
      if(obj.userData.far){
        resources.add(obj.userData.near);
        resources.add(obj.userData.far);
      }
      if (obj.isInstancedMesh) resources.add(obj);
      if (obj.shadow) resources.add(obj.shadow);
      if (!obj.material) return;
      for (const mat of [obj.material].flat()) {
        if (resources.has(mat)) continue;
        resources.add(mat);
        for (const value of Object.values(mat)) {
          if (value?.isTexture) resources.add(value);
        }
      }
    };
    this.clearFirstPersonRig();
    this.detachedHands?.traverse(collect);
    this.detachedHands=null;
    for(const template of this.lootManager?.templates.values()||[])template.traverse(collect);
    for(const bot of this.enemyManager?.bots||[]){
      clearTimeout(bot.removalTimer);
      if(!bot.rig.root.parent)bot.rig.root.traverse(collect);
    }
    for (const entry of this.world?.streamEntries || []) {
      if (!entry.obj.parent) entry.obj.traverse(collect);
    }
    for (const child of this.scene.children) {
      if (child !== this.camera) child.traverse(collect);
    }
    if(this.scene.environment)resources.add(this.scene.environment);
    this.scene.environment=null;
    this.contact=null;
    for (const resource of resources) resource.dispose();
    this.renderer.renderLists.dispose();
    this.world = null;
    this.lobbyRig = null;
    for (const child of [...this.scene.children]) {
      if (child !== this.camera) {
        this.scene.remove(child);
      }
    }

    this.tracers = [];
    this.particles = [];
  }

  enterLobby() {
    this.clearVictory();
    this.resetAdmin();
    this.clearFirstPersonRig();

    document.body.classList.remove('scoped');
    this.mode = 'lobby';
    this.paused = false;
    this.isFiring = false;
    this.cameraMode = 'third';
    this.player = null;

    document.getElementById('battle-hud').classList.add('hidden');
    document.getElementById('end-screen').classList.add('hidden');
    document.getElementById('main-menu').classList.remove('hidden');

    this.clearScene();

    this.thrown=[];
    this.ui.pin=null;
    this.ui.mapImage=null;this.ui.mapWorld=null;
    this.fleet=[];this.vehicle=null;this.lootManager=null;this.enemyManager=null;this.safeZone=null;
    this.scene.fog=null;
    this.renderer.toneMapping=THREE.NoToneMapping;
    this.scene.background=new THREE.Color(0x172438);
    this.scene.add(new THREE.HemisphereLight(0xffe8c7,0x8191aa,2));
    const key=new THREE.DirectionalLight(0xffd796,3);
    key.position.set(3,5,3);this.scene.add(key);
    this.buildLobbyShowcase();
    this.sound.startBGM('lobby');
  }

  buildLobbyShowcase() {
    if (this.lobbyRig) {
      this.lobbyRig.root.traverse(node=>{
        if(node.isSkinnedMesh)node.skeleton.dispose();
        if(node.isMesh){node.geometry.dispose();node.material.dispose();}
      });
      this.lobbyRig.root.removeFromParent();
    }

    this.lobbyRig = buildCharacterRig(this.selectedCharacter, true);

    const y = 0;
    this.lobbyRig.root.position.set(0, y, 6);
    this.lobbyRig.root.rotation.y = Math.PI + 0.25;
    this.scene.add(this.lobbyRig.root);

    if(this.lobbyPedestal?.parent)return;
    const ped = this.lobbyPedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.8, 0.25, 24),
      new THREE.MeshStandardMaterial({
        color: 0x18181b,
        metalness: 0.8,
        roughness: 0.2
      })
    );

    ped.position.set(0, y + 0.1, 6);
    this.scene.add(ped);

    this.camera.position.set(0, y + 1.8, 10.4);
    this.camera.lookAt(0, y + 1.25, 6);
  }

  async startBattle() {
    if (this.mode === 'loading') return;
    this.mode = 'loading';
    this.resetAdmin();
    if (window.lockGameLandscape) {
      window.lockGameLandscape();
    }

    this.clearFirstPersonRig();
    this.sound.init();
    const loading=document.getElementById('loading-screen');
    const fill=document.getElementById('loading-fill');
    const title=loading.querySelector('.subtitle');
    title.textContent='جارٍ تجهيز الجزيرة…';
    fill.classList.add('indeterminate');
    loading.classList.remove('hidden');
    try {
      if(!await this.surfacesReady)await prepareSurfaces();
      fill.classList.remove('indeterminate');
      for (const [percent,text] of this.battleStages()) {
        title.textContent=text+'…';
        fill.style.width=percent+'%';
        // Give the browser a paint before each heavy phase.
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      }
      loading.classList.add('hidden');
    } catch(err) {
      title.textContent='تعذّر بدء الجولة. أعد تحميل الصفحة.';
      throw err;
    }
  }

  prepareBattle(){
    for (const _ of this.battleStages()) { /* synchronous simulation */ }
  }

  *battleStages(){
    yield [1,'بدء الجولة'];
    document.body.classList.remove('scoped');
    this.paused = false;
    this.matchTime = 0;
    this.kills = 0;
    this.isFiring = false;

    this.cameraMode = 'third';
    this.updateCameraButton();

    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('end-screen').classList.add('hidden');
    document.getElementById('kill-feed').innerHTML = '';

    this.clearScene();

    this.thrown=[];
    this.ui.pin=null;
    this.ui.mapImage=null;
    this.ui.mapWorld=null;
    this.fleet=[];
    this.vehicle=this.lootManager=this.enemyManager=this.safeZone=this.player=null;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=1.015;
    this.world = new IslandWorld(this.scene, this.quality, true);
    yield* this.world.buildStages();
    yield [90,'تجهيز اللاعبين والمركبات'];
    this.editor.restore();
    this.world.updateStreaming({x:0,y:0,z:0},true);
    this.safeZone = new SafeZone(this.scene);

    this.player = new PlayerController(this.scene, this.selectedCharacter);

    if (this.player.firstPersonRig) {
      this.player.firstPersonRig.visible = false;
      this.camera.add(this.player.firstPersonRig);
      this.player.firstPersonRig.position.set(0, 0, 0);
    }

    this.player.position.set(
      0,
      this.world.getTerrainHeight(0, 24)+.22,
      24
    );

    this.player.rig.root.position.copy(this.player.position);
    this.contact=contactPatch();this.scene.add(this.contact);
    this.fleet=spawnFleet(this.scene,this.world);
    fleetOcclusion(this.fleet,this.contact);
    if(!this.fleet.length)this.fleet.push(new RoyalVehicle(this.scene,this.world,12,16));
    this.vehicle=this.fleet[0];
    this.lootManager = new LootManager(this.scene, this.world);
    this.enemyManager = new EnemyManager(this.scene, this.world);

    this.updateCamera(0, true);
    yield [100,'الجولة جاهزة'];
    this.sound.startBGM('battle');
    this.lastTime=performance.now();
    this.mode='battle';
    document.getElementById('battle-hud').classList.remove('hidden');
  }

  bindGlobalControls() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    const cameraButton = document.getElementById('btn-camera');

    if (cameraButton) {
      cameraButton.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.toggleCamera();
      });
    }

    let lookTouchId = null;
    let lastX = 0;
    let lastY = 0;

    this.canvas.addEventListener('touchstart', (e) => {
      if (this.mode !== 'battle') return;

      const t = e.changedTouches[0];
      lookTouchId = t.identifier;
      lastX = t.clientX;
      lastY = t.clientY;
    }, { passive: true });

    this.canvas.addEventListener('touchmove', (e) => {
      if (this.mode !== 'battle') return;

      for (const t of e.changedTouches) {
        if (t.identifier === lookTouchId) {
          this.rotateCamera(t.clientX - lastX, t.clientY - lastY);
          lastX = t.clientX;
          lastY = t.clientY;
        }
      }
    }, { passive: true });

    this.canvas.addEventListener('touchend', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === lookTouchId) lookTouchId = null;
      }
    });

    window.addEventListener('keydown', (e) => {
      if(e.code==='KeyM'&&!e.repeat){
        if(this.atlas.open)this.atlas.close();
        else document.getElementById('open-atlas').click();
        return;
      }
      if(this.paused||this.atlas.open)return;
      if(this.winUntil&&e.code==='Escape'){this.endMatch(true);return;}
      if(this.editor.key(e))return;
      this.keys[e.code] = true;

      if (this.mode !== 'battle' || !this.player) return;

      if (['F4','F6','F7','F8','F9','F10'].includes(e.code) || (this.admin && ['Equal','Minus'].includes(e.code))) {
        e.preventDefault(); if(!e.repeat) this.adminKey(e.code); return;
      }
      if(this.adminFly && ['Space','ControlLeft','ControlRight','KeyE','KeyV','KeyC'].includes(e.code)) {e.preventDefault();return;}
      if (e.code === 'Space') this.player.jump();
      if (e.code === 'KeyR') this.player.startReload(this.sound);
      if (e.code === 'KeyQ') this.player.swapWeapon();
      if(e.code==='KeyG'&&!e.repeat)this.doorButton.click();
      if (e.code === 'KeyF') this.collectNearbyLoot();
      if (e.code === 'KeyE') this.toggleVehicle();
      if (e.code === 'KeyH') this.lootManager.useMedkit(this.player, this.sound);
      if(!e.repeat&&e.code==='KeyC')this.player.changeStance('crouch',this.world);
      if(!e.repeat&&e.code==='KeyZ')this.player.changeStance('prone',this.world);
      if(!e.repeat&&e.code==='KeyT')this.throwGrenade();
      if (e.code === 'KeyV') this.toggleCamera();
    });

    window.addEventListener('blur', () => { this.keys = {}; this.isFiring = false; });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if(this.editor.active||this.paused)return;
      if (this.mode === 'battle' && e.button === 0) {
        this.isFiring = true;

        if (
          document.pointerLockElement !== this.canvas &&
          this.canvas.requestPointerLock
        ) {
          try {
            this.canvas.requestPointerLock();
          } catch (_) {}
        }
      }
    });

    this.canvas.addEventListener('contextmenu',e=>e.preventDefault());
    this.canvas.addEventListener('mousedown',e=>{
      if(e.button===2&&this.mode==='battle'&&!this.adminFly)this.player.isAiming=true;
    });
    window.addEventListener('mouseup', e => {
      if(e.button===2&&this.player)this.player.isAiming=false;
      this.isFiring = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (
        this.mode === 'battle' &&
        document.pointerLockElement === this.canvas
      ) {
        this.rotateCamera(e.movementX, e.movementY);
      }
    });
  }

  rotateCamera(dx, dy) {
    if (!this.player) return;

    const factor = 0.0045 * this.sensitivity * (this.player?.isAiming?this.ads:1) / (this.player?.isAiming ? this.player.gear.scope||1.4 : 1);
    this.player.yaw -= dx * factor;

    this.player.pitch = THREE.MathUtils.clamp(
      this.player.pitch + dy * factor*this.invert,
      this.adminFly ? -1.55 : -0.45,
      this.adminFly ? 1.55 : 0.72
    );
  }

  collectNearbyLoot() {
    if (!this.player || !this.lootManager) return;

    const crate = this.lootManager.getNearestCrate(this.player.position);

    if (crate) {
      if(!this.lootManager.collectCrate(crate, this.player, this.sound))return;
      this.spawnBurst(crate.position, 0xf5b942);
    }
  }

  toggleVehicle() {
    if (!this.player || !this.vehicle || this.adminFly) return;

    if (this.player.inVehicle) {
      this.vehicle.exit(this.player);
    } else if (
      this.player.position.distanceTo(this.vehicle.position) < 4.2
    ) {
      this.vehicle.enter(this.player, this.sound);
    }
  }

  firePlayerWeapon() {
    const p = this.player;
    if (!p) return;

    const st = p.currentWeaponState;
    const spec = p.currentWeaponSpec;

    if (!st || !spec || p.reloading || p.fireCooldown > 0 || p.inVehicle) return;

    if (st.ammo <= 0) {
      p.startReload(this.sound);
      return;
    }

    st.ammo--;
    p.fireCooldown = spec.fireRate;
    p.recoilOffset = spec.recoil;
    p.pitch = Math.max(-0.45, p.pitch - spec.recoil * 0.45);

    this.sound.playGunshot(spec.family||spec.id);

    const weaponMeshes = [
      p.weaponMesh,
      p.firstPersonWeaponMesh
    ];

    for (const weaponMesh of weaponMeshes) {
      if (!weaponMesh) continue;

      const mf = weaponMesh.getObjectByName('muzzleFlash');

      if (mf) {
        mf.material.opacity = 1;
        setTimeout(() => {
          mf.material.opacity = 0;
        }, 55);
      }
    }

    const raycaster = new THREE.Raycaster();
    raycaster.far = spec.range;

    for (let i = 0; i < spec.pellets; i++) {
      const spreadX =
        (Math.random() - 0.5) * spec.spread * (p.isAiming ? 0.35 : 1);

      const spreadY =
        (Math.random() - 0.5) * spec.spread * (p.isAiming ? 0.35 : 1);

      raycaster.setFromCamera(
        new THREE.Vector2(spreadX, spreadY),
        this.camera
      );

      const startPos = p.position.clone().add(
        new THREE.Vector3(0, p.eyeHeight-.13, 0)
      );

      const endPos = raycaster.ray.origin.clone().addScaledVector(
        raycaster.ray.direction,
        spec.range
      );

      let hitBot = null;
      let minHitDist = spec.range;

      for (const bot of this.enemyManager.bots) {
        if (!bot.alive) continue;

        const botCenter = bot.position.clone().add(
          new THREE.Vector3(0, 1.15, 0)
        );

        const distToRay = raycaster.ray.distanceToPoint(botCenter);
        const distToBot = startPos.distanceTo(botCenter);

        if (distToRay < 0.78 && distToBot < minHitDist) {
          if (!this.world.checkRayBlocked(startPos, botCenter)) {
            minHitDist = distToBot;
            hitBot = bot;
            endPos.copy(botCenter);
          }
        }
      }

      const gun=this.cameraMode==='first'?p.firstPersonWeaponMesh:p.weaponMesh;
      const muzzle=gun?.getObjectByName('muzzleFlash');
      const source=muzzle?muzzle.getWorldPosition(new THREE.Vector3()):startPos;
      if(this.world.damageDoor(startPos,endPos)){
        this.spawnBurst(endPos,0xa87b4f);hitBot=null;
      }
      this.spawnTracer(source,endPos,0xffd080);

      if (hitBot) {
        this.sound.playHit();
        this.ui.showHitMarker();
        this.spawnBurst(endPos, 0xe62e3d);

        this.enemyManager.damageBot(
          hitBot,
          spec.damage,
          this.selectedCharacter.name,
          (killer, victim) => {
            this.kills++;
            this.ui.pushKillFeed(killer, victim);
          }
        );
      }
    }
  }

  throwGrenade(){
    const p=this.player;
    if(!p?.alive||this.mode!=='battle'||this.paused||this.winUntil||this.adminFly||
       this.atlas.open||p.inVehicle||!p.grenades||this.thrown.length)return;
    const mesh=new THREE.Mesh(new THREE.SphereGeometry(.095,10,7),
      new THREE.MeshStandardMaterial({color:0x68754c,roughness:.68}));
    mesh.position.copy(p.position);mesh.position.y+=p.eyeHeight-.08;
    const velocity=this.camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(19);
    velocity.y+=6;
    this.thrown.push({mesh,velocity,time:1.85});this.scene.add(mesh);
    this.sound.playTone(450,'triangle',.085,.2,210);
    p.grenades--;
  }

  advanceGrenades(dt){
    for(const g of this.thrown){
      const pos=g.mesh.position,v=g.velocity;
      const next=pos.clone().addScaledVector(v,dt);
      v.y-=19*dt;
      if(this.world.checkRayBlocked(pos,next)){
        v.multiplyScalar(-.22);v.y=Math.min(0,v.y);
      }else pos.copy(next);
      const floor=this.world.getTerrainHeight(pos.x,pos.z,pos.y,.1)+.1;
      if(pos.y<floor){
        pos.y=floor;v.y=Math.abs(v.y)*.28;v.x*=.63;v.z*=.63;
      }
      g.time-=dt;
      g.mesh.material.emissive.setHex(Math.sin(g.time*22)>0?0x9c2e08:0x0);
      if(g.time>0)continue;
      this.spawnBurst(pos,0xffb444);this.spawnBurst(pos,0x665b54);
      this.sound.playNoise(.52,.55,580,'lowpass');
      this.sound.playTone(115,'triangle',.38,.64,27);
      for(const actor of [this.player,...this.enemyManager.bots]){
        if(!actor.alive||this.winUntil)continue;
        const target=actor.position.clone();target.y+=actor.isProne?.3:.9;
        const d=target.distanceTo(pos);
        if(d>=9||this.world.checkRayBlocked(pos,target))continue;
        const damage=160*(1-d/9);
        if(actor===this.player){actor.takeDamage(damage);this.ui.flashDamage();}
        else this.enemyManager.damageBot(actor,damage,this.selectedCharacter.name,(killer,victim)=>{
          this.kills++;this.ui.pushKillFeed(killer,victim);
        });
      }
      g.mesh.removeFromParent();g.mesh.geometry.dispose();g.mesh.material.dispose();
    }
    if(this.thrown[0]?.time<=0)this.thrown.length=0;
  }

  spawnTracer(from, to, color = 0xffb703) {
    const geo = new THREE.BufferGeometry().setFromPoints([from, to]);

    const mat = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85
    });

    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    const life=THREE.MathUtils.clamp(from.distanceTo(to)/480,.045,.24);
    line.frustumCulled=false;
    this.tracers.push({line,life,span:life,from:from.clone(),to:to.clone()});
  }

  spawnBurst(pos, color) {
    const geo = new THREE.SphereGeometry(0.12, 6, 6);
    const batch={remaining:5};
    const mat = new THREE.MeshBasicMaterial({ color });

    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos);
      this.scene.add(m);

      this.particles.push({
        mesh: m,batch,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 6,
          Math.random() * 5,
          (Math.random() - 0.5) * 6
        ),
        life: 0.35
      });
    }
  }

  updatePlayerVisibility() {
    if (!this.player || !this.player.rig) return;

    const rig = this.player.rig;
    const firstPersonRig = this.player.firstPersonRig;

    if (!rig.root) return;

    if (this.player.inVehicle) {
      rig.root.visible = false;
      if (firstPersonRig) firstPersonRig.visible = false;
      return;
    }

    rig.root.visible = this.cameraMode !== 'first';

    if (firstPersonRig) {
      firstPersonRig.visible = this.cameraMode === 'first';
    }
  }

  updateCamera(dt, snap = false) {
    const p = this.player;
    if (!p) return;

    this.updatePlayerVisibility();

    const zoom=p.isAiming&&!p.inVehicle?p.gear.scope:0;
    document.body.classList.toggle('scoped',!!zoom);
    const targetFov = zoom?2*Math.atan(Math.tan(Math.PI/5)/zoom)*180/Math.PI:p.isAiming ? 55 : (p.isSprinting ? this.fov+3 : this.fov);

    this.camera.fov = THREE.MathUtils.lerp(
      this.camera.fov,
      targetFov,
      snap ? 1 : dt * 8
    );

    this.camera.updateProjectionMatrix();

    if (this.cameraMode === 'first' && !p.inVehicle) {
      const eyeHeight = p.eyeHeight;

      const camPos = p.position.clone().add(
        new THREE.Vector3(0, eyeHeight, 0)
      );

      this.camera.position.copy(camPos);

      const forward = new THREE.Vector3(
        -Math.sin(p.yaw) * Math.cos(p.pitch),
        -Math.sin(p.pitch),
        -Math.cos(p.yaw) * Math.cos(p.pitch)
      );

      this.camera.lookAt(
        camPos.clone().addScaledVector(forward, 30)
      );

      return;
    }

    const dist = p.inVehicle ? 9 : (p.isAiming ? 1.38 : 1.93);
    const height = p.inVehicle ? 3.2 : p.eyeHeight + .29;

    const offset = new THREE.Vector3(
      Math.sin(p.yaw) * dist,
      height + Math.sin(p.pitch) * 1.5,
      Math.cos(p.yaw) * dist
    );

    // Over the shoulder, with a clear line of sight to the reticle.
    const shoulder=p.inVehicle?0:p.isAiming?.46:.76;
    offset.x+=Math.cos(p.yaw)*shoulder;
    offset.z-=Math.sin(p.yaw)*shoulder;
    const camPos = p.position.clone().add(offset);
    const groundAtCam =
      this.world.getTerrainHeight(camPos.x, camPos.z, p.position.y) + 0.7;

    if (camPos.y < groundAtCam) camPos.y = groundAtCam;

    const eye=p.position.clone().add(new THREE.Vector3(0,p.eyeHeight,0));
    for(let i=0;i<10&&this.world.checkRayBlocked(eye,camPos);i++)camPos.lerp(eye,.25);
    if(!p.inVehicle&&this.world.checkRayBlocked(eye,this.camera.position))snap=true;
    if(!p.inVehicle&&camPos.distanceTo(eye)<.61)p.rig.root.visible=false;
    this.camera.position.lerp(
      camPos,
      snap ? 1 : Math.min(1, dt * 10)
    );

    const lookTarget = p.position.clone().add(
      new THREE.Vector3(
        -Math.sin(p.yaw) * 15,
        height - Math.sin(p.pitch) * 5 - (p.inVehicle?0:.56),
        -Math.cos(p.yaw) * 15
      )
    );

    this.camera.lookAt(lookTarget);
  }

  startVictory(){
    if(this.winUntil)return;
    this.winUntil=performance.now()+20000;
    this.sound.playVictory();
    document.exitPointerLock?.();
    const banner=document.getElementById('victory');
    banner.classList.remove('hidden');
    for(let i=0;i<42;i++){
      const spark=document.createElement('i');
      spark.style.left=(i*61%100)+'%';
      spark.style.animationDelay=-(i%17)*.27+'s';
      spark.style.animationDuration=(3+i%6*.55)+'s';
      banner.append(spark);
    }
    this.winTimer=setTimeout(()=>this.endMatch(true),20000);
  }

  clearVictory(){
    clearTimeout(this.winTimer);this.winUntil=0;
    const banner=document.getElementById('victory');
    banner.classList.add('hidden');
    banner.querySelectorAll('i').forEach(el=>el.remove());
  }

  endMatch(won) {
    if (this.mode === 'ended') return;

    this.resetAdmin();
    this.clearVictory();
    document.body.classList.remove('scoped');
    for(const id of ['pause-menu','layout-editor','modal-settings'])document.getElementById(id).classList.add('hidden');
    this.mode = 'ended';
    this.isFiring = false;

    if (document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch (_) {}
    }

    document.getElementById('battle-hud').classList.add('hidden');

    const endScreen = document.getElementById('end-screen');
    endScreen.classList.remove('hidden');

    if (won) {
      document.getElementById('end-crown').textContent = '✦';
      document.getElementById('end-title').textContent = 'أنت المنتصر! ✦';
      document.getElementById('end-subtitle').textContent = 'أنت آخر الناجين!';
    } else {
      this.sound.playDefeat();
      document.getElementById('end-crown').textContent = '💀';
      document.getElementById('end-title').textContent = 'انتهت المعركة!';
      document.getElementById('end-subtitle').textContent =
        'حاول مجدداً لتصبح الملك.';
    }

    const mins = String(Math.floor(this.matchTime / 60)).padStart(2, '0');
    const secs = String(Math.floor(this.matchTime % 60)).padStart(2, '0');

    document.getElementById('end-kills').textContent = this.kills;
    document.getElementById('end-time').textContent = `${mins}:${secs}`;

    document.getElementById('end-weapons').textContent =
      Array.from(this.player.usedWeapons).join('، ');
  }

  loop(now) {
    requestAnimationFrame((t) => this.loop(t));

    if (this.mode === 'loading' || this.paused || this.atlas.open || this.mode === 'ended') {
      this.monitor.last=0;
      this.lastTime=now;
      return;
    }
    const frameMs=now-this.lastTime;
    const dt=Math.min(.05,frameMs/1000);
    this.lastTime = now;

    if (this.mode === 'lobby') {
      if(this.lastLobbyFrame&&now-this.lastLobbyFrame<60)return;
      this.lastLobbyFrame=now;
      if (this.lobbyRig) {
        this.lobbyRig.root.rotation.y += dt * 0.45;
      }

      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.mode === 'battle' && !this.paused) {
      if(this.winUntil){
        document.querySelector('#skip-win span').textContent=Math.ceil(Math.max(0,this.winUntil-performance.now())/1000);
      }else this.matchTime+=dt;

      const kbInput = {
        x: this.moveInput.x,
        y: this.moveInput.y
      };

      if (this.keys['KeyW'] || this.keys['ArrowUp']) kbInput.y = 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) kbInput.y = -1;
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) kbInput.x = -1;
      if (this.keys['KeyD'] || this.keys['ArrowRight']) kbInput.x = 1;
      if(!matchMedia('(pointer:coarse)').matches)this.player.isSprinting=!!this.keys.ShiftLeft;

      if(this.admin) {
        this.player.hp=this.player.maxHp; this.player.shield=this.player.maxShield;
        for(const st of this.player.slots) if(st) {st.ammo=WEAPON_CATALOG[st.id].magSize;st.reserve=999;}
      }
      if(this.adminFly) this.updateAdminFlight(dt,kbInput);
      else this.player.update(dt, kbInput, this.world, this.sound);
      {
        let best=Infinity;
        for(const v of this.fleet){
          const d=v.position.distanceToSquared(this.player.position);
          v.mesh.visible=d<360000;
          if(!this.player.inVehicle&&d<best){best=d;this.vehicle=v;}
        }
      }
      this.vehicle.update(dt, kbInput);
      if(!this.winUntil&&(!this.admin || this.adminZone)) this.safeZone.update(dt);
      this.advanceGrenades(dt);
      this.world.updateDoors(dt,this.player.position);
      const door=this.world.nearestDoor;
      this.doorButton.classList.toggle('hidden',!door||this.adminFly||this.player.inVehicle);
      if(door)this.doorButton.textContent=door.open?'إغلاق • G':'فتح • G';
      this.lootManager.update(dt,this.player.position,this.player.gear);

      if (!this.winUntil&&this.safeZone.isOutside(this.player.position)) {
        this.player.takeDamage(this.safeZone.damagePerSec * dt);
      }

      if (this.isFiring && !this.adminFly) {
        this.firePlayerWeapon();
      }

      if(!this.admin || this.adminBots) this.enemyManager.update(
        dt,
        this.player,
        this.safeZone,
        this.lootManager,
        (dmg) => {
          this.player.takeDamage(dmg);
          this.ui.flashDamage();
        },
        (killer, victim) => this.ui.pushKillFeed(killer, victim),
        (from, to) => this.spawnTracer(from, to, 0xef4444)
      );

      for (let i = this.tracers.length - 1; i >= 0; i--) {
        const shot=this.tracers[i];
        shot.life-=dt;
        const t=Math.min(1,1-shot.life/shot.span);
        const start=shot.from.clone().lerp(shot.to,Math.max(0,t-.23));
        const end=shot.from.clone().lerp(shot.to,t);
        shot.line.geometry.setFromPoints([start,end]);

        if (this.tracers[i].life <= 0) {
          this.scene.remove(this.tracers[i].line);
          this.tracers[i].line.geometry.dispose();
          this.tracers[i].line.material.dispose();
          this.tracers.splice(i, 1);
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];

        pt.life -= dt;
        pt.mesh.position.addScaledVector(pt.vel, dt);

        if (pt.life <= 0) {
          this.scene.remove(pt.mesh);
          if(--pt.batch.remaining===0){
            pt.mesh.geometry.dispose();
            pt.mesh.material.dispose();
          }
          this.particles.splice(i, 1);
        }
      }

      this.contact.visible=this.player.isGrounded&&!this.player.inVehicle&&!this.adminFly;
      this.contact.position.copy(this.player.position);this.contact.position.y+=.055;
      if(!this.adminFly) this.updateCamera(dt);
      this.world.updateStreaming(this.camera.position);
      if(this.admin) {
        const a=this.adminFly?this.adminPosition:this.player.position;
        this.adminStats.textContent=`${frameMs>0?(1000/frameMs).toFixed(1):'—'} FPS | سرعة ${this.adminSpeed} م/ث\nX ${a.x.toFixed(1)} | Y ${a.y.toFixed(1)} | Z ${a.z.toFixed(1)}\nالمناطق: ${this.world.streamStats?.loaded??0} | انتظار: ${this.world.streamStats?.pending??0}`;
        const states={'محرر F2':this.editor.active,'طيران F9':this.adminFly&&!this.adminFree,'كاميرا F7':this.adminFree,'تصادم F10':!this.adminNoclip,'بوتات F6':this.adminBots,'زون F4':this.adminZone};
        for(const b of this.adminPanel.querySelectorAll('button')){const state=states[b.dataset.adminAction];if(state!==undefined){b.style.background=state?'#126b78':'';b.setAttribute('aria-pressed',String(state));}}

      }

      const aliveBots = this.enemyManager.bots.filter(b => b.alive).length;
      const aliveCount = aliveBots + (this.player.alive ? 1 : 0);

      this.ui.updateHUD({
        player: this.player,
        aliveCount,
        kills: this.kills,
        matchTime: this.matchTime,
        safeZone: this.safeZone,
        lootManager: this.lootManager,
        nearCrate: this.lootManager.getNearestCrate(this.player.position),
        nearVehicle: this.player.position.distanceTo(this.vehicle.position) < 4.2,
        bots: this.enemyManager.bots,
        vehicle: this.vehicle
      });

      if (!this.admin && !this.player.alive) {
        this.endMatch(false);
      } else if (!this.admin && aliveBots === 0) {
        this.startVictory();
      }
    }

    this.renderer.render(this.scene, this.camera);
    if(this.mode==='battle')this.monitor.sample(now);
  }
}

window.addEventListener('DOMContentLoaded', async () => {
  try {await prepareAvatar();}
  catch(error){
    document.querySelector('#loading-screen .subtitle').textContent='تعذّر تحميل الخامات. أعد فتح اللعبة وأنت متصل.';
    throw error;
  }
  new ROVANTGame();
});
