// Собирает assets/models.bin из моделей KayKit (CC0, Kay Lousberg) и процедурных моделей.
// Запуск: npm run assets -- /путь/к/kaykit-game-assets
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import png_ from 'pngjs';
import { MeshoptSimplifier as SIM } from 'meshoptimizer';
import fs from 'fs';
import { F, M, hex } from './geo.mjs';
import { statics, rigs, rigSkins, props } from './procedural.mjs';
import './biomes.mjs';   /* постройки пустыни, болот и тайги, псарня, призрак, облики волка */
const { PNG } = png_;
const K = (process.argv[2] || process.env.KAYKIT || '../../kaykit-game-assets').replace(/\/$/, '') + '/';
const HEX = K + 'kaykit-medieval-hexagon-pack-1.0/addons/kaykit_medieval_hexagon_pack/Assets/gltf/';
const ADV = K + 'kaykit-character-pack-adventures-1.0/addons/kaykit_character_pack_adventures/Characters/gltf/';
const SKL = K + 'kaykit-character-pack-skeletons-1.0/addons/kaykit_character_pack_skeletons/Characters/gltf/';
const SKA = SKL.replace('Characters', 'Assets');
await SIM.ready; SIM.useExperimentalFeatures = true;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const docs = {}, load = async f => docs[f] || (docs[f] = await io.read(f));
const pngs = new Map(), tex = t => { if (!t) return null; if (!pngs.has(t)) pngs.set(t, PNG.sync.read(Buffer.from(t.getImage()))); return pngs.get(t); };
const local = n => M.trs(n.getTranslation(), n.getRotation(), n.getScale());
const up = (n, stop) => { let m = local(n), p = n.getParentNode(); while (p && p !== stop) { m = M.mul(local(p), m); p = p.getParentNode(); } return m; };
const lum = c => .3 * c[0] + .59 * c[1] + .11 * c[2];

// вершины одного узла с цветом из атласа
function nodeVerts(n, m) {
  const out = [];
  for (const p of n.getMesh().listPrimitives()) {
    const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), U = p.getAttribute('TEXCOORD_0'), J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'), I = p.getIndices(), mat = p.getMaterial(), img = tex(mat.getBaseColorTexture()), glow = /glow/i.test(mat.getName());
    const a = [], b = [], u = [], j = [], w = [];
    for (let k = 0; k < I.getCount(); k++) {
      const i = I.getScalar(k); P.getElement(i, a); N.getElement(i, b); let c = [255, 220, 60], col = -1;
      if (U) U.getElement(i, u); if (img) { const x = Math.min(img.width - 1, Math.max(0, Math.floor(u[0] * img.width))), y = Math.min(img.height - 1, Math.max(0, Math.floor(u[1] * img.height))), o = (y * img.width + x) * 4; c = [img.data[o], img.data[o + 1], img.data[o + 2]]; col = Math.floor(x / img.width * 32); }
      let bn = 0; if (J) { J.getElement(i, j); W.getElement(i, w); let g = -1; for (let q = 0; q < 4; q++)if (w[q] > g) { g = w[q]; bn = j[q]; } }
      out.push({ p: M.pt(m, a), n: M.dir(m, b), c, f: glow ? F.GLOW : 0, b: bn, col });
    }
  }
  return out;
}

