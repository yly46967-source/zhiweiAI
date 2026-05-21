import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

/* ── Mock Data ────────────────────────────────────────── */

const mockData = {
  personnel: [
    { id: 'E-023', name: '巡检员 王建国', role: '巡检', color: 0x2563eb, status: 'normal', statusText: '正常巡检', path: [[-14,-6],[-8,-4],[0,-2],[6,0],[12,2],[6,4],[0,2],[-8,0]], speed: 0.28 },
    { id: 'E-041', name: '操作工 李明', role: '操作', color: 0xf59e0b, status: 'warning', statusText: '厕所区停留复核', path: [[-11,-9],[-9,-7],[-10,-9],[-12,-8]], speed: 0.12 },
    { id: 'E-078', name: '承包商 张伟', role: '检修', color: 0xef4444, status: 'danger', statusText: '靠近故障泵组', path: [[10,4],[12,6],[13,5],[11,3]], speed: 0.15 },
    { id: 'E-105', name: '班组长 赵强', role: '管理', color: 0x22c55e, status: 'normal', statusText: '正常巡查', path: [[-6,6],[0,4],[6,6],[0,8],[-6,6]], speed: 0.35 },
    { id: 'E-112', name: '安全员 孙磊', role: '安全', color: 0x8b5cf6, status: 'normal', statusText: '罐区巡查', path: [[10,8],[14,10],[12,8],[10,6]], speed: 0.22 }
  ],
  equipment: [
    { id: 'R-102', name: '反应釜 R-102', type: 'reactor', pos: [4, -5], status: 'normal', statusText: '运行', detail: '温度 185°C / 压力 2.4MPa / 转速 120rpm' },
    { id: 'R-103', name: '反应釜 R-103', type: 'reactor', pos: [-2, -5], status: 'normal', statusText: '运行', detail: '温度 192°C / 压力 2.6MPa / 转速 115rpm' },
    { id: 'P-201', name: '泵组 P-201', type: 'pump', pos: [12, 4], status: 'danger', statusText: '故障', detail: '振动 14.2mm/s (阈值8) / 轴承温度 89°C / 电流波动' },
    { id: 'P-202', name: '泵组 P-202', type: 'pump', pos: [8, 6], status: 'normal', statusText: '运行', detail: '振动 2.1mm/s / 轴承温度 45°C / 正常' },
    { id: 'C-08', name: '压缩机 C-08', type: 'compressor', pos: [-6, 8], status: 'warning', statusText: '波动', detail: '出口压力波动 ±0.3MPa / 振动 6.8mm/s (阈值8)' },
    { id: 'T-301', name: '储罐 T-301', type: 'tank', pos: [14, 10], status: 'normal', statusText: '液位 72%', detail: '液位 72% / 温度 28°C / 压力 0.12MPa' },
    { id: 'T-302', name: '储罐 T-302', type: 'tank', pos: [16, 8], status: 'normal', statusText: '液位 58%', detail: '液位 58% / 温度 31°C / 压力 0.11MPa' }
  ],
  zones: [
    { name: '厕所 / 休息区', x: -13, z: -8, w: 7, d: 6, color: 0x60a5fa, risk: 'low' },
    { name: '装置区 A', x: 1, z: -4, w: 16, d: 10, color: 0x2563eb, risk: 'medium' },
    { name: '罐区 / 危险源', x: 14, z: 9, w: 12, d: 10, color: 0xef4444, risk: 'high' },
    { name: '检修隔离区', x: -8, z: 8, w: 10, d: 8, color: 0xf59e0b, risk: 'medium' }
  ],
  alerts: [
    { time: '14:32', level: 'danger', text: 'P-201 泵组故障，附近有人员' },
    { time: '14:28', level: 'warning', text: 'E-041 厕所区停留超12分钟' },
    { time: '14:15', level: 'warning', text: 'C-08 压缩机出口压力波动' }
  ]
};

/* ── Texture Generators ───────────────────────────────── */

function makeConcreteTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2a2e33';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3000; i++) {
    const g = 30 + Math.random() * 30;
    ctx.fillStyle = `rgba(${g},${g+2},${g+5},0.3)`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
  ctx.strokeStyle = 'rgba(80,90,100,0.12)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 512; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke(); }
  for (let y = 0; y < 512; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke(); }
  return new THREE.CanvasTexture(c);
}

function makeMetalTexture(baseColor, rustAmount) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < rustAmount; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const r = 1 + Math.random() * 6;
    ctx.fillStyle = `rgba(${100+Math.random()*40},${60+Math.random()*20},${20+Math.random()*15},${0.15+Math.random()*0.2})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  return new THREE.CanvasTexture(c);
}

/* ── Label Factory (CSS2D) ────────────────────────────── */

function createLabel(text, opts = {}) {
  const { status = 'normal', sub = '', isPerson = false, clickData = null } = opts;
  const div = document.createElement('div');
  div.style.cssText = `
    display:flex;align-items:center;gap:6px;padding:5px 12px;
    background:rgba(6,16,31,0.82);border:1px solid rgba(255,255,255,0.18);
    border-radius:6px;color:#e2e8f0;font:700 12px "Plus Jakarta Sans","Microsoft YaHei",system-ui,sans-serif;
    white-space:nowrap;pointer-events:auto;cursor:pointer;backdrop-filter:blur(6px);
    transition:all .15s ease;position:relative;
  `;
  if (clickData) {
    div.setAttribute('data-label-type', clickData.type);
    div.setAttribute('data-label-data', JSON.stringify(clickData.data));
  }
  div.addEventListener('mouseenter', () => { div.style.borderColor = 'rgba(8,145,178,0.6)'; div.style.background = 'rgba(6,16,31,0.92)'; });
  div.addEventListener('mouseleave', () => { div.style.borderColor = 'rgba(255,255,255,0.18)'; div.style.background = 'rgba(6,16,31,0.82)'; });

  const statusColors = { normal: '#22c55e', warning: '#f59e0b', danger: '#ef4444' };
  const statusIcons = { normal: '✓', warning: '◐', danger: '⚡' };

  if (isPerson) {
    const dot = document.createElement('span');
    dot.style.cssText = `width:8px;height:8px;border-radius:50%;background:${statusColors[status]};flex-shrink:0;`;
    if (status === 'danger') dot.style.boxShadow = `0 0 6px ${statusColors[status]}`;
    div.appendChild(dot);
  } else {
    const icon = document.createElement('span');
    icon.style.cssText = `color:${statusColors[status]};font-size:13px;flex-shrink:0;`;
    icon.textContent = statusIcons[status];
    div.appendChild(icon);
  }

  const txt = document.createElement('span');
  txt.textContent = text;
  div.appendChild(txt);

  if (sub) {
    const s = document.createElement('span');
    s.style.cssText = 'color:#94a3b8;font-weight:500;font-size:11px;';
    s.textContent = sub;
    div.appendChild(s);
  }

  const arrow = document.createElement('div');
  arrow.style.cssText = `position:absolute;left:50%;bottom:-6px;transform:translateX(-50%);
    width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;
    border-top:6px solid rgba(6,16,31,0.82);`;
  div.appendChild(arrow);

  return new CSS2DObject(div);
}

/* ── Geometry Builders ────────────────────────────────── */

function buildReactor(scene, x, z, status) {
  const g = new THREE.Group();
  const metalTex = makeMetalTexture('#4a5568', 60);
  const metalMat = new THREE.MeshStandardMaterial({ map: metalTex, roughness: 0.55, metalness: 0.4 });
  const accentMat = new THREE.MeshStandardMaterial({ color: status === 'danger' ? 0xb91c1c : 0x3b82f6, roughness: 0.3, metalness: 0.5 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 3.2, 32), metalMat);
  body.position.y = 1.8; body.castShadow = true;

  const topDome = new THREE.Mesh(new THREE.SphereGeometry(1.4, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), metalMat);
  topDome.position.y = 3.4;

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.7, 0.4, 32), metalMat);
  base.position.y = 0.2; base.castShadow = true;

  const pipeH = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 2.5, 12), accentMat);
  pipeH.rotation.z = Math.PI / 2; pipeH.position.set(2.2, 1.5, 0);

  const pipeV = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.5, 12), accentMat);
  pipeV.position.set(1.0, 3.8, 0);

  const valve = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 16), accentMat);
  valve.rotation.x = Math.PI / 2; valve.position.set(2.2, 1.5, 0);

  const statusLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 16, 16),
    new THREE.MeshStandardMaterial({
      color: status === 'danger' ? 0xef4444 : status === 'warning' ? 0xf59e0b : 0x22c55e,
      emissive: status === 'danger' ? 0xef4444 : status === 'warning' ? 0xf59e0b : 0x22c55e,
      emissiveIntensity: 1.5
    })
  );
  statusLight.position.set(-0.8, 3.6, 1.2);

  const ladderMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.6 });
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.2, 0.06), ladderMat);
  railL.position.set(-1.5, 1.8, 0.6);
  const railR = railL.clone(); railR.position.x = -1.2;
  for (let i = 0; i < 6; i++) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.04), ladderMat);
    rung.position.set(-1.35, 0.5 + i * 0.55, 0.6);
    g.add(rung);
  }

  g.add(body, topDome, base, pipeH, pipeV, valve, statusLight, railL, railR);
  g.position.set(x, 0, z);
  scene.add(g);
  return { group: g, statusLight };
}

function buildPump(scene, x, z, status) {
  const g = new THREE.Group();
  const baseColor = status === 'danger' ? '#7f1d1d' : '#334155';
  const metalTex = makeMetalTexture(baseColor, status === 'danger' ? 120 : 30);
  const mat = new THREE.MeshStandardMaterial({ map: metalTex, roughness: 0.45, metalness: 0.5 });
  const accentMat = new THREE.MeshStandardMaterial({ color: status === 'danger' ? 0xef4444 : 0x60a5fa, roughness: 0.3, metalness: 0.4 });

  const housing = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1.4), mat);
  housing.position.y = 0.8; housing.castShadow = true;

  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.6, 16), mat);
  motor.rotation.z = Math.PI / 2; motor.position.set(1.8, 0.9, 0); motor.castShadow = true;

  const inlet = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.2, 12), accentMat);
  inlet.rotation.z = Math.PI / 2; inlet.position.set(-1.5, 0.6, 0);

  const outlet = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.0, 12), accentMat);
  outlet.position.set(0, 1.8, 0);

  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.15, 1.8), mat);
  basePlate.position.y = 0.08;

  const statusLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 16, 16),
    new THREE.MeshStandardMaterial({
      color: status === 'danger' ? 0xef4444 : 0x22c55e,
      emissive: status === 'danger' ? 0xef4444 : 0x22c55e,
      emissiveIntensity: 1.5
    })
  );
  statusLight.position.set(0.6, 1.5, 0.8);

  g.add(housing, motor, inlet, outlet, basePlate, statusLight);
  g.position.set(x, 0, z);
  scene.add(g);
  return { group: g, statusLight, motor };
}

function buildCompressor(scene, x, z, status) {
  const g = new THREE.Group();
  const metalTex = makeMetalTexture('#2d3748', 40);
  const mat = new THREE.MeshStandardMaterial({ map: metalTex, roughness: 0.4, metalness: 0.55 });
  const accentMat = new THREE.MeshStandardMaterial({ color: status === 'warning' ? 0xf59e0b : 0x94a3b8, roughness: 0.3, metalness: 0.5 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.1, 2.4, 24), mat);
  body.position.y = 1.4; body.castShadow = true;

  const topCover = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.0, 0.4, 24), mat);
  topCover.position.y = 2.8;

  const pipe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 3, 12), accentMat);
  pipe1.rotation.z = Math.PI / 2; pipe1.position.set(2.0, 1.0, 0.5);

  const pipe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2, 12), accentMat);
  pipe2.rotation.z = Math.PI / 2; pipe2.position.set(-1.8, 1.5, -0.3);

  const flywheel = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.08, 8, 32), accentMat);
  flywheel.rotation.y = Math.PI / 2; flywheel.position.set(1.5, 1.0, 0);

  const baseFrame = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.2, 2), mat);
  baseFrame.position.y = 0.1;

  const statusLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 16, 16),
    new THREE.MeshStandardMaterial({
      color: status === 'warning' ? 0xf59e0b : 0x22c55e,
      emissive: status === 'warning' ? 0xf59e0b : 0x22c55e,
      emissiveIntensity: 1.5
    })
  );
  statusLight.position.set(0, 3.2, 0);

  g.add(body, topCover, pipe1, pipe2, flywheel, baseFrame, statusLight);
  g.position.set(x, 0, z);
  scene.add(g);
  return { group: g, statusLight, flywheel };
}

function buildTank(scene, x, z, status) {
  const g = new THREE.Group();
  const metalTex = makeMetalTexture('#475569', 80);
  const mat = new THREE.MeshStandardMaterial({ map: metalTex, roughness: 0.5, metalness: 0.45 });

  const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 5, 32), mat);
  tank.position.y = 2.8; tank.castShadow = true;

  const topCone = new THREE.Mesh(new THREE.ConeGeometry(2.0, 0.6, 32), mat);
  topCone.position.y = 5.6;

  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.1, 8, 32), mat);
  baseRing.rotation.x = Math.PI / 2; baseRing.position.y = 0.5;

  const railing = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.04, 8, 32),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.6 }));
  railing.rotation.x = Math.PI / 2; railing.position.y = 5.3;

  const ladderMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.6 });
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 5, 0.05), ladderMat);
  railL.position.set(-2.1, 2.8, 1.5);
  const railR = railL.clone(); railR.position.x = -1.8;
  for (let i = 0; i < 10; i++) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.03, 0.03), ladderMat);
    rung.position.set(-1.95, 0.5 + i * 0.5, 1.5);
    g.add(rung);
  }

  const statusLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 16, 16),
    new THREE.MeshStandardMaterial({
      color: status === 'danger' ? 0xef4444 : 0x22c55e,
      emissive: status === 'danger' ? 0xef4444 : 0x22c55e,
      emissiveIntensity: 1.2
    })
  );
  statusLight.position.set(0, 5.9, 0);

  g.add(tank, topCone, baseRing, railing, railL, railR, statusLight);
  g.position.set(x, 0, z);
  scene.add(g);
  return { group: g, statusLight };
}

function buildCoolingTower(scene, x, z) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85, metalness: 0.05 });
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const r = 2.5 + Math.sin(t * Math.PI) * 1.2;
    pts.push(new THREE.Vector2(r, t * 10));
  }
  const tower = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), mat);
  tower.castShadow = true;
  g.add(tower);
  g.position.set(x, 0, z);
  scene.add(g);
}

function buildFlareStack(scene, x, z) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.6 });
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 14, 12), mat);
  stack.position.y = 7; stack.castShadow = true;
  const flameMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 2, transparent: true, opacity: 0.7 });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.5, 8), flameMat);
  flame.position.y = 14.5;
  g.add(stack, flame);
  g.position.set(x, 0, z);
  scene.add(g);
  return flame;
}

function createPersonnelMarker(person) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: person.color, roughness: 0.35 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.45, 6, 12), bodyMat);
  body.position.y = 0.65;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xffd9b3, roughness: 0.5 }));
  head.position.y = 1.1;
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.06, 16),
    new THREE.MeshStandardMaterial({ color: person.color, roughness: 0.3 }));
  hat.position.y = 1.28;

  const ringGeo = new THREE.RingGeometry(0.4, 0.5, 32);
  const ringMat = new THREE.MeshBasicMaterial({ color: person.color, transparent: true, opacity: 0.3, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02;

  g.add(body, head, hat, ring);
  return g;
}

function createSmokeParticles(scene, x, y, z) {
  const count = 30;
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const velocities = [];
  for (let i = 0; i < count; i++) {
    positions[i * 3] = x + (Math.random() - 0.5) * 0.4;
    positions[i * 3 + 1] = y + Math.random() * 2;
    positions[i * 3 + 2] = z + (Math.random() - 0.5) * 0.4;
    velocities.push({ vx: (Math.random() - 0.5) * 0.01, vy: 0.01 + Math.random() * 0.02, vz: (Math.random() - 0.5) * 0.01 });
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({ color: 0x1a1a1a, size: 0.2, transparent: true, opacity: 0.4, depthWrite: false });
  const points = new THREE.Points(geo, mat);
  scene.add(points);
  return { points, velocities };
}

function createPulseSphere(scene, x, y, z, color) {
  const geo = new THREE.SphereGeometry(1.2, 24, 24);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.12, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  scene.add(mesh);
  return mesh;
}

/* ── Main Component ───────────────────────────────────── */

export default function ChemicalFenceScene({ compact = false }) {
  const mountRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const [detailCard, setDetailCard] = useState(null);
  const [activeView, setActiveView] = useState('global');

  const viewPresets = {
    global: { pos: [22, compact ? 18 : 22, 28], target: [0, 2, 2] },
    unit:   { pos: [8, 10, 6], target: [1, 2, -4] },
    tank:   { pos: [20, 12, 16], target: [14, 3, 9] }
  };

  const switchView = useCallback((view) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    const preset = viewPresets[view];
    if (!cam || !ctrl || !preset) return;
    setActiveView(view);
    const startPos = cam.position.clone();
    const startTarget = ctrl.target.clone();
    const endPos = new THREE.Vector3(...preset.pos);
    const endTarget = new THREE.Vector3(...preset.target);
    let t = 0;
    function tween() {
      t += 0.04;
      if (t > 1) t = 1;
      const ease = 1 - Math.pow(1 - t, 3);
      cam.position.lerpVectors(startPos, endPos, ease);
      ctrl.target.lerpVectors(startTarget, endTarget, ease);
      ctrl.update();
      if (t < 1) requestAnimationFrame(tween);
    }
    tween();
  }, [compact]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    /* Scene */
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a1628);
    scene.fog = new THREE.FogExp2(0x0a1628, 0.018);

    /* Camera */
    const camera = new THREE.PerspectiveCamera(45, mount.clientWidth / mount.clientHeight, 0.1, 200);
    camera.position.set(22, compact ? 18 : 22, 28);
    camera.lookAt(0, 0, 0);

    /* WebGL Renderer */
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    mount.appendChild(renderer.domElement);

    /* CSS2D Renderer */
    const labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(mount.clientWidth, mount.clientHeight);
    labelRenderer.domElement.style.position = 'absolute';
    labelRenderer.domElement.style.top = '0';
    labelRenderer.domElement.style.left = '0';
    labelRenderer.domElement.style.pointerEvents = 'none';
    mount.appendChild(labelRenderer.domElement);

    /* Post Processing */
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(mount.clientWidth, mount.clientHeight),
      0.35, 0.4, 0.85
    );
    composer.addPass(bloomPass);

    /* Controls */
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 8;
    controls.maxDistance = 60;
    controls.maxPolarAngle = Math.PI / 2.1;
    controls.target.set(0, 2, 2);

    /* Store refs for view switching */
    cameraRef.current = camera;
    controlsRef.current = controls;

    /* Lights */
    const ambient = new THREE.AmbientLight(0x1a2744, 1.2);
    scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xffe4c4, 1.8);
    sun.position.set(15, 25, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -30; sun.shadow.camera.right = 30;
    sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
    sun.shadow.camera.near = 0.5; sun.shadow.camera.far = 60;
    sun.shadow.bias = -0.001;
    scene.add(sun);

    const moonLight = new THREE.DirectionalLight(0x4488cc, 0.4);
    moonLight.position.set(-10, 15, -10);
    scene.add(moonLight);

    const spotlight1 = new THREE.SpotLight(0xffa94d, 2.5, 30, Math.PI / 6, 0.4);
    spotlight1.position.set(-8, 12, 0);
    spotlight1.target.position.set(-6, 0, 8);
    spotlight1.castShadow = true;
    scene.add(spotlight1); scene.add(spotlight1.target);

    const spotlight2 = new THREE.SpotLight(0x60a5fa, 2, 25, Math.PI / 5, 0.3);
    spotlight2.position.set(10, 10, -5);
    spotlight2.target.position.set(4, 0, -5);
    scene.add(spotlight2); scene.add(spotlight2.target);

    const pointLight1 = new THREE.PointLight(0xff6b35, 1.5, 15);
    pointLight1.position.set(14, 3, 10);
    scene.add(pointLight1);

    /* Ground */
    const concreteTex = makeConcreteTexture();
    concreteTex.wrapS = concreteTex.wrapT = THREE.RepeatWrapping;
    concreteTex.repeat.set(4, 4);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(50, 40),
      new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.9, metalness: 0.02 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    /* Grid */
    const grid = new THREE.GridHelper(50, 50, 0x1e3a5f, 0x0f1d30);
    grid.position.y = 0.02;
    scene.add(grid);

    /* Skybox (gradient sphere) */
    const skyGeo = new THREE.SphereGeometry(80, 32, 32);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { topColor: { value: new THREE.Color(0x0a1628) }, bottomColor: { value: new THREE.Color(0x1a2744) } },
      vertexShader: `varying vec3 vWorldPos; void main(){vec4 wp=modelMatrix*vec4(position,1.0);vWorldPos=wp.xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader: `uniform vec3 topColor;uniform vec3 bottomColor;varying vec3 vWorldPos;void main(){float h=normalize(vWorldPos).y;gl_FragColor=vec4(mix(bottomColor,topColor,max(h,0.0)),1.0);}`
    });
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    /* Zones */
    const zoneMeshes = [];
    mockData.zones.forEach(zone => {
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(zone.w, zone.d),
        new THREE.MeshBasicMaterial({ color: zone.color, transparent: true, opacity: 0.08, side: THREE.DoubleSide })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(zone.x, 0.04, zone.z);

      const edge = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(zone.w, 0.1, zone.d)),
        new THREE.LineBasicMaterial({ color: zone.color, transparent: true, opacity: 0.6 })
      );
      edge.position.set(zone.x, 0.14, zone.z);

      const label = createLabel(zone.name, { clickData: { type: 'zone', data: zone } });
      label.position.set(zone.x, 1.0, zone.z - zone.d / 2 - 0.5);

      scene.add(floor, edge, label);
      zoneMeshes.push({ floor, edge, zone });

      if (zone.risk === 'high') {
        const dangerRing = new THREE.Mesh(
          new THREE.CylinderGeometry(zone.w * 0.45, zone.w * 0.45, 0.05, 32),
          new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.06 })
        );
        dangerRing.rotation.x = -Math.PI / 2;
        dangerRing.position.set(zone.x, 0.06, zone.z);
        scene.add(dangerRing);
        zoneMeshes.push({ dangerRing });
      }
    });

    /* Equipment */
    const equipRefs = [];
    const equipBuilders = { reactor: buildReactor, pump: buildPump, compressor: buildCompressor, tank: buildTank };
    mockData.equipment.forEach(eq => {
      const builder = equipBuilders[eq.type];
      if (!builder) return;
      const ref = builder(scene, eq.pos[0], eq.pos[1], eq.status);
      const label = createLabel(`${eq.id} ${eq.statusText}`, { status: eq.status, clickData: { type: 'equipment', data: eq } });
      label.position.set(eq.pos[0], eq.type === 'tank' ? 6.5 : 3.8, eq.pos[1]);
      scene.add(label);
      equipRefs.push({ ...ref, data: eq });
    });

    /* Background Structures */
    buildCoolingTower(scene, -20, -15);
    buildCoolingTower(scene, -18, -18);
    const flare = buildFlareStack(scene, 22, -12);

    /* Danger zone cylinder for tank area */
    const dangerCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(3, 3, 0.1, 32),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.05 })
    );
    dangerCyl.position.set(14, 0.08, 9);
    scene.add(dangerCyl);

    /* Smoke particles for P-201 */
    const smoke = createSmokeParticles(scene, 12, 1.5, 4);

    /* Pulse spheres for alerts */
    const pumpPulse = createPulseSphere(scene, 12, 1, 4, 0xef4444);
    const compPulse = createPulseSphere(scene, -6, 1.5, 8, 0xf59e0b);

    /* Personnel */
    const personnelRefs = [];
    mockData.personnel.forEach(person => {
      const marker = createPersonnelMarker(person);
      const start = person.path[0];
      marker.position.set(start[0], 0, start[1]);
      const label = createLabel(`${person.id} ${person.statusText}`, { status: person.status, isPerson: true, clickData: { type: 'personnel', data: person } });
      label.position.set(0, 1.8, 0);
      marker.add(label);
      scene.add(marker);
      personnelRefs.push({ marker, person, pathProgress: Math.random() * person.path.length, ring: marker.children[3] });
    });

    /* Label click handler */
    function onLabelClick(e) {
      const el = e.target.closest('[data-label-type]');
      if (!el) return;
      const type = el.getAttribute('data-label-type');
      const raw = el.getAttribute('data-label-data');
      if (!raw) return;
      try {
        const data = JSON.parse(raw);
        setDetailCard({ type, data });
      } catch {}
    }
    labelRenderer.domElement.addEventListener('click', onLabelClick);

    /* Debris on ground */
    const debrisGeo = new THREE.BufferGeometry();
    const debrisCount = 120;
    const debrisPos = new Float32Array(debrisCount * 3);
    for (let i = 0; i < debrisCount; i++) {
      debrisPos[i * 3] = (Math.random() - 0.5) * 40;
      debrisPos[i * 3 + 1] = 0.02;
      debrisPos[i * 3 + 2] = (Math.random() - 0.5) * 30;
    }
    debrisGeo.setAttribute('position', new THREE.BufferAttribute(debrisPos, 3));
    const debrisMat = new THREE.PointsMaterial({ color: 0x3a4250, size: 0.08, transparent: true, opacity: 0.5 });
    scene.add(new THREE.Points(debrisGeo, debrisMat));

    /* Animation */
    const startTime = performance.now();
    let frameId = 0;

    function animate() {
      const time = (performance.now() - startTime) / 1000;

      /* Personnel movement */
      personnelRefs.forEach(ref => {
        ref.pathProgress += ref.person.speed * 0.008;
        if (ref.pathProgress >= ref.person.path.length) ref.pathProgress = 0;
        const idx = Math.floor(ref.pathProgress);
        const next = (idx + 1) % ref.person.path.length;
        const t = ref.pathProgress - idx;
        const cx = ref.person.path[idx][0] + (ref.person.path[next][0] - ref.person.path[idx][0]) * t;
        const cz = ref.person.path[idx][1] + (ref.person.path[next][1] - ref.person.path[idx][1]) * t;
        ref.marker.position.set(cx, 0, cz);
        ref.marker.position.y = 0.02 + Math.sin(time * 3 + ref.pathProgress) * 0.02;
        if (ref.ring) {
          ref.ring.material.opacity = 0.15 + Math.sin(time * 2) * 0.1;
          ref.ring.scale.setScalar(1 + Math.sin(time * 2) * 0.15);
        }
      });

      /* Equipment animations */
      equipRefs.forEach(ref => {
        if (ref.statusLight) {
          ref.statusLight.material.emissiveIntensity = 0.8 + Math.sin(time * 3) * 0.6;
        }
        if (ref.data.id === 'P-201' && ref.motor) {
          ref.motor.rotation.x = Math.sin(time * 12) * 0.003;
        }
        if (ref.data.id === 'C-08' && ref.flywheel) {
          ref.flywheel.rotation.x += 0.03;
          ref.group.position.y = Math.sin(time * 8) * 0.005;
        }
      });

      /* Pulse spheres */
      pumpPulse.scale.setScalar(1 + Math.sin(time * 2) * 0.2);
      pumpPulse.material.opacity = 0.06 + Math.sin(time * 2) * 0.04;
      compPulse.scale.setScalar(1 + Math.sin(time * 1.8 + 1) * 0.15);
      compPulse.material.opacity = 0.04 + Math.sin(time * 1.8 + 1) * 0.03;

      /* Smoke */
      const smokePos = smoke.points.geometry.attributes.position;
      for (let i = 0; i < smoke.velocities.length; i++) {
        smokePos.array[i * 3] += smoke.velocities[i].vx + Math.sin(time + i) * 0.003;
        smokePos.array[i * 3 + 1] += smoke.velocities[i].vy;
        smokePos.array[i * 3 + 2] += smoke.velocities[i].vz;
        if (smokePos.array[i * 3 + 1] > 4) {
          smokePos.array[i * 3] = 12 + (Math.random() - 0.5) * 0.4;
          smokePos.array[i * 3 + 1] = 1.5;
          smokePos.array[i * 3 + 2] = 4 + (Math.random() - 0.5) * 0.4;
        }
      }
      smokePos.needsUpdate = true;

      /* Flare flame */
      flare.scale.y = 1 + Math.sin(time * 6) * 0.3;
      flare.scale.x = 1 + Math.sin(time * 8) * 0.15;

      /* Danger zone rotation */
      dangerCyl.rotation.y += 0.005;

      /* Camera gentle sway */
      camera.position.x += Math.sin(time * 0.08) * 0.003;

      controls.update();
      composer.render();
      labelRenderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    }

    animate();

    /* Resize */
    function handleResize() {
      if (!mount) return;
      const w = mount.clientWidth, h = mount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      labelRenderer.setSize(w, h);
      composer.setSize(w, h);
    }
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      labelRenderer.domElement.removeEventListener('click', onLabelClick);
      controls.dispose();
      renderer.dispose();
      composer.dispose();
      cameraRef.current = null;
      controlsRef.current = null;
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
      if (mount.contains(labelRenderer.domElement)) mount.removeChild(labelRenderer.domElement);
    };
  }, [compact]);

  return (
    <div className={`chemical-scene ${compact ? 'compact' : ''}`}>
      <div ref={mountRef} className="chemical-scene-canvas" />

      {/* View buttons */}
      <div style={{ position: 'absolute', top: 14, left: 14, display: 'flex', gap: 6, pointerEvents: 'auto', zIndex: 10 }}>
        <button className={`scene-btn ${activeView === 'global' ? 'active' : ''}`} onClick={() => switchView('global')}>全局</button>
        <button className={`scene-btn ${activeView === 'unit' ? 'active' : ''}`} onClick={() => switchView('unit')}>装置区</button>
        <button className={`scene-btn ${activeView === 'tank' ? 'active' : ''}`} onClick={() => switchView('tank')}>罐区</button>
      </div>

      {/* Stats panel */}
      <div className="scene-stats">
        <div className="stat-row"><span className="stat-dot ok" />在线人员 <strong>{mockData.personnel.length}</strong></div>
        <div className="stat-row"><span className="stat-dot ok" />设备正常率 <strong>71%</strong></div>
        <div className="stat-row"><span className="stat-dot warn" />当前报警 <strong>{mockData.alerts.length}</strong></div>
      </div>

      {/* Alert list */}
      <div className="scene-alerts">
        <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>实时报警</div>
        {mockData.alerts.map((a, i) => (
          <div key={i} className={`alert-item ${a.level}`}>
            <span className="alert-time">{a.time}</span>
            {a.text}
          </div>
        ))}
      </div>

      {/* Detail card */}
      {detailCard && (
        <div className="scene-detail-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong style={{ color: '#e2e8f0' }}>{detailCard.data.id} {detailCard.data.name || ''}</strong>
            <button
              style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: 16 }}
              onClick={() => setDetailCard(null)}
            >
              &times;
            </button>
          </div>
          <div style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.6 }}>
            {detailCard.data.detail || detailCard.data.statusText || ''}
          </div>
          {detailCard.data.status && (
            <div style={{ marginTop: 8 }}>
              <span className={`alert-item ${detailCard.data.status}`} style={{ fontSize: 11 }}>
                {detailCard.data.statusText}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
