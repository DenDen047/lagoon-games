// 軽くするための しくみ: 動かない 小物を 区画ごとに まとめる・軽い 材質への 切りかえ・パソコンの 速さの けんとう。
import * as THREE from 'three';
import { mergeGeometries } from '../lib/three/addons/utils/BufferGeometryUtils.js';

// ---------- 動かない 小物を まとめる ----------
const CELL = 20;   // 区画の 大きさ。画面の 外の 区画は まるごと 描かずに すむ
/**
 * root の 中の 動かない メッシュを、同じ 材質・同じ 区画ごとに 1 つの メッシュに まとめる。
 * skip(o) が true の ものと その子は そのまま のこす。まとめた メッシュの 配列を 返す。
 */
export function bakeStatic(root, skip) {
  root.updateMatrixWorld(true);
  const buckets = new Map(), old = [];
  const m4 = new THREE.Matrix4(), pos = new THREE.Vector3();
  const add = (o, matrix) => {
    pos.setFromMatrixPosition(matrix);
    const cx = Math.floor(pos.x / CELL), cz = Math.floor(pos.z / CELL), key = `${o.material.uuid}/${cx}/${cz}`;
    if (!buckets.has(key)) buckets.set(key, { material: o.material, x: (cx + 0.5) * CELL, z: (cz + 0.5) * CELL, geos: [] });
    const b = buckets.get(key);
    // 区画の まんなかを 原点に する (手前から 順に 描く 並べかえが きくように)
    b.geos.push(o.geometry.clone().applyMatrix4(m4.makeTranslation(-b.x, 0, -b.z).multiply(matrix)));
  };
  const walk = (o) => {
    if (skip(o)) return;
    if (o.isInstancedMesh) {
      const m = new THREE.Matrix4();
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); add(o, m.premultiply(o.matrixWorld)); }
      old.push(o);
    } else if (o.isMesh) { add(o, o.matrixWorld); old.push(o); }
    for (const c of o.children) walk(c);
  };
  walk(root);
  for (const o of old) { o.removeFromParent(); if (o.isInstancedMesh) o.dispose(); }
  const chunks = [];
  for (const b of buckets.values()) {
    const geo = mergeGeometries(b.geos);
    for (const g of b.geos) g.dispose();
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, b.material);
    mesh.position.set(b.x, 0, b.z);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    root.add(mesh);
    chunks.push(mesh);
  }
  return chunks;
}

// ---------- 材質の 切りかえ (きれい: Standard / 軽い: Lambert) ----------
const partner = new WeakMap();
function convert(m, lite) {
  if (lite ? !m.isMeshStandardMaterial : !m.isMeshLambertMaterial) return m;
  let p = partner.get(m);
  if (!p) {
    p = lite ? new THREE.MeshLambertMaterial() : new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0 });
    p.name = m.name; p.map = m.map; p.side = m.side;
    p.transparent = m.transparent; p.opacity = m.opacity; p.depthWrite = m.depthWrite; p.alphaTest = m.alphaTest;
    // 窓の 明かりの ような 書きたした シェーダーも 引きつぐ
    if (Object.hasOwn(m, 'onBeforeCompile')) { p.onBeforeCompile = m.onBeforeCompile; p.customProgramCacheKey = m.customProgramCacheKey; }
    partner.set(m, p); partner.set(p, m);
  }
  p.color.copy(m.color);
  p.emissive.copy(m.emissive);
  return p;
}
export function setLite(roots, lite, aniso) {
  for (const r of roots) r.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    o.material = convert(o.material, lite);
    const t = o.material.map;
    if (t && t.anisotropy !== aniso) { t.anisotropy = aniso; t.needsUpdate = true; }
  });
}

// ---------- パソコンの 速さの けんとう ----------
/** 画像を 描く 部品 (GPU) の 名前から、はじめの 画質を きめる。まちがっていても あとで 自動で 下がる */
export function guessLevel(gl) {
  const touch = matchMedia('(pointer: coarse)').matches;
  let name = '';
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  } catch { /* 名前が わからなければ ほかの 手がかりだけで きめる */ }
  if (/swiftshader|llvmpipe|softpipe|basic render|software/i.test(name)) return 'min';
  const weakPc = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  if (/intel/i.test(name) && !/\barc\b/i.test(name)) return /iris.*xe/i.test(name) && !weakPc ? 'mid' : 'low';
  if (/mali-(4|t|g[357][12]\b)|adreno.*\b[345]\d\d\b|powervr/i.test(name)) return 'low';
  if (/radeon(\(tm\))? (vega|r[2-7]\b|graphics)|geforce (gt\b|mx|[4-9]\d\d(m|\b))/i.test(name)) return weakPc ? 'low' : 'mid';
  if (weakPc) return touch ? 'mid' : 'low';
  return touch ? 'mid' : 'high';
}