const meshes = {};   // имя -> {lod:[{v,i}], bb}
// сварка одинаковых вершин и упрощение до нужного числа треугольников
function finish(name, tri, targets, o = {}) {
  const key = new Map(), V = [], I = [];
  tri.forEach(v => { const k = v.p.map(x => Math.round(x * 2048)).join() + '|' + v.n.map(x => Math.round(x * 24)).join() + '|' + v.c.map(x => x >> 2).join() + '|' + v.f + '|' + v.b; let i = key.get(k); if (i === undefined) { i = V.length; V.push(v); key.set(k, i); } I.push(i); });
  const pos = new Float32Array(V.length * 3), at = new Float32Array(V.length * 8);
  V.forEach((v, i) => { pos.set(v.p, i * 3); at.set([...v.n.map(x => x * .5), v.c[0] / 255, v.c[1] / 255, v.c[2] / 255, v.f, v.b * .5], i * 8); });
  const T = I.length / 3, lod = [];
  // запасной путь: сварка только по месту и цвету, потом плоские нормали заново
  const flat = (t, err = .12) => {
    const km = new Map(), PV = [], ix = []; I.forEach(i => { const v = V[i], k = v.p.map(x => Math.round(x * 500)).join() + '|' + v.c.map(x => x >> 4).join() + '|' + v.f + '|' + v.b; let q = km.get(k); if (q === undefined) { q = PV.length; PV.push(v); km.set(k, q); } ix.push(q); });
    const pp = new Float32Array(PV.length * 3), aa = new Float32Array(PV.length * 5); PV.forEach((v, i) => { pp.set(v.p, i * 3); aa.set([v.c[0] / 255, v.c[1] / 255, v.c[2] / 255, v.f, v.b], i * 5); });
    const r = SIM.simplifyWithAttributes(new Uint32Array(ix), pp, 3, aa, 5, [.4, .4, .4, .5, .5], null, t * 3, err, [])[0], v = [], out = [];
    for (let k = 0; k < r.length; k += 3) { const [A, B, C] = [PV[r[k]], PV[r[k + 1]], PV[r[k + 2]]], u = B.p.map((x, i) => x - A.p[i]), w = C.p.map((x, i) => x - A.p[i]); const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); if (l < 1e-9) continue; const nn = n.map(x => x / l); for (const q of [A, B, C]) { out.push(v.length); v.push({ ...q, n: nn }); } }
    return { v, i: out };
  };
  // последний путь: упрощаем одну форму, а цвет каждой грани берём у ближайшей исходной
  const proxy = t => {
    const km = new Map(), PV = [], ix = []; I.forEach(i => { const v = V[i], k = v.p.map(x => Math.round(x * 250)).join() + '|' + v.b; let q = km.get(k); if (q === undefined) { q = PV.length; PV.push(v); km.set(k, q); } ix.push(q); });
    const cl = []; for (let k = 0; k < ix.length; k += 3) if (ix[k] !== ix[k + 1] && ix[k + 1] !== ix[k + 2] && ix[k] !== ix[k + 2]) cl.push(ix[k], ix[k + 1], ix[k + 2]);
    const pp = new Float32Array(PV.length * 3); PV.forEach((v, i) => pp.set(v.p, i * 3)); if (cl.length <= t * 3) return null;
    const r = SIM.simplify(new Uint32Array(cl), pp, 3, t * 3, .04, [])[0], face = q => { const [A, B, C] = q.map(v => v.p), u = B.map((x, i) => x - A[i]), w = C.map((x, i) => x - A[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); return l < 1e-9 ? null : { n: n.map(x => x / l), c: A.map((x, i) => (x + B[i] + C[i]) / 3), a: l }; };
    const src = []; for (let k = 0; k < I.length; k += 3) { const q = [V[I[k]], V[I[k + 1]], V[I[k + 2]]], f = face(q); if (f) src.push({ ...f, v: q[0] }); }
    const v = [], out = []; for (let k = 0; k < r.length; k += 3) { const q = [PV[r[k]], PV[r[k + 1]], PV[r[k + 2]]], f = face(q); if (!f) continue; let b = null, bd = 1e9; for (const s of src) { const d = Math.hypot(s.c[0] - f.c[0], s.c[1] - f.c[1], s.c[2] - f.c[2]) + .25 * (1 - (s.n[0] * f.n[0] + s.n[1] * f.n[1] + s.n[2] * f.n[2])) - .02 * Math.min(1, s.a * 40); if (d < bd) { bd = d; b = s.v; } } for (const p of q) { out.push(v.length); v.push({ ...p, n: f.n, c: b.c, f: b.f }); } }
    return { v, i: out };
  };
  for (const t of targets) {
    let ix = new Uint32Array(I), fl = null;
    if (T > t * 1.05) { ix = SIM.simplifyWithAttributes(ix, pos, 3, at, 8, o.w || [.35, .35, .35, .6, .6, .6, .5, .5], null, t * 3, o.err || .06, [])[0]; if (ix.length / 3 > t * 1.2) { fl = flat(t); if (fl.i.length > ix.length * .85) fl = null; } }
    if (lod.length && (fl ? fl.i.length : ix.length) > lod[0].i.length * .72) { if (T <= t * 1.05) continue; fl = proxy(t); if (!fl || fl.i.length > lod[0].i.length * .72) continue; }   /* сложную модель упрощаем смелее: этот вид нужен только издали */
    if (fl) { lod.push(fl); continue; }
    const inv = new Map(), v = [], out = []; ix.forEach(i => { let q = inv.get(i); if (q === undefined) { q = v.length; v.push(V[i]); inv.set(i, q); } out.push(q); });
    lod.push({ v, i: out });
  }
  /* силуэт для карты теней: только место и кость, ~14% треугольников; ни цвета, ни окон тени не нужны */
  let sh = 0;
  if (T > 180) {
    const km = new Map(), PV = [], ix = []; I.forEach(i => { const v = V[i], k = v.p.map(x => Math.round(x * 250)).join() + '|' + v.b; let q = km.get(k); if (q === undefined) { q = PV.length; PV.push(v); km.set(k, q); } ix.push(q); });
    const pp = new Float32Array(PV.length * 3); PV.forEach((v, i) => pp.set(v.p, i * 3));
    const t = Math.max(o.rig ? 170 : 70, Math.round(T * .14)), r = SIM.simplify(new Uint32Array(ix.filter((_, i) => { const a = i - i % 3; return ix[a] !== ix[a + 1] && ix[a + 1] !== ix[a + 2] && ix[a] !== ix[a + 2]; })), pp, 3, t * 3, o.rig ? .06 : .09, [])[0];
    if (r.length < lod[lod.length - 1].i.length * .8) { const inv = new Map(), v = [], out = []; r.forEach(i => { let q = inv.get(i); if (q === undefined) { q = v.length; v.push({ ...PV[i], n: [0, 1, 0], c: [0, 0, 0], f: 0 }); inv.set(i, q); } out.push(q); }); lod.push({ v, i: out }); sh = 1; }
  }
  let bb = [9, 9, 9, -9, -9, -9]; V.forEach(v => { for (let k = 0; k < 3; k++) { bb[k] = Math.min(bb[k], v.p[k]); bb[k + 3] = Math.max(bb[k + 3], v.p[k]); } });
  meshes[name] = { lod, bb, rig: o.rig, sh };
  return T;
}
const triOf = g => g.i.map(k => g.v[k]);
// перекраска в серый для TINT: яркость сохраняется, цвет даёт рендер
function gray(vs, test, top = 235) { const t = vs.filter(test); if (!t.length) return; let mx = t.map(v => lum(v.c)).sort((a, b) => a - b); mx = mx[Math.floor(mx.length * .92)] || 1; t.forEach(v => { const q = Math.min(255, Math.round(lum(v.c) / mx * top)); v.c = [q, q, q]; v.f = F.TINT; }); }
const place = (vs, o = {}) => { const s = o.s || 1, c = Math.cos(o.ry || 0), n = Math.sin(o.ry || 0), R = p => [p[0] * c + p[2] * n, p[1], -p[0] * n + p[2] * c]; return vs.map(v => { const p = R(v.p); return { ...v, p: [p[0] * s + (o.x || 0), p[1] * s * (o.sy || 1) + (o.y || 0), p[2] * s + (o.z || 0)], n: R(v.n) }; }); };

// ---------- здания ----------
async function building(file, o = {}) {
  const get = async f => { const d = await load(f), out = {}; for (const n of d.getRoot().listNodes()) if (n.getMesh()) { const part = o.split && o.split.test(n.getName()) ? 'part' : 'main'; (out[part] = out[part] || []).push(...nodeVerts(n, part === 'part' ? M.trs([0, 0, 0], n.getRotation(), n.getScale()) : up(n, null))); if (part === 'part') out.at = [3, 7, 11].map(k => up(n, null)[k]); } return out; };
  const A = await get(HEX + file);
  if (/_red\./.test(file) && !o.keep) { const B = await get(HEX + file.replaceAll('red', 'blue')); for (const p of ['main', 'part']) if (A[p] && B[p] && A[p].length === B[p].length) { const df = A[p].map((v, i) => Math.abs(v.c[0] - B[p][i].c[0]) + Math.abs(v.c[2] - B[p][i].c[2]) > 40); gray(A[p].map((v, i) => Object.assign(v, { _d: df[i] })), v => v._d); } }
  for (const p of ['main', 'part']) if (A[p]) A[p].forEach(v => { if (v.col === 7 && !v._d && /^buildings/.test(file)) { v.c = [255, 214, 140]; v.f = F.WINDOW; } });
  if (o.tint) for (const p of ['main', 'part']) if (A[p]) gray(A[p], o.tint, 225);
  return A;
}
const parts = {};
const B = async (name, file, o = {}) => { const g = await building(file, o); const vs = place(g.main, o); const t = finish(name, vs, o.lod || [1300, 420]); if (g.part) { finish(name + '_part', place(g.part, { s: o.s || 1 }), [500, 160]); parts[name] = g.at.map((x, i) => x * (o.s || 1) + (i === 1 ? (o.y || 0) : 0)); } return t; };
const red = n => `buildings/red/building_${n}_red.gltf`;
await B('house1', red('home_A')); await B('house2', red('home_B'), { s: .92 });
await B('wood', red('lumbermill'), { s: .72 }); await B('stone', red('mine'), { s: .6 }); await B('market', red('market'), { s: .62 });
await B('tower1', red('tower_base'), { s: .95 }); await B('tower2', red('tower_A'), { s: .86 }); await B('barracks', red('barracks'), { s: .68 });
await B('church', red('church'), { s: 1.62, lod: [1800, 600] }); await B('fisher', red('watermill'), { s: .68, split: /wheel/ }); await B('mill', red('windmill'), { s: .5, split: /fan/, lod: [700, 260] });
await B('camptent', 'decoration/props/tent.gltf', { s: 1.2 }); await B('smith', red('blacksmith'), { s: .7 });
const nat = n => `decoration/nature/${n}.gltf`, prp = n => `decoration/props/${n}.gltf`;
const leafy = v => v.c[1] > v.c[0] * 1.15 && v.c[1] >= v.c[2];
await B('pine', nat('tree_single_A'), { s: 1.08, tint: leafy }); await B('oakk', nat('tree_single_B'), { s: .95, tint: leafy });
for (const l of ['A', 'B', 'C', 'D', 'E']) await B('rock' + l, nat('rock_single_' + l), { s: 1.6 });
for (const l of ['A', 'B', 'C']) await B('mount' + l, nat('mountain_' + l), { s: 1, tint: leafy });
for (const [n, f] of [['barrel', 'barrel'], ['crate', 'crate_A_big'], ['crates', 'crate_long_A'], ['lumber', 'resource_lumber'], ['stones', 'resource_stone'], ['sack', 'sack'], ['wheelbarrow', 'wheelbarrow'], ['target', 'target'], ['rack', 'weaponrack'], ['bucket', 'bucket_water'], ['pallet', 'pallet']]) { if (fs.existsSync(HEX + prp(f))) await B('p_' + n, prp(f), { lod: [260, 110] }); else console.log('нет', f); }
const NOLOD = new Set(['trap', 'ice', 'meat', 'leafy', 'saucer', 'aerostat', 'skylamp', 'skyfish', 'bellsun', 'flagpole', 'ruin']);   /* мелочь, которую упрощение портит до неузнаваемости */
for (const n in statics) finish(n, triOf(statics[n]), n === 'crop' ? [720, 240] : NOLOD.has(n) ? [1e9] : [1e9, Math.max(24, Math.round(statics[n].i.length / 3 * .4))]);

// ---------- персонажи: один скелет на всех ----------
const kn = await load(ADV + 'Knight.glb'), skd = await load(SKL + 'Skeleton_Minion.glb');
const skin = d => d.getRoot().listSkins()[0], jname = d => skin(d).listJoints().map(j => j.getName());
const JN = jname(kn), ibmOf = d => { const a = skin(d).getInverseBindMatrices(), e = []; return JN.map((_, i) => { a.getElement(i, e); return [e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]]; }); };
const IBM = ibmOf(kn);
const cloth = { green: v => v.c[1] > v.c[0] * 1.35 && v.c[1] > v.c[2] * 1.1, blue: v => v.c[2] > v.c[0] + 18 && v.c[2] >= v.c[1] - 4, purple: v => v.c[2] > v.c[0] + 12 && v.c[2] > v.c[1] + 8, crimson: v => v.c[0] > v.c[1] * 1.8 && v.c[2] > v.c[1] * 1.1 };
async function character(name, file, keep, o = {}) {
  const d = await load(file), jn = jname(d), vs = [];
  for (const n of d.getRoot().listNodes()) {
    if (!n.getMesh()) continue; const nm = n.getName(); if (!keep(nm)) continue;
    if (n.getSkin()) vs.push(...nodeVerts(n, M.id()).map(v => ({ ...v, b: JN.indexOf(jn[v.b]), nm })));
    else { const j = JN.indexOf(n.getParentNode().getName()); vs.push(...nodeVerts(n, M.mul(M.inv(IBM[j]), local(n))).map(v => ({ ...v, b: j, nm, prop: 1 }))); }
  }
  for (const e of o.extra || []) { const g = props[e.p] || null, j = JN.indexOf(e.b); if (g) { const m = e.b === 'head' ? M.id() : M.inv(IBM[j]); vs.push(...triOf(g).map(v => ({ ...v, p: M.pt(m, v.p), n: M.dir(m, v.n), b: j, prop: 1 }))); } }
  if (o.donor) for (const e of o.donor) { const dd = await load(e.file); for (const n of dd.getRoot().listNodes()) if (n.getMesh() && !n.getSkin() && n.getName() === e.node) { const j = JN.indexOf(e.b || n.getParentNode().getName()); vs.push(...nodeVerts(n, M.mul(M.inv(IBM[j]), M.mul(local(n), M.trs([0, 0, 0], [0, 0, 0, 1], [e.s || 1, e.s || 1, e.s || 1])))).map(v => ({ ...v, b: j, nm: e.node, prop: 1 }))); } }
  if (o.tint) gray(vs, v => (!v.prop || o.tintProps) && !/Head|Eyes/.test(o.tintHead ? '' : (v.nm || '')) && o.tint(v));
  if (o.re) vs.forEach(v => { const c = o.re(v); if (c) v.c = c; });
  finish(name, vs, o.lod || [1700, 620], { rig: 'hum', w: [.22, .22, .22, .5, .5, .5, .6, .5], err: .08 });
}
const body = p => n => n.startsWith(p) && !/Cape|Hat|Helmet/.test(n);
const and = (f, ...l) => n => f(n) || l.includes(n);
const tools = [['', []], ['_axe', [{ p: 't_axe', b: 'handslot.r' }]], ['_pick', [{ p: 't_pick', b: 'handslot.r' }]], ['_hoe', [{ p: 't_hoe', b: 'handslot.r' }]]];
const rogue = body('Rogue_'), barb = body('Barbarian_'), mage = body('Mage_');
const noShield = f => n => f(n) && !/Shield/.test(n);
for (const [sfx, extra] of tools) {
  await character('villA' + sfx, ADV + 'Rogue.glb', rogue, { tint: cloth.green, extra, lod: [1200, 420] });
  await character('villB' + sfx, ADV + 'Barbarian.glb', noShield(barb), { tint: cloth.blue, extra, lod: [1200, 420] });
  await character('demonv' + sfx, ADV + 'Rogue_Hooded.glb', rogue, { tint: cloth.green, tintHead: 1, extra: [...extra, { p: 'horns', b: 'head' }], re: v => v.f === 0 && v.c[0] > 170 && v.c[1] > 110 && v.c[0] > v.c[2] * 1.3 && /Head/.test(v.nm || '') ? [150, 92, 160] : null, lod: [1200, 420] });
}
await character('villC', ADV + 'Mage.glb', mage, { tint: cloth.purple, lod: [1200, 420] });
await character('paladin', ADV + 'Knight.glb', and(n => n.startsWith('Knight_'), '1H_Sword', 'Badge_Shield'), { tint: v => v.c[0] > v.c[1] * 1.9 && /Cape/.test(v.nm), tintProps: 1 });
await character('mage', ADV + 'Mage.glb', and(n => n.startsWith('Mage_'), '2H_Staff'), {});
await character('healer', ADV + 'Mage.glb', and(mage, 'Spellbook_open', '1H_Wand'), { tint: v => !/Head/.test(v.nm) && !v.prop && cloth.purple(v) });
// герои после обряда: рога, лиловая кожа, чёрные доспехи, оружие светится
const skinc = v => v.nm && !v.prop && v.c[0] > 170 && v.c[1] > 110 && v.c[0] > v.c[2] * 1.3 && v.c[0] - v.c[1] < 90, dusk = (v, a, b) => { const k = lum(v.c) / 255; return a.map((x, i) => Math.round(x + (b[i] - x) * k)); };
const HORN = { p: 'hornsM', b: 'head' }, hot = (v, c) => { v.f = F.GLOW; return c; };
await character('dpaladin', ADV + 'Knight.glb', and(n => n.startsWith('Knight_'), '1H_Sword', 'Badge_Shield'), { extra: [{ p: 'hornsK', b: 'head' }], tint: v => v.c[0] > v.c[1] * 1.9 && /Cape/.test(v.nm), tintProps: 1, re: v => { if (!v.nm || v.f) return null; if (/Sword/.test(v.nm) && lum(v.c) > 120) return hot(v, [255, 70, 96]); if (skinc(v)) return [150, 92, 160]; if (v.c[0] > v.c[2] * 1.7 && v.c[0] > 150) return [196, 40, 66]; return dusk(v, [22, 14, 32], [122, 92, 158]); } });
await character('dmage', ADV + 'Mage.glb', and(mage, '2H_Staff'), { extra: [HORN], re: v => { if (!v.nm || v.f) return null; if (skinc(v)) return [150, 92, 160]; if (v.prop) return v.p[1] > .8 && lum(v.c) > 90 ? hot(v, [200, 90, 255]) : dusk(v, [30, 16, 34], [150, 110, 130]); return v.c[0] > v.c[2] * 1.6 && v.c[0] > 150 ? [178, 74, 44] : dusk(v, [40, 8, 22], [190, 52, 78]); } });
await character('dhealer', ADV + 'Mage.glb', and(mage, 'Spellbook_open', '1H_Wand'), { extra: [HORN], re: v => { if (!v.nm || v.f) return null; if (skinc(v)) return [150, 92, 160]; if (/Wand/.test(v.nm) && lum(v.c) > 110) return hot(v, [110, 255, 150]); return v.c[0] > v.c[2] * 1.6 && v.c[0] > 150 ? [84, 140, 92] : dusk(v, [14, 26, 26], [92, 176, 128]); } });
await character('archer', ADV + 'Rogue_Hooded.glb', and(n => n.startsWith('Rogue_'), '2H_Crossbow'), { tint: cloth.green, tintHead: 1, tintProps: 1 });
await character('darcher', ADV + 'Rogue_Hooded.glb', and(n => n.startsWith('Rogue_'), '2H_Crossbow'), { tint: cloth.green, tintHead: 1, tintProps: 1, extra: [{ p: 'hornsK', b: 'head' }], re: v => v.f === 0 && skinc(v) && /Head/.test(v.nm) ? [150, 92, 160] : null });
await character('soldier', ADV + 'Knight.glb', and(n => n.startsWith('Knight_') && !/Cape/.test(n), '1H_Sword', 'Round_Shield'), {});
await character('raider', ADV + 'Barbarian.glb', and(n => n.startsWith('Barbarian_') && !/Shield/.test(n), '1H_Axe', 'Barbarian_Round_Shield'), {});
await character('ogre', ADV + 'Barbarian.glb', and(n => n.startsWith('Barbarian_') && !/Shield/.test(n), '2H_Axe'), {});
await character('thief', ADV + 'Rogue_Hooded.glb', and(n => n.startsWith('Rogue_'), 'Knife', 'Knife_Offhand'), { tint: cloth.green, tintHead: 1, tintProps: 1 });
await character('zombie', ADV + 'Barbarian.glb', noShield(barb), { re: v => { const [r, g, b] = v.c, l = lum(v.c); if (/Head|Arm|Leg/.test(v.nm) && r > 180 && r > b * 1.25) return [l * .62, l * .88, l * .5].map(Math.round); if (cloth.blue(v)) return [l * .75, l * .72, l * .62].map(Math.round); return [l * .35 + r * .4, l * .4 + g * .4, l * .33 + b * .4].map(Math.round); } });
await character('skel', SKL + 'Skeleton_Minion.glb', () => true, { donor: [{ file: ADV + 'Rogue.glb', node: 'Knife' }] });
// вражеский стрелок 'shade' — призрак в капюшоне (rig 'wraith' в biomes.mjs), чтобы не путать с колдунами людей; некромант без шляпы, с рогами
await character('brute', SKL + 'Skeleton_Warrior.glb', () => true, { donor: [{ file: ADV + 'Barbarian.glb', node: '2H_Axe' }] });
await character('shieldm', SKL + 'Skeleton_Warrior.glb', () => true, { donor: [{ file: SKA + 'Skeleton_Blade.gltf', node: 'Skeleton_Blade', b: 'handslot.r' }, { file: SKA + 'Skeleton_Shield_Large_A.gltf', node: 'Skeleton_Shield_Large_A', b: 'handslot.l', s: 1.45 }] });
await character('necro', SKL + 'Skeleton_Mage.glb', n => !/Hat/.test(n), { extra: [{ p: 'hornsK', b: 'head' }], tint: cloth.crimson, tintProps: 1, tintHead: 1, donor: [{ file: SKA + 'Skeleton_Staff.gltf', node: 'Skeleton_Staff', b: 'handslot.r' }] });
await character('statue', ADV + 'Knight.glb', and(n => n.startsWith('Knight_'), '2H_Sword'), { re: v => { const l = 95 + lum(v.c) * .45; return [l * .95, l, l * 1.02].map(Math.round); } });

// ---------- анимации ----------
const clips = {}, rows = [], NB = JN.length;
function sampler(ch) { const s = ch.getSampler(), I = s.getInput(), O = s.getOutput(), n = I.getCount(), st = s.getInterpolation() === 'STEP', w = O.getElementSize(); return t => { let k = 0; while (k < n - 2 && I.getScalar(k + 1) <= t) k++; const a = O.getElement(k, []); if (n < 2) return a; const b = O.getElement(k + 1, []), t0 = I.getScalar(k), t1 = I.getScalar(k + 1), u = st ? 0 : Math.max(0, Math.min(1, (t - t0) / (t1 - t0 || 1))); if (w === 4) { let d = 0; for (let i = 0; i < 4; i++)d += a[i] * b[i]; const q = a.map((x, i) => x * (1 - u) + b[i] * u * (d < 0 ? -1 : 1)), l = Math.hypot(...q); return q.map(x => x / l); } return a.map((x, i) => x * (1 - u) + b[i] * u); }; }
function humClip(name, doc, src, fps, loop, o = {}) {
  const an = doc.getRoot().listAnimations().find(a => a.getName() === src); if (!an) throw Error('нет анимации ' + src);
  const ch = {}; let dur = 0; for (const c of an.listChannels()) { const s = sampler(c), n = c.getTargetNode().getName(); (ch[n] = ch[n] || {})[c.getTargetPath()] = s; dur = Math.max(dur, c.getSampler().getInput().getScalar(c.getSampler().getInput().getCount() - 1)); }
  const t0 = (o.from || 0) * dur, t1 = (o.to || 1) * dur, n = Math.max(2, Math.round((t1 - t0) * fps)), at = rows.length, J = skin(doc).listJoints(), byN = {}; J.forEach(j => byN[j.getName()] = j);
  for (let f = 0; f < n; f++) {
    const t = t0 + (t1 - t0) * (loop ? f / n : f / (n - 1)), W = new Map();
    const world = nd => { if (W.has(nd)) return W.get(nd); const q = ch[nd.getName()] || {}, L = M.trs(q.translation ? q.translation(t) : nd.getTranslation(), q.rotation ? q.rotation(t) : nd.getRotation(), q.scale ? q.scale(t) : nd.getScale()), p = nd.getParentNode(), m = p ? M.mul(world(p), L) : L; W.set(nd, m); return m; };
    rows.push(JN.map((j, i) => M.mul(world(byN[j]), IBM[i])));
  }
  clips['hum.' + name] = [at, n, +(o.dur || (t1 - t0)).toFixed(3), loop ? 1 : 0];
}
humClip('idle', kn, 'Idle', 10, true); humClip('walk', kn, 'Walking_A', 14, true); humClip('run', kn, 'Running_A', 18, true); humClip('zwalk', skd, 'Walking_D_Skeletons', 10, true);
humClip('chop', kn, '1H_Melee_Attack_Chop', 16, false); humClip('slice', kn, '1H_Melee_Attack_Slice_Diagonal', 16, false); humClip('heavy', kn, '2H_Melee_Attack_Chop', 14, false); humClip('punch', kn, 'Unarmed_Melee_Attack_Punch_A', 14, false);
humClip('cast', kn, 'Spellcast_Shoot', 14, false); humClip('raise', kn, 'Spellcast_Raise', 12, false); humClip('aim', kn, '2H_Ranged_Aiming', 6, true); humClip('shoot', kn, '2H_Ranged_Shoot', 14, false);
humClip('death', kn, 'Death_A', 14, false); humClip('cheer', kn, 'Cheer', 14, true); humClip('sit', kn, 'Sit_Floor_Idle', 6, true); humClip('work', kn, 'Interact', 14, true); humClip('spawn', skd, 'Spawn_Ground_Skeletons', 12, false); humClip('lie', kn, 'Lie_Idle', 3, true); humClip('pose', kn, '2H_Melee_Idle', 4, true);
for (const r in rigs) { const R = rigs[r]; for (const c in R.clips) { const q = R.clips[c]; clips[r + '.' + c] = [rows.length, q.frames.length, q.dur, q.loop ? 1 : 0]; q.frames.forEach(f => rows.push(f)); } finish('rig_' + r, triOf(R.geo), [1e9, Math.max(60, Math.round(R.geo.i.length / 3 * .4))], { rig: r }); }
for (const n in rigSkins) { const g = rigSkins[n].geo; finish('rig_' + n, triOf(g), [1e9, Math.max(60, Math.round(g.i.length / 3 * .4))], { rig: rigSkins[n].rig }); }

// ---------- запись ----------
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
const half = x => { f32[0] = x; const b = u32[0], s = b >>> 16 & 0x8000, e = (b >>> 23 & 255) - 112, m = b >>> 13 & 1023; return e <= 0 ? s : e > 30 ? s | 0x7bff : s | e << 10 | m; };
let nv = 0, ni = 0; const info = {}; for (const n in meshes) { const m = meshes[n]; info[n] = { bb: m.bb.map(x => +x.toFixed(3)), l: m.lod.map(l => { const r = [nv, l.v.length, ni, l.i.length]; if (l.v.length > 65535) throw Error(n); nv += l.v.length; ni += l.i.length; return r; }) }; if (m.rig) info[n].r = m.rig; if (m.sh) info[n].s = 1; if (parts[n]) info[n].at = parts[n].map(x => +x.toFixed(3)); }
// побайтовые плоскости + дельта: так deflate жмёт в разы лучше
const vb = new Uint8Array(nv * 16), dv = new DataView(vb.buffer); let o = 0;
const ib = new Uint16Array(ni); let io2 = 0; const cl = x => Math.max(-32767, Math.min(32767, Math.round(x)));
for (const n in meshes) for (const l of meshes[n].lod) { l.v.forEach(v => { for (let k = 0; k < 3; k++) { if (Math.abs(v.p[k]) > 7.9) throw Error('велика ' + n); dv.setInt16(o + k * 2, cl(v.p[k] * 4096), true); } vb[o + 6] = v.b; vb[o + 7] = v.f; for (let k = 0; k < 3; k++) dv.setInt8(o + 8 + k, Math.round(Math.max(-1, Math.min(1, v.n[k])) * 127)); for (let k = 0; k < 3; k++) vb[o + 12 + k] = Math.max(0, Math.min(255, v.c[k])); vb[o + 15] = 255; o += 16; }); l.i.forEach(i => ib[io2++] = i); }
const planes = (src, st, n) => { const out = new Uint8Array(src.length); for (let k = 0; k < st; k++) { let p = 0; for (let i = 0; i < n; i++) { const v = src[i * st + k]; out[k * n + i] = v - p & 255; p = v; } } return out; };
const TW = NB * 3, bt = new Uint16Array(TW * rows.length * 4); rows.forEach((r, y) => r.forEach((m, b) => m.forEach((x, k) => { bt[(y * TW + b * 3) * 4 + k] = half(x); })));
const head = Buffer.from(JSON.stringify({ meshes: info, clips, nv, ni, tw: TW, th: rows.length, joints: Object.fromEntries(['handslot.r', 'handslot.l', 'head', 'chest'].map(j => [j, JN.indexOf(j)])) }));
const len = Buffer.alloc(4); len.writeUInt32LE(head.length);
fs.mkdirSync('assets', { recursive: true });
// покадровая дельта для костей
const bd = new Uint16Array(bt.length); for (let i = 0; i < bt.length; i++) bd[i] = bt[i] - (i >= TW * 4 ? bt[i - TW * 4] : 0);
const out = Buffer.concat([len, head, planes(vb, 16, nv), planes(new Uint8Array(ib.buffer), 2, ni), planes(new Uint8Array(bd.buffer), 2, bd.length)]);
fs.writeFileSync('assets/models.bin', out);
const { deflateRawSync } = await import('zlib');
console.log(Object.keys(meshes).length, 'моделей,', nv, 'вершин,', ni / 3, 'треугольников,', rows.length, 'кадров;', (out.length / 1024 | 0) + ' КБ, сжато', (deflateRawSync(out, { level: 9 }).length / 1024 | 0) + ' КБ');
console.log(Object.entries(info).map(([n, m]) => n + ':' + m.l.map(l => l[3] / 3).join('/')).join(' '));
