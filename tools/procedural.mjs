// Модели, которых нет в KayKit: нарисованы кодом в той же гамме. Единица длины — одна клетка карты.
import { Geo, F, M, mulberry } from './geo.mjs';
const { TINT, WINDOW, GLOW } = F;
const WOOD = '#8f5a3c', WOOD2 = '#a96c49', WOODD = '#6b4330', STONE = '#8a9499', STONE2 = '#a5afb3', STONED = '#69737a', GOLD = '#f2bd3f', LEAF = '#c8c8c8', LEAF2 = '#e6e6e6', LEAFD = '#a4a4a4';
const S = {}, two_ = (g, q, c, c2, f) => { g.poly(q, c, f); g.poly(q.slice().reverse(), c2, f); };
const def = (n, fn) => { const g = new Geo(); fn(g); S[n] = g; };

/* природа: листва серая и помечена TINT, цвет приходит из рендера (сезоны) */
const blob = (g, x, y, z, r, seed, hy = .86) => g.ball(x, y, z, r, r * hy, r, p => p[1] > .45 ? [232, 232, 232] : p[1] < -.35 ? [150, 150, 150] : [200, 200, 200], { sub: 1, jit: .07, seed, f: TINT });
def('oak', g => { g.cyl(0, 0, 0, .085, .055, .42, 6, WOODD); blob(g, 0, .74, 0, .36, 3); blob(g, .2, .58, .1, .22, 5); blob(g, -.2, .62, -.06, .23, 9); });
def('oak2', g => { g.cyl(0, 0, 0, .075, .05, .46, 6, WOODD); g.cyl(.02, .3, 0, .03, .02, .26, 5, WOODD, { rz: -.7 }); blob(g, 0, .68, 0, .28, 11, 1); blob(g, .04, 1.0, .02, .22, 13, 1); blob(g, .2, .66, .1, .17, 17); });
def('birch', g => { g.cyl(0, 0, 0, .05, .035, .6, 6, '#e6e0d2'); [.12, .27, .4].forEach((y, i) => g.box(.035 - i * .03, y, .035, .04, .025, .03, '#3e3a36')); blob(g, 0, .82, 0, .22, 21, 1.25); blob(g, .05, 1.12, 0, .14, 23, 1.2); });
def('bush', g => { blob(g, 0, .12, 0, .19, 31, .8); blob(g, .16, .09, .06, .13, 33, .8); });
def('grass', g => { const r = mulberry(4); for (let i = 0; i < 6; i++) { const a = r() * 6.28, d = r() * .1, x = Math.cos(a) * d, z = Math.sin(a) * d, h = .09 + r() * .08, w = .016, lx = (r() - .5) * .09, lz = (r() - .5) * .06, c = Math.cos(a * 3) * w, s = Math.sin(a * 3) * w; for (const k of [1, -1]) { const t = [x + lx, h, z + lz], A = [x - c, 0, z - s], B = [x + c, 0, z + s]; const n = [0, 1, 0], q = [g.vert(A, n, [175, 175, 175], TINT), g.vert(B, n, [175, 175, 175], TINT), g.vert(t, n, [255, 255, 255], TINT)]; g.i.push(...(k > 0 ? q : [q[1], q[0], q[2]])); } } });
const stem = (g, h) => { g.box(0, 0, 0, .014, h, .014, '#4f8a3a', { nobottom: 1 }); g.box(.022, h * .3, 0, .04, .012, .02, '#5c9a42', { nobottom: 1, rz: .4 }); };
def('fl_star', g => { stem(g, .12); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; g.poly([[0, .125, 0], [Math.cos(a - .42) * .05, .135, Math.sin(a - .42) * .05], [Math.cos(a) * .062, .13, Math.sin(a) * .062], [Math.cos(a + .42) * .05, .135, Math.sin(a + .42) * .05]].reverse(), [255, 255, 255], TINT); } g.box(0, .125, 0, .028, .018, .028, '#f2c230'); });
def('fl_cup', g => { stem(g, .1); g.cyl(0, .1, 0, .018, .045, .045, 6, [255, 255, 255], { f: TINT, top: [110, 90, 90] }); });
def('fl_spike', g => { stem(g, .1); for (let i = 0; i < 4; i++)g.box(0, .08 + i * .032, 0, .046 - i * .009, .024, .046 - i * .009, i % 2 ? [205, 205, 205] : [255, 255, 255], { f: TINT, ry: i * .7 }); });
def('fl_sun', g => { g.box(0, 0, 0, .02, .27, .02, '#4f8a3a'); g.box(.04, .12, 0, .07, .015, .04, '#5c9a42', { rz: .4 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; g.poly([[0, .27, .02], [Math.cos(a - .3) * .085, .27 + Math.sin(a - .3) * .085, .03], [Math.cos(a) * .105, .27 + Math.sin(a) * .105, .025], [Math.cos(a + .3) * .085, .27 + Math.sin(a + .3) * .085, .03]], [255, 255, 255], TINT); } g.ball(0, .27, .03, .05, .05, .018, '#6a3f12', { sub: 0 }); });
def('stump', g => { g.cyl(0, 0, 0, .1, .085, .1, 7, WOODD, { top: '#c99a68' }); });

/* пустыня и болото; TINT берёт цвет из рендера */
const CAC = '#4f9a58', CACL = '#6fb768';
const rib = (g, x, y, z, r, h) => { g.cyl(x, y, z, r, r * .95, h, 8, CAC, { ph: x * 5 }); g.ball(x, y + h, z, r * .95, r * .8, r * .95, CACL, { sub: 1 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; g.box(x + Math.cos(a) * r, y + .03, z + Math.sin(a) * r, .014, h * .92, .014, CACL, { ry: -a, nobottom: 1 }); } };
def('cactus', g => { rib(g, 0, 0, 0, .095, .72); g.ball(.17, .34, 0, .1, .06, .06, CAC, { sub: 1 }); rib(g, .24, .34, 0, .058, .26); g.ball(-.15, .46, .02, .09, .05, .055, CAC, { sub: 1 }); rib(g, -.21, .46, .02, .05, .17); g.cyl(0, .78, 0, .02, .06, .05, 6, '#ff6f9c', { top: '#ffd35a' }); g.cyl(.24, .63, 0, .012, .04, .035, 5, '#ff6f9c', { top: '#ffd35a' }); });
def('cactus2', g => { for (const [x, z, r] of [[0, 0, .17], [.21, .08, .11], [-.13, .17, .09]]) { g.ball(x, r * .8, z, r, r, r, CAC, { sub: 1 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; g.cyl(x + Math.cos(a) * r * .8, r * 1.1, z + Math.sin(a) * r * .8, .013, 0, .05, 3, '#f3ead0', { rz: -Math.cos(a) * .9, rx: Math.sin(a) * .9 }); } g.cyl(x, r * 1.72, z, .02, .045, .045, 6, '#ffb03a', { top: '#fff0a8' }); } });
def('palm', g => {
  let x = 0, y = 0; for (let i = 0; i < 5; i++) { g.cyl(x, y, 0, .066 - i * .006, .054 - i * .006, .23, 6, i % 2 ? '#a87b4e' : '#936840', { rz: -.05 - i * .035 }); x += .018 + i * .009; y += .2; }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .2, c = Math.cos(a), q = Math.sin(a), w = .075, P = (d, h, k) => [x + c * d - q * k, y + h, q * d + c * k], l = i % 2 ? [205, 205, 205] : [235, 235, 235], hh = i % 2 ? .03 : .11;
    two_(g, [P(0, .02, -.02), P(0, .02, .02), P(.24, .06 + hh, w), P(.24, .06 + hh, -w)], l, [150, 150, 150], TINT); two_(g, [P(.24, .06 + hh, -w), P(.24, .06 + hh, w), P(.5, -.09 + hh, w * .75), P(.5, -.09 + hh, -w * .75)], l, [150, 150, 150], TINT); two_(g, [P(.5, -.09 + hh, -w * .75), P(.5, -.09 + hh, w * .75), P(.6, -.24 + hh, .01), P(.6, -.24 + hh, -.01)], l, [150, 150, 150], TINT); }
  for (const [a, b] of [[.06, .03], [-.05, .05], [0, -.06]]) g.ball(x + a, y - .02, b, .045, .05, .045, '#7a4a2a', { sub: 0 });
});
def('swamptree', g => {
  const B = '#5d5546', BD = '#4a4438'; g.cyl(0, .05, 0, .12, .07, .5, 7, B); g.cyl(.0, .5, 0, .07, .05, .3, 6, B, { rz: -.25 });
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .3; g.cyl(Math.cos(a) * .2, -.03, Math.sin(a) * .2, .032, .05, .27, 5, BD, { rz: Math.cos(a) * .75, rx: -Math.sin(a) * .75 }); }
  g.cyl(0, .48, 0, .04, .025, .34, 5, B, { rz: .85 });
  const T = [[.1, .95, 0, .3, 41], [-.26, .82, .05, .22, 43], [.3, .8, .12, .18, 47]]; for (const [x, y, z, r, sd] of T) { blob(g, x, y, z, r, sd, .55); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + sd, X = x + Math.cos(a) * r * .8, Z = z + Math.sin(a) * r * .8, h = .16 + (i * 7 + sd) % 5 * .035; two_(g, [[X - .035 * Math.sin(a), y, Z + .035 * Math.cos(a)], [X + .035 * Math.sin(a), y, Z - .035 * Math.cos(a)], [X + .01, y - h, Z], [X - .01, y - h, Z]], [165, 175, 165], [140, 150, 140], TINT); } }
});
def('deadtree', g => { const B = '#6f6353'; g.cyl(0, 0, 0, .085, .05, .5, 6, B); g.cyl(.0, .46, 0, .05, .02, .36, 5, B, { rz: -.5 }); g.cyl(0, .4, 0, .035, .012, .32, 5, B, { rz: .9 }); g.cyl(0, .3, 0, .028, .01, .22, 4, B, { rx: 1 }); g.cyl(.12, .66, 0, .02, .006, .18, 4, B, { rz: .3 }); });
def('reed', g => { const r = mulberry(12); for (let i = 0; i < 7; i++) { const a = r() * 6.28, d = r() * .13, x = Math.cos(a) * d, z = Math.sin(a) * d, h = .24 + r() * .16, k = (r() - .5) * .3; g.box(x, 0, z, .013, h, .013, '#6f8a3c', { nobottom: 1, rz: k }); if (i % 2 === 0) g.cyl(x - Math.sin(k) * h * .8, h * .8, z, .021, .021, .085, 5, '#6b4226', { rz: k }); } });
def('lilypad', g => { for (const [x, z, r, a0] of [[0, 0, .13, .4], [.21, .1, .09, 2], [-.11, .2, .075, 4]]) { const p = [[x, .012, z]]; for (let i = 0; i <= 9; i++) { const a = a0 + .3 + i / 9 * 5.7; p.push([x + Math.cos(a) * r, .012, z + Math.sin(a) * r]); } g.poly(p.reverse(), x ? '#5fa04a' : '#4f9244'); } for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; g.cyl(.02 + Math.cos(a) * .025, .015, Math.sin(a) * .025, .022, 0, .06, 4, i % 2 ? '#ffd3ea' : '#ffa8d0', { rz: -Math.cos(a) * .6, rx: Math.sin(a) * .6 }); } g.ball(.02, .035, 0, .014, .014, .014, '#ffd84a', { sub: 0 }); });
def('glowshroom', g => { for (const [x, z, h, r] of [[0, 0, .15, .075], [.1, .05, .09, .05], [-.07, .08, .07, .04]]) { g.cyl(x, 0, z, .018, .014, h, 5, '#d8dcc4'); g.cyl(x, h - .015, z, r, r * .55, r * .5, 7, '#58d6c0', { f: GLOW, top: '#8ff0da', bottom: 1 }); } });
def('bones', g => { const W = '#efe6d0'; g.ball(.2, .06, 0, .085, .07, .075, W, { sub: 1 }); g.box(.29, .02, 0, .08, .05, .06, '#e2d6ba'); for (const s of [-1, 1]) { g.box(.25, .075, s * .045, .03, .03, .02, '#3b332a'); g.cyl(.17, .1, s * .06, .02, 0, .13, 4, '#d8c49c', { rx: s * 1 }); } g.box(-.08, .035, 0, .36, .03, .035, W); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { g.box(-.2 + i * .085, .02, s * .06, .02, .1, .02, W, { rx: -s * .5 }); } });

/* колокол */
def('bell', g => {
  g.cyl(0, 0, 0, .5, .48, .1, 8, STONED, { ph: .39, top: STONE }); g.cyl(0, .1, 0, .41, .38, .11, 8, STONE, { ph: .39, top: STONE2 });
  for (const [x, z] of [[-.25, -.25], [.25, -.25], [-.25, .25], [.25, .25]]) { g.box(x, .2, z, .15, .12, .15, STONED, { tx: .85 }); g.box(x, .3, z, .085, .92, .085, WOOD, { top: WOOD2 }); }
  for (const z of [-.25, .25]) { g.box(0, 1.1, z, .64, .075, .075, WOOD2); g.box(-.17, .93, z, .05, .24, .045, WOOD, { rz: -.75 }); g.box(.17, .93, z, .05, .24, .045, WOOD, { rz: .75 }); }
  g.box(0, 1.12, 0, .07, .08, .56, WOODD); for (const x of [-.25, .25]) g.box(x, 1.1, 0, .075, .075, .62, WOOD2);
  g.cyl(0, 1.18, 0, .56, .2, .32, 4, [225, 225, 225], { ph: .785, f: TINT, bottom: 1 }); g.cyl(0, 1.5, 0, .2, 0, .2, 4, [255, 255, 255], { ph: .785, f: TINT });
  g.cyl(0, 1.16, 0, .59, .57, .045, 4, WOOD, { ph: .785, bottom: 1 }); g.ball(0, 1.75, 0, .045, .06, .045, GOLD, { sub: 0 });
  for (const s of [-1, 1]) { g.box(s * .39, .55, .27, .03, .1, .03, WOODD); g.box(s * .39, .62, .27, .07, .1, .07, '#ffd98a', { f: WINDOW }); g.cyl(s * .39, .72, .27, .055, 0, .05, 4, WOODD, { ph: .785 }); }
});
def('bell_swing', g => { g.cyl(0, -.12, 0, .075, .03, .05, 8, GOLD); g.cyl(0, -.32, 0, .13, .075, .2, 8, GOLD); g.cyl(0, -.41, 0, .2, .13, .09, 8, '#e0a22c', { bottom: 1 }); g.cyl(0, -.43, 0, .205, .2, .025, 8, '#ffd870', { bottom: 1 }); g.ball(0, -.45, 0, .045, .05, .045, '#6b4a22', { sub: 0 }); g.box(0, -.07, 0, .05, .08, .05, WOODD); });

/* ферма */
def('field', g => {
  g.box(0, 0, 0, .98, .035, .98, '#7a4a35', { tx: .96, top: '#8a563d' }); for (let i = 0; i < 4; i++) g.box(-.33 + i * .22, .03, 0, .13, .04, .84, '#6b3f2e', { tx: .6, tz: .97, top: '#9a6446' });
  for (const [x, z, w, d] of [[0, -.47, .96, .03], [-.47, 0, .03, .96], [.47, 0, .03, .96]]) for (const y of [.1, .19]) g.box(x, y, z, w, .025, d, WOOD2);
  for (const [x, z] of [[-.47, -.47], [.47, -.47], [-.47, .47], [.47, .47], [0, -.47], [-.47, 0], [.47, 0]]) g.box(x, 0, z, .055, .27, .055, WOOD, { tx: .7 });
});
def('crop', g => { const r = mulberry(8); for (let i = 0; i < 4; i++)for (let k = 0; k < 6; k++) { const x = -.33 + i * .22 + (r() - .5) * .03, z = -.36 + k * .145 + (r() - .5) * .03, h = .2 + r() * .07; g.box(x, 0, z, .02, h, .02, [170, 170, 170], { f: TINT, nobottom: 1 }); g.box(x + .02, 0, z + .015, .016, h * .8, .016, [200, 200, 200], { f: TINT, nobottom: 1, rz: -.12 }); g.cyl(x, h - .05, z, .022, .008, .12, 4, [255, 255, 255], { f: TINT }); } });
def('scarecrow', g => { g.box(0, 0, 0, .035, .5, .035, WOOD); g.box(0, .33, 0, .36, .032, .032, WOOD); g.box(0, .22, 0, .16, .18, .08, '#4f7ea8', { tx: .85 }); g.ball(0, .5, 0, .075, .08, .075, '#e8c07a', { sub: 1 }); g.cyl(0, .54, 0, .14, .13, .015, 7, '#b98a3c', { bottom: 1 }); g.cyl(0, .55, 0, .07, .035, .08, 7, '#c99a48'); });

/* частокол и стена: центральный столб + плечо к соседу (вдоль +X) */
const log = (g, x, z, h, r = .055, c = WOOD2) => { g.cyl(x, 0, z, r, r * .95, h, 6, c, { ph: x * 9 }); g.cyl(x, h, z, r * .95, 0, .1, 6, '#c98d62', { ph: x * 9 }); };
def('pal_post', g => { log(g, 0, 0, .62, .085, WOOD); g.cyl(0, .3, 0, .095, .095, .05, 6, '#5a5f66'); });
def('pal_arm', g => { for (let i = 0; i < 4; i++) log(g, .135 + i * .11, (i % 2 ? .012 : -.012), .47 + (i % 2) * .05, .052, i % 2 ? WOOD2 : WOOD); g.box(.28, .15, .065, .46, .045, .025, WOODD); g.box(.28, .34, .065, .46, .045, .025, WOODD); });
def('stn_post', g => { g.box(0, 0, 0, .42, .1, .42, STONED, { tx: .94 }); g.box(0, .08, 0, .36, .58, .36, STONE, { tx: .95, top: STONE2 }); for (const [x, z] of [[-.12, -.12], [.12, -.12], [-.12, .12], [.12, .12]]) g.box(x, .65, z, .12, .12, .12, STONE2); g.box(.182, .34, .06, .02, .07, .12, STONE2); g.box(-.05, .25, .182, .13, .07, .02, STONE2); g.box(.07, .48, .178, .11, .06, .02, STONED); });
def('stn_arm', g => { g.box(.34, 0, 0, .33, .08, .34, STONED, { tx: 1, tz: .9 }); g.box(.34, .06, 0, .33, .46, .27, STONE, { tx: 1, tz: .96, top: '#b7764f' }); for (const z of [-.115, .115]) { g.box(.34, .51, z, .33, .04, .05, STONE2); g.box(.3, .54, z, .13, .1, .05, STONE2); g.box(.46, .54, z, .08, .1, .05, STONE2); } g.box(.32, .28, .138, .12, .06, .015, STONE2); g.box(.42, .16, .14, .1, .06, .015, STONED); });

def('plinth', g => { g.box(0, 0, 0, .8, .1, .8, STONED, { tx: .95, top: STONE }); g.box(0, .1, 0, .6, .24, .6, STONE, { tx: .9, top: STONE2 }); g.box(0, .16, .295, .3, .1, .02, GOLD); });
def('lookout', g => {
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { for (let k = 0; k < 6; k++) { const a = .36 - k * .022; g.box(x * a, k * .25, z * a, .07, .27, .07, k % 2 ? WOOD : WOOD2); } g.box(x * .25, 1.62, z * .25, .05, .42, .05, WOOD); g.box(x * .36, 0, z * .36, .13, .07, .13, STONED); }
  for (let k = 0; k < 3; k++) { const a = .62 - k * .1, y = .22 + k * .42; for (const s of [-1, 1]) { g.box(0, y, s * a / 2, a + .06, .04, .035, WOODD); g.box(s * a / 2, y, 0, .035, .04, a + .06, WOODD); g.box(0, y + .02, s * a / 2, .035, .5, .03, WOODD, { rz: s * .75 }); } }
  g.box(0, 1.48, 0, .74, .055, .74, WOOD2, { top: '#c08a5e' }); for (const s of [-1, 1]) { g.box(0, 1.7, s * .34, .72, .035, .035, WOOD); g.box(s * .34, 1.7, 0, .035, .035, .72, WOOD); g.box(0, 1.53, s * .34, .7, .14, .025, WOOD2); g.box(s * .34, 1.53, 0, .025, .14, .7, WOOD2); }
  g.cyl(0, 2.02, 0, .52, 0, .34, 4, [235, 235, 235], { ph: .785, f: TINT, bottom: 1 }); g.box(.16, 1.53, .16, .06, .1, .06, '#ffd98a', { f: WINDOW });
  for (let k = 0; k < 7; k++) g.box(0, .1 + k * .2, .385 - k * .013, .16, .025, .03, '#c08a5e'); for (const s of [-1, 1]) g.box(s * .09, 0, .39, .03, 1.5, .03, WOOD, { rx: -.06 });
});
def('hearth', g => { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; g.box(Math.cos(a) * .33, 0, Math.sin(a) * .33, .19, .15 + (i % 3) * .02, .17, i % 2 ? STONE : STONED, { ry: -a, tx: .85, top: STONE2 }); } g.cyl(0, 0, 0, .3, .3, .04, 9, '#3a3230'); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; g.cyl(Math.cos(a) * .2, .03, Math.sin(a) * .2, .04, .03, .3, 5, i % 2 ? WOODD : '#4a3028', { rz: Math.cos(a) * .75, rx: -Math.sin(a) * .75 }); } g.ball(0, .07, 0, .15, .05, .15, '#ff7a2a', { sub: 0, f: GLOW }); for (const s of [-1, 1]) { g.box(s * .36, .1, 0, .05, .62, .05, '#4d5358'); } g.box(0, .68, 0, .76, .045, .045, '#4d5358'); g.box(0, .5, 0, .015, .19, .015, '#4d5358'); g.cyl(0, .34, 0, .09, .13, .17, 8, '#3c4246', { bottom: 1, top: '#c9743a' }); });
def('flame', g => { g.cyl(0, 0, 0, .06, .085, .07, 6, '#ff6a1f', { f: GLOW }); g.cyl(0, .07, 0, .085, 0, .24, 6, '#ff9a2e', { f: GLOW }); g.cyl(.03, .03, .03, .05, 0, .2, 5, '#ffd95a', { f: GLOW }); });
def('campfire', g => { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; g.ball(Math.cos(a) * .15, .02, Math.sin(a) * .15, .045, .04, .045, STONED, { sub: 0, jit: .1, seed: i }); } for (let i = 0; i < 3; i++) g.box(0, .02, 0, .3, .05, .05, WOODD, { ry: i * 1.05 }); });


/* новая оборона: баллиста, ледяной шпиль, шипы, гнездовье */
def('ball_base', g => { g.box(0, 0, 0, .78, .1, .78, STONED, { tx: .94, top: STONE }); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(x * .3, .1, z * .3, .1, .1, .1, STONE2); for (const a of [.785, -.785]) g.box(0, .1, 0, .62, .09, .1, WOODD, { ry: a }); g.cyl(0, .1, 0, .13, .1, .3, 8, WOOD); g.cyl(0, .36, 0, .13, .13, .05, 8, '#5a5f66'); });
def('ball_head', g => {   /* стреляет вдоль +z, поворот вокруг центра */
  g.box(0, .02, .02, .13, .1, .86, WOOD2, { top: '#c08a5e' }); g.box(0, .12, .06, .04, .025, .7, '#3a2620'); g.box(0, -.04, .3, .34, .16, .1, WOODD); g.box(0, .12, .3, .3, .035, .11, '#5a5f66');
  for (const s of [-1, 1]) { g.box(s * .29, .015, .27, .34, .07, .07, WOOD, { ry: s * .35, rz: s * .05 }); g.box(s * .49, .02, .2, .05, .085, .085, GOLD); g.box(s * .24, .06, 0, .56, .014, .014, '#efe4c8', { ry: -s * .74 }); g.cyl(s * .11, .04, -.34, .055, .055, .03, 8, '#5a5f66', { rz: 1.57 }); }
  g.box(0, .1, .12, .035, .035, .72, '#d9b98c'); g.cyl(0, .118, .48, .05, 0, .15, 4, '#dfe6ec', { rx: 1.57 }); for (const s of [-1, 1]) g.box(s * .03, .11, -.2, .05, .015, .12, '#c0402e'); });
def('frost', g => {
  g.cyl(0, 0, 0, .4, .36, .1, 8, STONED, { top: STONE }); g.cyl(0, .1, 0, .3, .27, .1, 8, STONE, { top: '#e8f3fb' }); g.cyl(0, .2, 0, .17, .11, .72, 6, '#5d6f8c', { top: '#e8f3fb' });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .52; g.box(Math.sin(a) * .135, .38 + (i % 2) * .18, Math.cos(a) * .135, .05, .12, .012, '#7ae6ff', { ry: a, f: GLOW }); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .3; g.cyl(Math.sin(a) * .26, .16, Math.cos(a) * .26, .055, 0, .26 + (i % 2) * .1, 5, '#a8e2ff', { rx: Math.cos(a) * .25, rz: -Math.sin(a) * .25 }); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; g.cyl(Math.sin(a) * .1, .88, Math.cos(a) * .1, .03, 0, .24, 4, '#8a9cb8', { rx: Math.cos(a) * .35, rz: -Math.sin(a) * .35 }); } });
def('frost_gem', g => { g.cyl(0, 0, 0, .12, 0, .2, 5, '#c8f4ff', { f: GLOW }); g.cyl(0, 0, 0, .12, 0, .14, 5, '#6fd4ff', { rx: Math.PI, f: GLOW }); });
def('trap', g => {   /* без сплошной доски (издали она читалась как грядка): железная рама, ряды крупных стальных шипов вразбежку и колья наружу */
  for (const q of [0, 1.5708]) for (const t of [-.33, 0, .33]) g.box(q ? t : 0, 0, q ? 0 : t, q ? .06 : .8, .045, q ? .8 : .06, '#3b4148', { top: '#565e67' });
  const r = mulberry(21); for (const [x, z, h] of [[0, 0, .46], [-.33, -.33, .3], [.33, -.33, .33], [-.33, .33, .33], [.33, .33, .3], [0, -.33, .37], [0, .33, .37], [-.33, 0, .37], [.33, 0, .37]]) { const a = (r() - .5) * .2, c = (r() - .5) * .2; g.cyl(x, .02, z, .1, .085, .06, 6, '#2f353b'); g.cyl(x, .06, z, .066, 0, h, 4, '#e3ebf0', { rz: a, rx: c, ph: .785 }); }
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const h = .3; g.cyl(x * .4, 0, z * .4, .035, .03, h, 5, WOODD, { rz: -x * .62, rx: z * .62 }); g.cyl(x * (.4 + h * .5), h * .74, z * (.4 + h * .42), .032, 0, .11, 5, '#e0b98a', { rz: -x * .62, rx: z * .62 }); }
});
def('roost', g => {
  g.box(0, 0, 0, .6, .08, .6, STONED, { tx: .95, top: STONE }); g.cyl(0, .06, 0, .15, .12, .95, 7, WOODD); for (const a of [0, 1.57, 3.14, 4.71]) g.box(Math.sin(a) * .17, .55, Math.cos(a) * .17, .05, .42, .05, WOOD, { rx: Math.cos(a) * .55, rz: -Math.sin(a) * .55 });
  g.cyl(0, .98, 0, .4, .44, .07, 9, WOOD2, { bottom: 1, top: '#c08a5e' }); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; g.box(Math.sin(a) * .34, 1.04, Math.cos(a) * .34, .22, .07, .06, i % 2 ? '#c9a45c' : '#a9834a', { ry: a + (i % 3 - 1) * .2, rz: (i % 3 - 1) * .15 }); } g.cyl(0, 1.03, 0, .3, .3, .04, 9, '#8a6a3a');
  g.ball(.09, 1.1, .05, .06, .08, .06, '#f4ecd8', { sub: 1 }); g.ball(-.05, 1.09, -.07, .055, .07, .055, '#d8e6ea', { sub: 1 });
  for (const s of [-1, 1]) g.box(s * .28, 1.02, -.24, .045, .62, .045, WOOD); g.box(0, 1.5, -.25, .62, .04, .04, WOODD); const c = [240, 240, 240], d = [205, 205, 205]; for (const q of [[[-.42, 1.56, .12], [.42, 1.56, .12], [.36, 1.78, -.24], [-.36, 1.78, -.24]], [[.42, 1.52, -.44], [-.42, 1.52, -.44], [-.36, 1.78, -.24], [.36, 1.78, -.24]]]) two_(g, q, c, d, TINT); for (const s of [-1, 1]) g.box(s * .36, 1.02, .08, .035, .54, .035, WOOD); g.box(.5, .8, .12, .3, .035, .035, WOOD); });
/* логово и лагеря */
const rockc = p => p[1] > .5 ? [104, 92, 130] : p[1] > 0 ? [82, 71, 106] : [62, 53, 84];
def('den', g => { g.ball(0, .3, -.08, .46, .5, .4, rockc, { sub: 1, jit: .09, seed: 5, fn: q => [q[0], Math.max(q[1], -.3), q[2]] }); g.ball(.3, .14, .1, .2, .24, .2, rockc, { sub: 1, jit: .1, seed: 8, fn: q => [q[0], Math.max(q[1], -.14), q[2]] }); g.ball(-.32, .12, .08, .18, .22, .2, rockc, { sub: 1, jit: .1, seed: 9, fn: q => [q[0], Math.max(q[1], -.12), q[2]] }); g.cyl(0, 0, .2, .2, .16, .34, 7, '#140c20', { sz: .8, top: '#140c20' }); g.box(-.07, .2, .35, .05, .035, .02, '#ff3b5c', { f: GLOW }); g.box(.07, .2, .35, .05, .035, .02, '#ff3b5c', { f: GLOW }); for (let i = 0; i < 5; i++) g.cyl(-.16 + i * .08, .33 - Math.abs(i - 2) * .02, .33, .022, 0, .09, 4, '#e8e1d0', { rx: Math.PI }); for (const s of [-1, 1]) { g.cyl(s * .2, .7, -.05, .05, .03, .16, 5, '#e8e1d0', { rz: -s * .6 }); g.cyl(s * .29, .82, -.05, .03, 0, .15, 5, '#f4eee0', { rz: s * .1 }); } });
def('crystal', g => { for (const [x, z, h, a] of [[0, 0, .4, 0], [.1, .04, .25, -.35], [-.09, .05, .28, .35], [.02, -.09, .2, .1]]) { g.cyl(x, 0, z, .045, .055, h * .7, 5, '#9a5cff', { rz: a, f: GLOW }); g.cyl(x - Math.sin(a) * h * .7, Math.cos(a) * h * .7, z, .055, 0, h * .3, 5, '#cfa8ff', { rz: a, f: GLOW }); } });
def('tent', g => { const c = [240, 240, 240], d = [200, 200, 200], w = .34, h = .5, l = .36; g.poly([[-w, 0, l], [0, h, l], [0, h, -l], [-w, 0, -l]].reverse(), c, TINT).poly([[-w, 0, l], [0, h, l], [0, h, -l], [-w, 0, -l]], d, TINT).poly([[w, 0, l], [0, h, l], [0, h, -l], [w, 0, -l]], c, TINT).poly([[w, 0, l], [0, h, l], [0, h, -l], [w, 0, -l]].reverse(), d, TINT).poly([[-w, 0, -l], [0, h, -l], [w, 0, -l]], d, TINT).poly([[-w, 0, l - .05], [w, 0, l - .05], [0, h, l - .05]], '#3a2c28').poly([[-w, 0, l], [-w * .35, 0, l], [0, h, l]], c, TINT).poly([[w * .35, 0, l], [w, 0, l], [0, h, l]], c, TINT); g.box(0, 0, .37, .03, .58, .03, WOOD); g.box(0, 0, -.37, .03, .58, .03, WOOD); });
def('flag', g => { g.box(0, 0, 0, .035, 1, .035, WOOD); g.ball(0, 1.02, 0, .035, .035, .035, GOLD, { sub: 0 }); g.poly([[.02, .95, 0], [.02, .68, 0], [.36, .72, .03], [.27, .81, .02], [.38, .92, .03]], [255, 255, 255], TINT); g.poly([[.02, .95, 0], [.02, .68, 0], [.36, .72, .03], [.27, .81, .02], [.38, .92, .03]].reverse(), [225, 225, 225], TINT); });
def('skullpole', g => { g.box(0, 0, 0, .04, .62, .04, WOODD); g.ball(0, .7, 0, .09, .085, .09, '#ece4d2', { sub: 1 }); g.box(0, .6, .02, .1, .06, .1, '#ddd3bd'); g.box(-.035, .69, .08, .035, .035, .02, '#b56bff', { f: GLOW }); g.box(.035, .69, .08, .035, .035, .02, '#b56bff', { f: GLOW }); });
def('spikes', g => { for (let i = 0; i < 4; i++) g.cyl(-.3 + i * .2, 0, 0, .045, 0, .42, 5, i % 2 ? WOOD : WOOD2, { rx: .5 }); g.box(0, .12, .06, .8, .05, .05, WOODD); });

/* лилия, караван, прочее */
def('lily', g => { g.box(0, 0, 0, .02, .34, .02, '#2f8a4a'); g.box(.05, .06, 0, .12, .015, .035, '#3f9a5a', { rz: .6 }); g.box(-.05, .05, .01, .12, .015, .035, '#3f9a5a', { rz: -.6 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, c = Math.cos(a), s = Math.sin(a), P = (r, y, w) => [c * r - s * w, y, s * r + c * w]; for (const k of [0, 1]) { let q = [P(0, .34, -.012), P(.1, .44, -.03), P(.1, .44, .03), P(0, .34, .012)], t = [P(.1, .44, -.03), P(.19, .38, 0), P(.1, .44, .03)]; if (k) { q = q.reverse(); t = t.reverse(); } g.poly(q, '#3f7cff', GLOW); g.poly(t, '#8fc0ff', GLOW); } g.box(c * .13, .36, s * .13, .008, .2, .008, '#d6ecff', { f: GLOW, rx: s * .35, rz: -c * .35 }); } });
def('cart', g => { g.box(0, .2, 0, .5, .05, .82, WOOD, { top: WOOD2 }); for (const s of [-1, 1]) g.box(s * .24, .24, 0, .035, .17, .82, WOOD2); g.box(0, .24, -.4, .5, .17, .035, WOOD2); g.box(0, .12, .28, .5, .035, .035, WOODD); g.box(0, .12, -.28, .5, .035, .035, WOODD); for (const s of [-1, 1]) g.box(s * .12, .2, .62, .03, .03, .5, WOODD); const n = 7, A = k => { const a = Math.PI * k / n; return [Math.cos(a) * .29, .4 + Math.sin(a) * .36]; }; for (let k = 0; k < n; k++) { const a = A(k), b = A(k + 1), q = [[a[0], a[1], .36], [a[0], a[1], -.42], [b[0], b[1], -.42], [b[0], b[1], .36]], c = k % 2 ? [255, 255, 255] : [215, 215, 215]; g.poly(q, c, TINT); g.poly(q.slice().reverse(), [150, 150, 150], TINT); } g.box(-.1, .25, .22, .17, .16, .17, '#b98a52'); g.box(.11, .25, .24, .14, .13, .14, '#7ea04a'); g.ball(.1, .42, .24, .06, .05, .06, '#d8442e', { sub: 0 }); g.box(.28, .5, .3, .05, .09, .05, '#ffd98a', { f: WINDOW }); });
def('wheel', g => { const n = 10; for (let k = 0; k < n; k++) { const a = k / n * 6.283, b = (k + 1) / n * 6.283, P = (r, t, x) => [x, Math.cos(t) * r, Math.sin(t) * r]; g.poly([P(.17, a, .025), P(.17, b, .025), P(.17, b, -.025), P(.17, a, -.025)].reverse(), WOODD); for (const x of [.025, -.025]) { const q = [P(.17, a, x), P(.17, b, x), P(.12, b, x), P(.12, a, x)]; g.poly(x > 0 ? q.reverse() : q, WOOD2); } } for (let k = 0; k < 4; k++) g.box(0, 0, 0, .025, .15, .03, WOOD, { rx: k * 1.5708 }); g.box(0, -.03, 0, .07, .06, .06, '#5a5f66'); });
def('pip', g => { for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i / 5 * 6.283, b = a + .628, c = a - .628, P = (t, r) => [Math.cos(t) * r, Math.sin(t) * r]; const o = P(a, .07), l = P(b, .032), m = P(c, .032); g.poly([[0, 0, .022], [m[0], m[1], 0], [o[0], o[1], 0]], '#ffd24a', GLOW); g.poly([[0, 0, .022], [o[0], o[1], 0], [l[0], l[1], 0]], '#f2b530', GLOW); } });
def('arrow', g => { g.box(0, -.008, 0, .016, .016, .34, '#c08a5e'); g.cyl(0, 0, .17, .028, 0, .07, 4, '#d5dde2', { rx: Math.PI / 2 }); g.box(0, -.025, -.14, .006, .05, .08, '#f0f0f0'); g.box(0, -.003, -.14, .05, .006, .08, '#f0f0f0'); });
def('orb', g => { g.ball(0, 0, 0, .06, .06, .06, [255, 255, 255], { sub: 1, f: GLOW }); });
def('cube', g => { g.box(0, -.5, 0, 1, 1, 1, [255, 255, 255], { f: TINT }); });
def('ice', g => {   /* ледяной панцирь у основания: наплыв, крупные кристаллы, иней со свечением на гранях */
  g.cyl(0, 0, 0, .66, .5, .07, 9, '#bfe9ff', { top: '#f2fcff' });
  for (const [x, z, h, a] of [[-.4, .4, .72, .18], [.42, .38, .6, -.24], [.4, -.38, .8, -.14], [-.42, -.36, .66, .24], [.02, .5, .42, 0], [.52, .02, .4, -.24], [-.52, .05, .46, .24], [-.17, .46, .28, .1], [.24, .47, .3, -.1]]) { const r = .06 + h * .13; g.cyl(x, 0, z, r, r * .8, h * .6, 5, '#7fc9f7', { rz: a, ph: x }); g.cyl(x - Math.sin(a) * h * .6, Math.cos(a) * h * .6, z, r * .8, 0, h * .5, 5, '#e6faff', { rz: a, ph: x }); g.cyl(x - Math.sin(a) * h * .3, Math.cos(a) * h * .3 + .02, z + r * .86, .02, 0, h * .5, 3, '#9fe6ff', { rz: a, f: GLOW }); }
});
def('shelffish', g => { for (const s of [-1, 1]) g.box(s * .18, 0, 0, .03, .3, .03, WOOD); g.box(0, .28, 0, .42, .025, .025, WOOD2); for (let i = 0; i < 4; i++) g.ball(-.13 + i * .085, .2, 0, .02, .065, .012, i % 2 ? '#7fb0c8' : '#9cc4d4', { sub: 0 }); });
def('boat', g => { g.box(0, 0, 0, .24, .11, .56, WOOD, { tx: 1.25, tz: 1.12, top: '#5a3826' }); g.box(0, .1, .06, .28, .025, .07, WOOD2); g.box(0, .1, -.12, .28, .025, .07, WOOD2); });

/* инструменты в руке: координаты скелета KayKit, крепление к handslot.r */
export const props = {};
const prop = (n, fn) => { const g = new Geo(); fn(g); props[n] = g; };
prop('t_axe', g => { g.box(0, -.35, 0, .09, 1.15, .09, WOOD); g.box(0, .5, .2, .09, .34, .36, '#b8c4ca', { tz: .8 }); });
prop('t_pick', g => { g.box(0, -.35, 0, .09, 1.15, .09, WOOD); g.box(0, .66, 0, .1, .12, .95, '#98a4ab', { tx: .7 }); });
prop('t_hoe', g => { g.box(0, -.4, 0, .08, 1.4, .08, WOOD2); g.box(0, .9, .14, .22, .08, .36, '#98a4ab'); });
prop('t_rod', g => { g.box(0, -.2, 0, .06, 1.9, .06, '#c08a5e', { rx: .6 }); });
/* рога героев: крупнее, видны и поверх шлема; k — отступ от головы */
const bigHorns = (k, eyes) => g => { for (const s of [-1, 1]) { g.cyl(s * (.3 + k), 1.7, .06, .15, .12, .26, 6, '#3a2434', { rz: -s * 1.1 }); g.cyl(s * (.51 + k), 1.8, .06, .12, .085, .24, 6, '#cdbb9f', { rz: -s * .45 }); g.cyl(s * (.61 + k), 2.0, .06, .085, 0, .34, 6, '#fff1d6', { rz: s * .3 }); if (eyes) g.box(s * .16, 1.61, .5, .13, .075, .06, '#ff3b5c', { f: GLOW, rz: s * .25 }); } };
prop('hornsK', bigHorns(.1, 1)); prop('hornsM', bigHorns(.02, 1));
prop('horns', g => { for (const s of [-1, 1]) { g.cyl(s * .3, 1.62, .1, .1, .07, .24, 5, '#3a2434', { rz: -s * .8 }); g.cyl(s * .47, 1.79, .1, .07, 0, .26, 5, '#e8dcc8', { rz: s * .1 }); } g.box(-.17, 1.61, .5, .13, .07, .04, '#ff3b5c', { f: GLOW }); g.box(.17, 1.61, .5, .13, .07, .04, '#ff3b5c', { f: GLOW }); });

/* ---------- процедурные скелеты: кости с поворотом вокруг опоры ---------- */
const rigs = {}; const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
function rig(name, bones, build, clips) {
  const g = new Geo(), idx = {}; bones.forEach((b, i) => { idx[b[0]] = i; });
  build(g, n => { g.bone = idx[n]; });
  const out = {};
  Object.keys(clips).forEach(k => { const c = clips[k], fr = []; for (let f = 0; f < c.n; f++) { const pose = c.fn(c.loop === false ? f / (c.n - 1) : f / c.n), w = []; bones.forEach((b, i) => { const q = pose[b[0]] || {}; const m = M.pivot(b[2], q.r, q.t, q.s); w[i] = b[1] === null ? m : M.mul(w[idx[b[1]]], m); }); fr.push(w); } out[k] = { frames: fr, dur: c.dur, loop: c.loop !== false }; });
  rigs[name] = { geo: g, clips: out, nb: bones.length, bones };
}
function quad(name, o) {
  const { L, H, W, leg, body, neck, headY, headZ } = o, y0 = leg;
  rig(name, [['body', null, [0, y0 + H / 2, 0]], ['head', 'body', [0, y0 + H * .8, L / 2 - .02]], ['tail', 'body', [0, y0 + H * .8, -L / 2]], ['fl', 'body', [W * .32, y0 + .03, L * .34]], ['fr', 'body', [-W * .32, y0 + .03, L * .34]], ['bl', 'body', [W * .32, y0 + .03, -L * .36]], ['br', 'body', [-W * .32, y0 + .03, -L * .36]]],
    (g, b) => { b('body'); body(g); b('head'); neck(g); b('tail'); o.tail(g); for (const [n, x, z] of [['fl', W * .32, L * .34], ['fr', -W * .32, L * .34], ['bl', W * .32, -L * .36], ['br', -W * .32, -L * .36]]) { b(n); g.box(x, 0, z, o.lw, leg + .05, o.lw * 1.1, o.legc, { tx: 1.25 }); g.box(x, 0, z + .005, o.lw * 1.15, .03, o.lw * 1.4, o.hoof || o.legc); } },
    {
      idle: { n: 12, dur: 2.4, fn: t => ({ body: { s: [1, 1 + .02 * sin(t * TAU), 1] }, head: { r: [.05 * sin(t * TAU), .18 * sin(t * TAU), 0] }, tail: { r: [.1, .3 * sin(t * TAU * 2), 0] } }) },
      walk: { n: 12, dur: .8, fn: t => { const a = t * TAU; return { body: { t: [0, .012 * Math.abs(sin(a)), 0] }, head: { r: [.06 * sin(a * 2), 0, 0] }, tail: { r: [.1, .25 * sin(a), 0] }, fl: { r: [.5 * sin(a), 0, 0] }, br: { r: [.5 * sin(a), 0, 0] }, fr: { r: [-.5 * sin(a), 0, 0] }, bl: { r: [-.5 * sin(a), 0, 0] } }; } },
      run: { n: 10, dur: .42, fn: t => { const a = t * TAU; return { body: { t: [0, .05 * Math.max(0, sin(a)), 0], r: [.12 * cos(a), 0, 0] }, head: { r: [-.12 * cos(a), 0, 0] }, tail: { r: [.5, 0, 0] }, fl: { r: [.95 * sin(a), 0, 0] }, fr: { r: [.95 * sin(a + .5), 0, 0] }, bl: { r: [-.95 * sin(a + .3), 0, 0] }, br: { r: [-.95 * sin(a - .2), 0, 0] } }; } },
      eat: { n: 12, dur: 1.6, fn: t => ({ head: { r: [o.eat + .07 * sin(t * TAU * 2), .1 * sin(t * TAU), 0] }, tail: { r: [.1, .2 * sin(t * TAU), 0] } }) },
      attack: { n: 8, dur: .4, loop: false, fn: t => { const k = sin(t * Math.PI); return { body: { t: [0, .05 * k, .12 * k], r: [-.25 * k, 0, 0] }, head: { r: [.45 * k, 0, 0] }, fl: { r: [-.9 * k, 0, 0] }, fr: { r: [-.7 * k, 0, 0] } }; } },
      death: { n: 10, dur: .7, loop: false, fn: t => ({ body: { r: [0, 0, 1.5 * Math.min(1, t * 1.4)], t: [0, -.12 * Math.min(1, t * 1.4), 0] } }) }
    });
}
const EYE = '#1c1a1e';
quad('wolf', { L: .46, H: .17, W: .2, leg: .15, lw: .05, legc: '#6c747e', eat: .8,
  body: g => { g.ball(0, .235, .08, .115, .115, .17, p => p[1] < -.3 ? [196, 201, 207] : [122, 130, 140], { sub: 1 }); g.ball(0, .23, -.11, .095, .095, .16, p => p[1] < -.3 ? [196, 201, 207] : [110, 118, 128], { sub: 1 }); },
  neck: g => { g.ball(0, .31, .25, .085, .08, .09, '#7e8690', { sub: 1 }); g.box(0, .26, .35, .065, .05, .12, '#c4c9cf', { tx: .8 }); g.box(0, .295, .405, .03, .025, .02, EYE); for (const s of [-1, 1]) { g.cyl(s * .05, .36, .24, .032, 0, .085, 4, '#5d656f'); g.box(s * .042, .315, .325, .022, .02, .012, '#ffd23f', { f: GLOW }); } },
  tail: g => { g.ball(0, .25, -.33, .035, .04, .12, '#6c747e', { sub: 0 }); g.ball(0, .24, -.42, .025, .028, .05, '#e6e9ec', { sub: 0 }); } });
quad('deer', { L: .5, H: .19, W: .2, leg: .26, lw: .04, legc: '#8a5a38', hoof: '#3a2a20', eat: 1.35,
  body: g => { g.ball(0, .36, .02, .115, .12, .27, p => p[1] < -.45 ? [240, 226, 202] : [172, 112, 68], { sub: 1 }); for (const [x, y, z] of [[.09, .43, 0], [.085, .43, -.1], [-.09, .43, -.04], [-.085, .43, .08]]) g.box(x, y, z, .03, .02, .03, '#f0e2c8'); },
  neck: g => { g.box(0, .38, .23, .075, .2, .085, '#ac7044', { rx: .45 }); g.ball(0, .6, .34, .06, .06, .09, '#ac7044', { sub: 1 }); g.box(0, .56, .42, .05, .045, .07, '#e8d6b8'); g.box(0, .585, .45, .03, .025, .02, EYE); for (const s of [-1, 1]) { g.box(s * .085, .62, .3, .08, .03, .03, '#c68a5a', { rz: s * .4 }); g.box(s * .055, .605, .37, .012, .025, .025, EYE); g.box(s * .04, .65, .31, .016, .15, .016, '#d8c49c', { rz: -s * .45 }); g.box(s * .085, .76, .31, .014, .09, .014, '#d8c49c', { rz: s * .3 }); g.box(s * .09, .74, .33, .014, .08, .014, '#d8c49c', { rx: .8 }); } },
  tail: g => { g.ball(0, .4, -.27, .03, .05, .03, '#f4ead6', { sub: 0 }); } });
quad('horse', { L: .62, H: .24, W: .26, leg: .34, lw: .06, legc: '#6e4430', hoof: '#2c2420', eat: 1.1,
  body: g => { g.ball(0, .47, 0, .15, .15, .34, '#8f5a3c', { sub: 1 }); g.box(0, .56, .02, .32, .05, .3, '#b5402e', { tx: .8 }); },
  neck: g => { g.box(0, .48, .28, .12, .32, .14, '#8f5a3c', { rx: .5, tx: .8 }); g.box(0, .52, .22, .035, .32, .1, '#3a2620', { rx: .5 }); g.box(0, .78, .5, .11, .12, .2, '#8f5a3c', { tx: .85, rx: .25 }); g.box(0, .76, .6, .09, .09, .08, '#5a3826'); for (const s of [-1, 1]) { g.cyl(s * .035, .9, .43, .025, 0, .08, 4, '#8f5a3c'); g.box(s * .055, .84, .52, .012, .025, .025, EYE); } },
  tail: g => { g.box(0, .26, -.35, .06, .28, .06, '#3a2620', { tx: .8, rx: .2 }); } });
quad('camel', { L: .56, H: .22, W: .22, leg: .33, lw: .05, legc: '#c1905a', hoof: '#8a6238', eat: 1.2,
  body: g => { g.ball(0, .46, 0, .135, .14, .3, p => p[1] < -.45 ? [236, 206, 156] : [212, 162, 104], { sub: 1 }); g.ball(0, .61, -.02, .085, .13, .12, '#c08c52', { sub: 1 }); },
  neck: g => { g.cyl(0, .42, .24, .06, .045, .26, 6, '#d4a268', { rx: .95 }); g.cyl(0, .55, .42, .05, .042, .26, 6, '#d4a268', { rx: .1 }); g.ball(0, .83, .47, .055, .055, .08, '#dcae76', { sub: 1 }); g.box(0, .775, .56, .06, .055, .09, '#ecd0a0', { tx: .85 }); g.box(0, .8, .605, .035, .018, .01, EYE); for (const s of [-1, 1]) { g.ball(s * .055, .885, .43, .018, .035, .018, '#c08c52', { sub: 0 }); g.box(s * .05, .84, .5, .014, .024, .026, EYE); } },
  tail: g => { g.cyl(0, .5, -.28, .014, .01, .2, 4, '#c08c52', { rx: -2.7 }); g.ball(0, .3, -.37, .024, .035, .024, '#6b4a2c', { sub: 0 }); } });
quad('croc', { L: .6, H: .1, W: .24, leg: .05, lw: .06, legc: '#4b6b3a', hoof: '#37502c', eat: .25,
  body: g => { g.ball(0, .105, 0, .145, .085, .31, p => p[1] < -.35 ? [206, 206, 142] : [88, 122, 64], { sub: 1 }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) g.cyl(s * .05, .165 - Math.abs(i - 2) * .008, .16 - i * .085, .024, 0, .045, 4, '#3f5c30'); },
  neck: g => { g.box(0, .08, .32, .17, .075, .16, '#5b7e42', { tx: .9 }); g.box(0, .105, .49, .115, .04, .24, '#66894a', { tx: .85 }); g.box(0, .07, .49, .105, .03, .23, '#c9c98e'); for (const s of [-1, 1]) { g.ball(s * .055, .165, .35, .03, .03, .032, '#66894a', { sub: 0 }); g.box(s * .066, .165, .375, .018, .024, .014, '#ffd23f', { f: GLOW }); g.box(s * .03, .143, .59, .02, .014, .02, EYE); for (let i = 0; i < 4; i++) g.cyl(s * .056, .083, .43 + i * .045, .009, 0, .026, 3, '#fffbe8', { rx: 3.14 }); } },
  tail: g => { for (let i = 0; i < 4; i++) { g.box(0, .07 - i * .009, -.31 - i * .115, .15 - i * .034, .08 - i * .015, .125, i % 2 ? '#567a3e' : '#4c6d38', { tx: .7 }); g.cyl(0, .14 - i * .022, -.31 - i * .115, .022, 0, .05, 4, '#3f5c30'); } } });
const spikes = g => { const r = mulberry(6); for (let i = 0; i < 16; i++) { const a = -1.1 + (i % 4) * .73, z = .1 - Math.floor(i / 4) * .1; g.cyl(sin(a) * .1, .2 + cos(a) * .09, z, .025, 0, .13 + r() * .04, 4, i % 2 ? '#d8a04a' : '#e8c07a', { rz: -a, rx: -.5 }); } };
quad('gnaw', { L: .38, H: .16, W: .24, leg: .09, lw: .06, legc: '#5a3a52', eat: .6,
  body: g => { g.ball(0, .19, -.03, .13, .12, .2, p => p[1] < -.3 ? [150, 110, 120] : [112, 72, 100], { sub: 1 }); spikes(g); },
  neck: g => { g.ball(0, .21, .2, .1, .09, .1, '#7a4e6c', { sub: 1 }); g.box(0, .15, .28, .13, .05, .09, '#5a3a52'); for (let i = 0; i < 4; i++) g.cyl(-.045 + i * .03, .2, .325, .012, 0, .04, 4, '#fff4dc', { rx: Math.PI }); for (const s of [-1, 1]) { g.box(s * .045, .25, .285, .035, .03, .015, '#ffd23f', { f: GLOW }); g.cyl(s * .075, .27, .18, .03, 0, .09, 4, '#7a4e6c', { rz: -s * .5 }); } },
  tail: g => { g.cyl(0, .2, -.22, .03, 0, .2, 5, '#5a3a52', { rx: -1.7 }); } });
rig('slime', [['b', null, [0, 0, 0]], ['c', 'b', [0, .2, 0]]], (g, b) => { b('b'); g.ball(0, .2, 0, .25, .24, .25, p => p[1] > .4 ? [170, 240, 100] : p[1] < -.4 ? [70, 150, 50] : [118, 206, 72], { sub: 2, smooth: 1, fn: q => [q[0] * (q[1] < 0 ? 1.1 : 1), Math.max(q[1], -.19), q[2] * (q[1] < 0 ? 1.1 : 1)] }); for (const s of [-1, 1]) { g.ball(s * .08, .25, .215, .038, .05, .02, '#ffffff', { sub: 0 }); g.box(s * .08, .23, .23, .026, .04, .015, EYE); } g.box(0, .16, .245, .09, .025, .015, '#2e5a1e'); b('c'); g.ball(0, .2, 0, .09, .09, .09, '#ff7a2a', { sub: 1, f: GLOW }); g.ball(.05, .47, 0, .03, .03, .03, '#ffd24a', { sub: 0, f: GLOW }); g.box(.03, .4, 0, .02, .07, .02, '#4a3a2a', { rz: -.3 }); }, {
  idle: { n: 10, dur: 1.2, fn: t => { const k = .07 * sin(t * TAU); return { b: { s: [1 - k, 1 + k, 1 - k] } }; } },
  walk: { n: 12, dur: .7, fn: t => { const j = Math.max(0, sin(t * TAU)), q = Math.max(0, -sin(t * TAU)); return { b: { t: [0, j * .16, 0], s: [1 + q * .22 - j * .1, 1 - q * .28 + j * .2, 1 + q * .22 - j * .1] } }; } },
  death: { n: 6, dur: .25, loop: false, fn: t => ({ b: { s: [1 + t, 1 + t * .8, 1 + t] } }) } });
{ const leg = [], bones = [['b', null, [0, .14, 0]]]; for (let i = 0; i < 6; i++) { const s = i < 3 ? 1 : -1, z = (i % 3 - 1) * .09; bones.push(['l' + i, 'b', [s * .07, .13, z]]); leg.push([s, z]); }
  const mv = (t, am, sp) => { const o = {}; for (let i = 0; i < 6; i++)o['l' + i] = { r: [0, am * sin(t * TAU * sp + (i % 2 ? Math.PI : 0) + (i > 2 ? Math.PI : 0)), .25 * leg[i][0] * Math.max(0, cos(t * TAU * sp + (i % 2 ? Math.PI : 0) + (i > 2 ? Math.PI : 0)))] }; return o; };
  rig('para', bones, (g, b) => { b('b'); g.ball(0, .16, -.06, .11, .1, .13, p => p[1] > .3 ? [200, 110, 220] : [150, 66, 178], { sub: 1 }); g.ball(0, .14, .1, .07, .06, .07, '#7a3a94', { sub: 1 }); g.ball(0, .2, -.08, .05, .045, .06, '#9be04a', { sub: 0, f: GLOW }); for (const s of [-1, 1]) { g.box(s * .03, .15, .16, .025, .025, .012, '#c8ff6a', { f: GLOW }); g.cyl(s * .03, .1, .16, .014, 0, .07, 4, '#f4e8d0', { rx: 1.9 }); } leg.forEach((l, i) => { b('l' + i); g.box(l[0] * .13, .13, l[1] * 1.3, .13, .025, .025, '#5a2a70', { rz: l[0] * .5 }); g.box(l[0] * .2, 0, l[1] * 1.6, .022, .18, .022, '#4a225c'); }); }, {
    idle: { n: 8, dur: 1, fn: t => Object.assign(mv(t, .08, 1), { b: { t: [0, .01 * sin(t * TAU), 0] } }) }, walk: { n: 10, dur: .35, fn: t => mv(t, .5, 1) }, attack: { n: 8, dur: .5, fn: t => Object.assign(mv(t, .15, 2), { b: { r: [.35 * sin(t * TAU), 0, 0] } }) }, death: { n: 8, dur: .5, loop: false, fn: t => ({ b: { r: [0, 0, Math.PI * t], t: [0, .06 * sin(t * Math.PI), 0] } }) } }); }
rig('golem', [['b', null, [0, .32, 0]], ['h', 'b', [0, .62, .02]], ['al', 'b', [.25, .56, 0]], ['ar', 'b', [-.25, .56, 0]], ['ll', null, [.11, .3, 0]], ['lr', null, [-.11, .3, 0]]], (g, b) => {
  const ic = p => p[1] > .4 ? [244, 250, 255] : p[1] < -.3 ? [138, 172, 206] : [190, 216, 236];
  b('b'); g.ball(0, .46, 0, .26, .23, .2, ic, { sub: 1, jit: .07, seed: 3 }); g.ball(0, .3, 0, .17, .12, .15, ic, { sub: 1, jit: .06, seed: 5 }); g.ball(0, .46, .16, .06, .07, .05, '#6ad8ff', { sub: 0, f: GLOW }); for (const [x, z, a] of [[.14, -.12, -.3], [-.12, -.13, .3], [0, -.17, 0]]) g.cyl(x, .6, z, .05, 0, .24, 5, '#9adcff', { rz: a, rx: -.5 });
  b('h'); g.ball(0, .7, .05, .12, .1, .11, ic, { sub: 1, jit: .05, seed: 7 }); for (const s of [-1, 1]) g.box(s * .05, .7, .155, .04, .028, .02, '#5ae0ff', { f: GLOW });
  for (const [n, s] of [['al', 1], ['ar', -1]]) { b(n); g.ball(s * .3, .55, 0, .1, .1, .1, ic, { sub: 1, jit: .06, seed: 9 }); g.box(s * .33, .3, 0, .11, .22, .11, '#a8c8e2', { tx: .8 }); g.ball(s * .34, .24, .02, .11, .1, .11, ic, { sub: 1, jit: .08, seed: 11 }); }
  for (const [n, s] of [['ll', 1], ['lr', -1]]) { b(n); g.box(s * .11, 0, .01, .15, .28, .17, '#a8c8e2', { tx: .85 }); g.box(s * .11, 0, .04, .17, .07, .2, '#e8f3fb'); } }, {
  idle: { n: 10, dur: 2.2, fn: t => ({ b: { t: [0, .012 * sin(t * TAU), 0] }, al: { r: [.06 * sin(t * TAU), 0, .05] }, ar: { r: [-.06 * sin(t * TAU), 0, -.05] } }) },
  walk: { n: 14, dur: 1.1, fn: t => { const a = t * TAU; return { b: { r: [.05, 0, .09 * sin(a)], t: [0, .02 * Math.abs(cos(a)), 0] }, ll: { r: [-.55 * sin(a), 0, 0] }, lr: { r: [.55 * sin(a), 0, 0] }, al: { r: [.5 * sin(a), 0, 0] }, ar: { r: [-.5 * sin(a), 0, 0] } }; } },
  attack: { n: 12, dur: .7, loop: false, fn: t => { const k = t < .45 ? -2.6 * (t / .45) : -2.6 + 3.2 * Math.min(1, (t - .45) / .2) - .6 * Math.max(0, (t - .65) / .35); return { b: { r: [t < .45 ? -.15 * t / .45 : .3 * sin(Math.min(1, (t - .45) / .3) * Math.PI), 0, 0] }, al: { r: [k, 0, 0] }, ar: { r: [k, 0, 0] } }; } },
  death: { n: 12, dur: .8, loop: false, fn: t => ({ b: { t: [0, -.3 * t * t, 0], r: [.5 * t, 0, 0] }, h: { t: [0, -.2 * t, .25 * t], r: [t * 2, 0, 0] }, al: { r: [0, 0, 1.2 * t], t: [.1 * t, -.1 * t, 0] }, ar: { r: [0, 0, -1.2 * t], t: [-.1 * t, -.1 * t, 0] } }) } });
rig('pumpkin', [['b', null, [0, .04, 0]], ['l', null, [.06, .08, 0]], ['r', null, [-.06, .08, 0]]], (g, b) => { b('b'); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; g.ball(cos(a) * .075, .17, sin(a) * .075, .085, .115, .085, i % 2 ? '#e8812a' : '#d86f1e', { sub: 1, smooth: 1 }); } g.cyl(0, .26, 0, .025, .015, .09, 5, '#5a7a30', { rz: .25 }); g.box(.05, .3, 0, .08, .01, .05, '#6a9a38', { rz: .3 }); for (const s of [-1, 1]) g.poly([[s * .055 - .025, .19, .163], [s * .055 + .025, .19, .163], [s * .055, .235, .155]], '#ffd24a', GLOW); g.poly([[-.06, .145, .163], [-.03, .115, .165], [.03, .115, .165], [.06, .145, .163], [0, .135, .168]], '#ffd24a', GLOW); b('l'); g.box(.06, 0, .01, .045, .08, .06, '#5a7a30'); b('r'); g.box(-.06, 0, .01, .045, .08, .06, '#5a7a30'); }, {
  idle: { n: 8, dur: 1.4, fn: t => ({ b: { s: [1, 1 + .03 * sin(t * TAU), 1], r: [0, 0, .05 * sin(t * TAU)] } }) }, walk: { n: 10, dur: .55, fn: t => ({ b: { t: [0, .06 * Math.abs(sin(t * TAU)), 0], r: [0, 0, .14 * sin(t * TAU)] }, l: { r: [.7 * sin(t * TAU), 0, 0] }, r: { r: [-.7 * sin(t * TAU), 0, 0] } }) } });
rig('mimic', [['b', null, [0, 0, 0]], ['j', 'b', [0, .52, .1]], ['l', null, [.12, .15, 0]], ['r', null, [-.12, .15, 0]]], (g, b) => { b('b'); g.cyl(0, .08, 0, .1, .07, .38, 6, WOODD); blob(g, 0, .74, 0, .36, 3); blob(g, .2, .58, .1, .22, 5); blob(g, -.2, .62, -.06, .23, 9); for (const s of [-1, 1]) g.poly([[s * .12 - .07, .8, .35], [s * .12 + .07, .8, .35], [s * .12 + (s > 0 ? .07 : -.07), .87, .32]], '#ffe27a', GLOW); b('j'); g.box(0, .56, .33, .26, .07, .06, '#3a0f0a'); for (let i = 0; i < 5; i++) g.cyl(-.1 + i * .05, .63, .36, .018, 0, .05, 4, '#fff3c0', { rx: Math.PI }); for (const [n, s] of [['l', 1], ['r', -1]]) { b(n); g.box(s * .12, 0, 0, .07, .2, .08, WOODD); g.box(s * .13, 0, .06, .1, .04, .14, WOODD); } }, {
  idle: { n: 8, dur: 1.6, fn: t => ({ b: { r: [0, 0, .03 * sin(t * TAU)] } }) }, walk: { n: 10, dur: .45, fn: t => ({ b: { t: [0, .06 * Math.abs(sin(t * TAU)), 0], r: [.1, 0, .12 * sin(t * TAU)] }, j: { r: [.25 * Math.abs(sin(t * TAU)), 0, 0] }, l: { r: [.9 * sin(t * TAU), 0, 0] }, r: { r: [-.9 * sin(t * TAU), 0, 0] } }) } });
rig('bird', [['b', null, [0, 0, 0]], ['l', 'b', [.03, .02, 0]], ['r', 'b', [-.03, .02, 0]]], (g, b) => { b('b'); g.ball(0, 0, 0, .045, .04, .13, [235, 235, 235], { sub: 0, f: TINT }); g.ball(0, .02, .13, .035, .035, .045, [255, 255, 255], { sub: 0, f: TINT }); g.cyl(0, .015, .165, .014, 0, .05, 4, '#e8a030', { rx: 1.57 }); for (const [n, s] of [['l', 1], ['r', -1]]) { b(n); const q = [[s * .03, .02, .06], [s * .26, .02, .01], [s * .27, .02, -.05], [s * .03, .02, -.07]]; g.poly(q, [225, 225, 225], TINT); g.poly(q.slice().reverse(), [170, 170, 170], TINT); } }, {
  idle: { n: 8, dur: .6, fn: t => ({ b: { t: [0, -.02 * sin(t * TAU), 0] }, l: { r: [0, 0, .75 * sin(t * TAU)] }, r: { r: [0, 0, -.75 * sin(t * TAU)] } }) } });

/* ---------- летуны: тело, голова, хвост, крылья из двух звеньев ---------- */
const two = two_;
function flyer(name, o, build) {
  const [wx, wy, wz] = o.w, m = o.mid, P = o.legs || [0, wy - .08, -.05];
  rig(name, [['b', null, [0, wy, 0]], ['h', 'b', o.h], ['t', 'b', o.t], ['l', 'b', [wx, wy, wz]], ['L', 'l', [m, wy, wz]], ['r', 'b', [-wx, wy, wz]], ['R', 'r', [-m, wy, wz]], ['g', 'b', P]], build, (() => {
    const A = o.amp || .7, D = o.dur || .5, fl = (t, a) => { const u = t * TAU, w = a * sin(u) + (o.up || .1), v = a * .9 * sin(u - .9); return { l: { r: [0, 0, w] }, L: { r: [0, 0, v] }, r: { r: [0, 0, -w] }, R: { r: [0, 0, -v] } }; };
    return {
      idle: { n: 12, dur: D * 1.15, fn: t => Object.assign(fl(t, A * .85), { b: { t: [0, -.035 * sin(t * TAU), 0], r: [-(o.rear || .15), 0, 0] }, h: { r: [o.rear || .15, .12 * sin(t * TAU), 0] }, t: { r: [.15 * sin(t * TAU), 0, 0] }, g: { r: [.25, 0, 0] } }) },
      walk: { n: 12, dur: D, fn: t => Object.assign(fl(t, A), { b: { t: [0, -.03 * sin(t * TAU), 0], r: [.08, 0, 0] }, t: { r: [.12 * sin(t * TAU - 1), 0, 0] }, g: { r: [.7, 0, 0] } }) },
      attack: { n: 12, dur: .55, loop: false, fn: t => { const k = sin(t * Math.PI), w = 1.1 * cos(t * TAU) * (1 - t * .5); return { b: { t: [0, -(o.dive || .25) * k, .22 * k], r: [.55 * k * (t < .5 ? 1 : .3), 0, 0] }, h: { r: [-.5 * k, 0, 0] }, l: { r: [0, 0, w] }, L: { r: [0, 0, w * .4] }, r: { r: [0, 0, -w] }, R: { r: [0, 0, -w * .4] }, g: { r: [-1.1 * k, 0, 0] }, t: { r: [-.3 * k, 0, 0] } }; } },
      death: { n: 12, dur: .7, loop: false, fn: t => ({ b: { r: [.3 * t, 0, 1.2 * t] }, l: { r: [0, 0, 1.2 * t] }, L: { r: [0, 0, .8 * t] }, r: { r: [0, 0, -.5 * t] }, R: { r: [0, 0, .5 * t] }, g: { r: [.5 * t, 0, 0] } }) }
    };
  })());
}
flyer('bat', { w: [.06, .2, 0], mid: .24, h: [0, .22, .08], t: [0, .18, -.1], amp: .85, dur: .34, dive: .3 }, (g, b) => {
  b('b'); g.ball(0, .19, 0, .085, .09, .11, p => p[1] < -.35 || p[2] > .6 ? [150, 110, 140] : [104, 72, 124], { sub: 1 });
  b('h'); g.ball(0, .24, .12, .07, .065, .065, '#7a5592', { sub: 1 }); for (const s of [-1, 1]) { g.cyl(s * .045, .28, .11, .032, 0, .12, 4, '#7a5592', { rz: -s * .35 }); g.box(s * .03, .245, .178, .028, .026, .014, '#ff4a4a', { f: GLOW }); g.cyl(s * .02, .215, .18, .009, 0, .035, 4, '#fff6e0', { rx: Math.PI }); }
  b('g'); for (const s of [-1, 1]) g.box(s * .03, .07, -.02, .016, .05, .02, '#5a3f6c');
  for (const [i, o, s] of [['l', 'L', 1], ['r', 'R', -1]]) { b(i); two(g, [[s * .05, .21, .06], [s * .25, .23, .08], [s * .25, .2, -.07], [s * .15, .2, -.05], [s * .05, .19, -.1]], '#b45a92', '#8c4474'); g.box(s * .15, .215, .07, .2, .018, .018, '#5a3f6c'); b(o); two(g, [[s * .24, .23, .08], [s * .48, .21, -.02], [s * .4, .2, -.05], [s * .37, .2, -.13], [s * .3, .2, -.06], [s * .24, .2, -.1]], '#b45a92', '#8c4474'); }
});
flyer('garg', { w: [.09, .46, -.06], mid: .32, h: [0, .5, .06], t: [0, .22, -.08], legs: [0, .24, 0], amp: .6, dur: .62, rear: .05, dive: .35 }, (g, b) => {
  const st = p => p[1] > .4 ? [156, 160, 172] : p[1] < -.4 ? [92, 94, 110] : [124, 128, 142];
  b('b'); g.ball(0, .38, 0, .15, .16, .12, st, { sub: 1, jit: .05, seed: 3 }); g.ball(0, .25, 0, .1, .09, .09, st, { sub: 1, jit: .04, seed: 5 }); for (let i = 0; i < 3; i++) g.box(-.05 + i * .05, .33 + (i % 2) * .05, .115, .015, .07, .01, '#ff8a3a', { f: GLOW, rz: i - 1 });
  for (const s of [-1, 1]) { g.ball(s * .17, .42, .02, .065, .06, .065, st, { sub: 1 }); g.box(s * .19, .2, .05, .065, .2, .07, '#83879a', { tx: .85 }); for (let i = 0; i < 3; i++) g.cyl(s * .19 + (i - 1) * .022, .21, .08, .012, 0, .07, 4, '#e6dcc6', { rx: 2.6 }); }
  b('h'); g.ball(0, .57, .05, .09, .085, .085, st, { sub: 1, seed: 7, jit: .04 }); g.box(0, .5, .12, .09, .045, .06, '#7a7e90'); for (const s of [-1, 1]) { g.cyl(s * .06, .62, .02, .028, .02, .08, 5, '#4b4d5c', { rz: -s * .7 }); g.cyl(s * .115, .675, .02, .02, 0, .1, 5, '#4b4d5c', { rz: s * .2 }); g.box(s * .035, .575, .13, .035, .022, .014, '#ffb03a', { f: GLOW }); }
  b('t'); g.cyl(0, .24, -.06, .04, .02, .28, 5, '#6e7284', { rx: -2 }); g.cyl(0, .115, -.33, .045, 0, .1, 4, '#4b4d5c', { rx: -2 });
  b('g'); for (const s of [-1, 1]) { g.box(s * .07, .09, .02, .07, .17, .08, '#83879a', { tx: 1.15 }); g.box(s * .07, .05, .05, .08, .05, .12, '#5c6072'); }
  for (const [i, o, s] of [['l', 'L', 1], ['r', 'R', -1]]) { b(i); two(g, [[s * .08, .48, -.07], [s * .34, .64, -.08], [s * .34, .34, -.1], [s * .2, .36, -.1], [s * .08, .28, -.1]], '#6c5f7a', '#594e66'); g.box(s * .2, .545, -.075, .3, .035, .035, '#8d91a4', { rz: s * .55 }); b(o); two(g, [[s * .33, .64, -.08], [s * .68, .52, -.08], [s * .6, .4, -.1], [s * .54, .42, -.1], [s * .46, .3, -.1], [s * .33, .34, -.1]], '#6c5f7a', '#594e66'); g.box(s * .5, .565, -.075, .36, .03, .03, '#8d91a4', { rz: -s * .33 }); }
});
flyer('wyv', { w: [.1, .4, .06], mid: .52, h: [0, .46, .3], t: [0, .36, -.28], legs: [0, .28, -.1], amp: .55, dur: .95, rear: .12, dive: .3 }, (g, b) => {
  const c = p => p[1] < -.35 ? [250, 236, 205] : [205, 205, 205], T = { f: TINT, sub: 1 };
  b('b'); g.ball(0, .36, 0, .15, .14, .32, p => p[1] > .3 ? [170, 170, 170] : [225, 225, 225], T); g.ball(0, .3, .03, .11, .1, .24, '#f0dcae', { sub: 1 }); g.ball(0, .45, .26, .085, .09, .13, [205, 205, 205], T); for (let i = 0; i < 5; i++) g.cyl(0, .47 + (i > 2 ? .03 : 0), -.2 + i * .1, .03, 0, .09, 4, '#f3e2bc', { rx: -.4 });
  b('h'); g.ball(0, .56, .37, .06, .08, .07, [205, 205, 205], T); g.ball(0, .64, .46, .085, .075, .1, [215, 215, 215], T); g.box(0, .6, .58, .1, .055, .14, [225, 225, 225], { f: TINT, tx: .8 }); g.box(0, .565, .56, .08, .025, .14, '#f0dcae'); for (const s of [-1, 1]) { g.cyl(s * .05, .69, .4, .024, 0, .16, 5, '#f3e2bc', { rx: -1, rz: -s * .3 }); g.box(s * .068, .655, .52, .02, .03, .04, '#ffd23f', { f: GLOW }); g.cyl(s * .03, .6, .635, .01, 0, .04, 4, '#ffffff', { rx: Math.PI }); }
  b('t'); g.cyl(0, .36, -.24, .085, .05, .3, 6, [205, 205, 205], { rx: -1.75, f: TINT }); g.cyl(0, .305, -.52, .05, .02, .3, 6, [190, 190, 190], { rx: -1.6, f: TINT }); two(g, [[0, .3, -.78], [.09, .3, -.88], [0, .3, -.98], [-.09, .3, -.88]], '#f3e2bc', '#cdb98c');
  b('g'); for (const s of [-1, 1]) { g.box(s * .09, .16, -.1, .06, .16, .08, [180, 180, 180], { f: TINT, tx: 1.3 }); for (let i = 0; i < 3; i++) g.cyl(s * .09 + (i - 1) * .022, .17, -.07, .012, 0, .07, 4, '#f3e2bc', { rx: 2.5 }); }
  for (const [i, o, s] of [['l', 'L', 1], ['r', 'R', -1]]) { b(i); two(g, [[s * .08, .43, .14], [s * .54, .52, .16], [s * .54, .4, -.22], [s * .32, .4, -.16], [s * .1, .38, -.2]], [250, 250, 250], [205, 205, 205], TINT); g.box(s * .31, .455, .15, .48, .045, .045, [165, 165, 165], { f: TINT, rz: s * .19 }); b(o); two(g, [[s * .53, .52, .16], [s * 1.02, .44, -.02], [s * .9, .42, -.08], [s * .84, .41, -.26], [s * .7, .4, -.16], [s * .53, .4, -.22]], [250, 250, 250], [205, 205, 205], TINT); g.box(s * .78, .455, .07, .52, .035, .035, [165, 165, 165], { f: TINT, rz: -s * .16, ry: s * .34 }); g.cyl(s * .53, .53, .17, .025, 0, .09, 4, '#f3e2bc'); }
});
const feather = (g, s, x0, x1, y, z0, z1, n, c, c2) => { for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1.25) / n, z = z1 + .03 * (i % 2); two(g, [[s * a, y, z0], [s * b, y, z0 - .01], [s * (b + .005), y - .01, z + .02], [s * (a + b) / 2, y - .01, z], [s * a, y - .01, z + .02]], i % 2 ? c : c2, c2); } };
flyer('hawk', { w: [.045, .2, .03], mid: .2, h: [0, .23, .12], t: [0, .19, -.12], legs: [0, .15, -.04], amp: .75, dur: .42, dive: .35 }, (g, b) => {
  b('b'); g.ball(0, .19, 0, .065, .065, .15, p => p[1] < -.2 ? [240, 224, 196] : [150, 96, 54], { sub: 1 });
  b('h'); g.ball(0, .235, .16, .05, .05, .055, '#fbf3e2', { sub: 1 }); g.cyl(0, .225, .2, .02, 0, .055, 4, '#f2b233', { rx: 1.9 }); for (const s of [-1, 1]) g.box(s * .04, .245, .185, .012, .018, .018, EYE);
  b('t'); for (const s of [-1, 0, 1]) two(g, [[s * .02 - .025, .19, -.1], [s * .02 + .025, .19, -.1], [s * .06 + .03, .18, -.29], [s * .06 - .03, .18, -.29]], '#7a4c2a', '#e8d4b0');
  b('g'); for (const s of [-1, 1]) { g.box(s * .025, .1, -.03, .014, .05, .014, '#f2b233'); g.box(s * .025, .095, -.015, .03, .012, .045, '#f2b233'); }
  for (const [i, o, s] of [['l', 'L', 1], ['r', 'R', -1]]) { b(i); two(g, [[s * .04, .21, .08], [s * .21, .215, .1], [s * .21, .205, 0], [s * .04, .2, -.01]], '#9a6236', '#e8d4b0'); feather(g, s, .04, .2, .203, .01, -.1, 3, '#7a4c2a', '#8a5830'); b(o); two(g, [[s * .2, .215, .1], [s * .4, .21, .03], [s * .36, .205, -.03], [s * .2, .205, 0]], '#8a5830', '#e8d4b0'); feather(g, s, .2, .41, .203, -.0, -.12, 4, '#4e3220', '#6a4226'); }
});
flyer('griff', { w: [.1, .4, .06], mid: .4, h: [0, .46, .24], t: [0, .36, -.26], legs: [0, .3, -.18], amp: .6, dur: .72, rear: .18, dive: .3 }, (g, b) => {
  b('b'); g.ball(0, .36, -.08, .12, .12, .24, p => p[1] < -.4 ? [240, 214, 160] : [206, 150, 76], { sub: 1 }); g.ball(0, .4, .13, .125, .135, .15, '#f6ead0', { sub: 1, jit: .05, seed: 4 }); g.box(0, .455, -.08, .25, .03, .2, '#3f6fc0', { tx: .9 }); g.box(0, .48, -.08, .13, .035, .13, '#7a4a2c', { tx: .85 }); for (const s of [-1, 1]) { g.box(s * .125, .33, -.08, .015, .13, .17, '#3f6fc0'); g.box(s * .127, .33, -.08, .016, .022, .175, GOLD); g.box(s * .07, .2, .2, .045, .14, .05, '#f2b233', { rx: -.4 }); g.box(s * .07, .17, .2, .065, .03, .09, '#d8962a'); }
  b('h'); g.ball(0, .52, .27, .085, .1, .09, '#fdf6e6', { sub: 1, jit: .05, seed: 6 }); g.ball(0, .6, .33, .075, .07, .08, '#fdf6e6', { sub: 1 }); g.cyl(0, .6, .39, .035, .02, .07, 5, '#f2b233', { rx: 1.7 }); g.cyl(0, .592, .455, .02, 0, .05, 5, '#d8962a', { rx: 2.4 }); for (const s of [-1, 1]) { g.box(s * .06, .62, .37, .015, .026, .03, EYE); g.cyl(s * .045, .65, .3, .022, 0, .085, 4, '#e0b070', { rx: -.4, rz: -s * .3 }); }
  b('t'); g.cyl(0, .38, -.28, .018, .014, .26, 5, '#c58d46', { rx: -1.9 }); g.ball(0, .29, -.55, .04, .045, .07, '#8a4f24', { sub: 0 });
  b('g'); for (const s of [-1, 1]) { g.box(s * .08, .15, -.22, .07, .2, .09, '#c58d46', { tx: 1.25 }); g.box(s * .08, .13, -.19, .075, .04, .12, '#e8c48a'); }
  for (const [i, o, s] of [['l', 'L', 1], ['r', 'R', -1]]) { b(i); two(g, [[s * .09, .43, .16], [s * .41, .48, .2], [s * .41, .46, .02], [s * .09, .42, 0]], '#fff6e2', '#e6d3ac'); g.box(s * .25, .445, .175, .34, .04, .04, '#e0b070', { rz: s * .15 }); feather(g, s, .1, .4, .44, .03, -.17, 4, '#e8c48a', '#d6a860'); b(o); two(g, [[s * .4, .48, .2], [s * .8, .45, .06], [s * .72, .44, -.02], [s * .4, .46, .02]], '#fff6e2', '#e6d3ac'); feather(g, s, .4, .82, .445, .01, -.22, 5, '#b9803c', '#d6a860'); }
});
/* демонические облики летунов: те же кости и движения, другой окрас, рога и горящие глаза */
const rigSkins = {};
function rigSkin(name, base, col, build) {
  const g = new Geo(), bones = rigs[base].bones; g.v = rigs[base].geo.v.map(v => { const q = { ...v }, c = col(q); if (c) q.c = c; return q; }); g.i = rigs[base].geo.i.slice();
  build(g, n => { g.bone = bones.findIndex(b => b[0] === n); }); rigSkins[name] = { geo: g, rig: base };
}
const lumc = c => .3 * c[0] + .59 * c[1] + .11 * c[2], ramp3 = (a, b) => v => { const k = lumc(v.c) / 255; return a.map((x, i) => Math.round(x + (b[i] - x) * k)); };
const hornsAt = (g, x, y, z, k) => { for (const s of [-1, 1]) { g.cyl(s * x, y, z, .022 * k, .016 * k, .07 * k, 5, '#d9cbb4', { rz: -s * .9 }); g.cyl(s * (x + .055 * k), y + .043 * k, z, .016 * k, 0, .09 * k, 5, '#fff1d6', { rz: s * .15, rx: -.2 }); } };
rigSkin('dhawk', 'hawk', ramp3([34, 14, 48], [150, 70, 190]), (g, b) => {
  b('h'); hornsAt(g, .025, .27, .15, .95); for (const s of [-1, 1]) g.box(s * .043, .248, .185, .016, .024, .024, '#ff3b5c', { f: GLOW });
  b('b'); for (let i = 0; i < 3; i++) g.cyl(0, .235 - i * .008, .06 - i * .07, .014, 0, .06, 4, '#ff5a78', { rx: -.5, f: GLOW });
  for (const [o, s] of [['L', 1], ['R', -1]]) { b(o); g.cyl(s * .21, .215, .1, .014, 0, .075, 4, '#fff1d6', { rx: .9 }); g.box(s * .3, .216, .07, .2, .012, .016, '#c44dff', { ry: s * .34, f: GLOW }); }
});
rigSkin('dgriff', 'griff', v => { const c = v.c; return c[2] > c[0] + 40 ? [150, 24, 48] : ramp3([30, 14, 44], [140, 78, 176])(v); }, (g, b) => {
  b('h'); hornsAt(g, .05, .655, .28, 1.7); for (const s of [-1, 1]) g.box(s * .063, .622, .372, .02, .034, .036, '#ff3b5c', { f: GLOW });
  b('b'); for (let i = 0; i < 4; i++) g.cyl(0, .5 - i * .005, .2 - i * .04 - (i > 1 ? .2 : 0), .022, 0, .11, 4, '#ff5a78', { rx: -.5, f: GLOW });
  b('t'); g.cyl(0, .29, -.58, .04, 0, .13, 4, '#ff5a78', { rx: -1.8, f: GLOW });
  for (const [o, s] of [['L', 1], ['R', -1]]) { b(o); g.cyl(s * .41, .48, .2, .028, 0, .13, 4, '#fff1d6', { rx: .9 }); g.box(s * .6, .472, .135, .4, .022, .026, '#c44dff', { ry: s * .34, f: GLOW }); }
});
rigSkin('dwyv', 'wyv', v => v.f === TINT || v.f === GLOW ? null : ramp3([60, 20, 50], [255, 120, 150])(v), (g, b) => {
  b('h'); hornsAt(g, .06, .69, .42, 2); for (const s of [-1, 1]) g.box(s * .07, .655, .52, .026, .038, .05, '#ff3b5c', { f: GLOW });
  b('b'); for (let i = 0; i < 5; i++) g.cyl(0, .47 + (i > 2 ? .03 : 0), -.2 + i * .1, .038, 0, .14, 4, '#ff5a78', { rx: -.4, f: GLOW }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.box(s * .146, .35 + i * .015, -.1 + i * .1, .012, .09, .018, '#c44dff', { rx: .4, f: GLOW });
  for (const [o, s] of [['L', 1], ['R', -1]]) { b(o); g.cyl(s * .53, .53, .17, .035, 0, .17, 4, '#fff1d6', { rx: .5 }); }
});
/* ---------- чудеса: небесный кит, тарелка, воздушный шар, фонарик, рыбка ---------- */
rig('whale', [['b', null, [0, .5, 0]], ['t', 'b', [0, .5, -.7]], ['u', 't', [0, .5, -1.2]], ['l', 'b', [.36, .4, .3]], ['r', 'b', [-.36, .4, .3]]], (g, b) => {
  const skin = p => p[1] < -.25 ? [206, 226, 236] : p[1] < -.05 ? [120, 156, 190] : [58, 92, 142];
  b('b'); g.ball(0, .5, 0, .42, .37, 1, skin, { sub: 2, smooth: 1, fn: q => { const k = q[2] < 0 ? 1 + q[2] * .62 : 1 - q[2] * .12; return [q[0] * k, q[1] * k + (q[2] < 0 ? -q[2] * .06 : 0), q[2]]; } });
  for (const s of [-1, 1]) { g.ball(s * .365, .43, .52, .035, .045, .045, '#ffffff', { sub: 1 }); g.ball(s * .39, .43, .54, .02, .028, .028, EYE, { sub: 1 }); g.box(s * .3, .34, .72, .02, .015, .3, '#33527e', { ry: -s * .55 }); }
  const r = mulberry(11); for (let i = 0; i < 26; i++) { const a = (r() - .5) * 1.7, z = -.6 + r() * 1.3, k = (z < 0 ? 1 + z * .62 : 1 - z * .12) * Math.sqrt(Math.max(.05, 1 - z * z)), w = .014 + r() * .016; g.ball(sin(a) * .42 * k, .5 + cos(a) * .37 * k + (z < 0 ? -z * .06 : 0), z, w, w, w, '#bfe9ff', { sub: 0, f: GLOW }); }
  b('t'); g.ball(0, .54, -.95, .14, .12, .36, skin, { sub: 1, smooth: 1 });
  b('u'); for (const s of [-1, 1]) g.ball(s * .24, .55, -1.32, .28, .03, .13, '#4a78b0', { sub: 1, fn: q => [q[0], q[1], q[2] - Math.abs(q[0]) * .35] });
  b('l'); g.ball(.6, .34, .2, .3, .03, .12, '#4a78b0', { sub: 1, fn: q => [q[0], q[1], q[2] - (q[0] + .3) * .3] });
  b('r'); g.ball(-.6, .34, .2, .3, .03, .12, '#4a78b0', { sub: 1, fn: q => [q[0], q[1], q[2] - (.3 - q[0]) * .3] });
}, { walk: { n: 20, dur: 3.6, fn: t => { const a = t * TAU; return { b: { t: [0, .05 * sin(a), 0], r: [.07 * cos(a), 0, .04 * sin(a)] }, t: { r: [.24 * sin(a), 0, 0] }, u: { r: [.38 * sin(a - .8), 0, 0] }, l: { r: [0, 0, -.12 + .3 * sin(a)] }, r: { r: [0, 0, .12 - .3 * sin(a)] } }; } } });
def('saucer', g => {
  g.cyl(0, -.1, 0, .28, .8, .14, 16, '#7f8ea3', { bottom: 1 }); g.cyl(0, .04, 0, .8, .34, .16, 16, '#c3cede'); g.ball(0, .2, 0, .32, .27, .32, '#8ff0e0', { sub: 2, smooth: 1, f: GLOW }); g.cyl(0, -.13, 0, .2, .24, .05, 12, '#b6ffdc', { f: GLOW, bottom: 1 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.ball(Math.cos(a) * .72, .05, Math.sin(a) * .72, .055, .045, .055, i % 2 ? '#ffd24a' : '#ff7ac8', { sub: 1, f: GLOW }); }
});
def('aerostat', g => {
  const C = [[226, 74, 62], [248, 236, 208], [242, 176, 58], [248, 236, 208]];
  g.ball(0, 1.55, 0, .72, .8, .72, p => C[Math.floor((Math.atan2(p[2], p[0]) + 3.1416) / .7854) % 4], { sub: 2, fn: q => { const k = q[1] < 0 ? 1 + q[1] * .55 : 1; return [q[0] * k, q[1], q[2] * k]; } });
  g.cyl(0, .72, 0, .2, .26, .08, 10, '#8a4a34'); g.cyl(0, .56, 0, .05, 0, .16, 6, '#ffc45a', { f: GLOW });
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(x * .15, .24, z * .15, .018, .52, .018, WOODD);
  g.box(0, 0, 0, .36, .26, .36, WOOD2, { tx: 1.12, nobottom: 0 }); g.box(0, .24, 0, .44, .04, .44, WOOD);
  g.ball(0, .4, 0, .075, .08, .075, '#f0c49a', { sub: 1 }); g.box(0, .24, 0, .15, .1, .11, '#3f7fc0'); g.cyl(0, .45, 0, .12, .1, .02, 8, '#5a3a28'); g.cyl(0, .46, 0, .07, .06, .07, 8, '#5a3a28');
});
def('skylamp', g => { g.cyl(0, 0, 0, .1, .15, .26, 8, '#ffb45a', { f: GLOW, bottom: 1 }); g.cyl(0, .26, 0, .15, .05, .07, 8, '#ffdc96', { f: GLOW }); g.cyl(0, -.015, 0, .105, .105, .025, 8, '#8a4a2a'); });
def('skyfish', g => { g.ball(0, .08, 0, .05, .08, .17, p => p[1] < -.2 ? [236, 240, 244] : [92, 160, 206], { sub: 1 }); two_(g, [[0, .08, -.13], [0, .19, -.27], [0, .08, -.22], [0, -.02, -.27]], '#3f86b8', '#3f86b8', 0); for (const s of [-1, 1]) g.box(s * .045, .1, .1, .015, .025, .025, '#1c1a1e'); });
/* ---------- колокол, уровни 2–5: звонница, башня, золотой купол, сердце рассвета ---------- */
const WH = '#e9e4d6', WHD = '#c9c2b0', GOLDD = '#c98f22', TR = [225, 225, 225], TR2 = [255, 255, 255];
const ring8 = (g, r, y, fn) => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .3927; fn(Math.cos(a) * r, y, Math.sin(a) * r, a, i); } };
const torch = (g, x, y, z) => { g.box(x, y, z, .035, .12, .035, WOODD); g.box(x, y + .11, z, .075, .09, .075, '#ffd98a', { f: WINDOW }); };
def('bell2', g => {
  g.cyl(0, 0, 0, .52, .5, .12, 8, STONED, { ph: .39, top: STONE }); g.cyl(0, .12, 0, .45, .42, .1, 8, STONE, { ph: .39, top: STONE2 });
  for (const x of [-.27, .27]) for (const z of [-.27, .27]) { g.box(x, .2, z, .19, .14, .19, STONED, { tx: .85 }); g.box(x, .32, z, .14, .86, .14, STONE, { tx: .92, top: STONE2 }); g.box(x, 1.16, z, .19, .08, .19, STONE2); }
  for (const s of [-.27, .27]) { g.box(0, 1.22, s, .74, .11, .13, STONE2); g.box(s, 1.22, 0, .13, .11, .74, STONE2); g.box(-.17, 1.06, s, .06, .22, .1, STONE, { rz: -.75 }); g.box(.17, 1.06, s, .06, .22, .1, STONE, { rz: .75 }); }
  g.box(0, 1.24, 0, .09, .09, .5, WOODD); g.cyl(0, 1.32, 0, .62, .6, .05, 4, WOODD, { ph: .785, bottom: 1 }); g.cyl(0, 1.36, 0, .59, .3, .26, 4, TR, { ph: .785, f: TINT }); g.cyl(0, 1.62, 0, .24, .24, .1, 4, WOOD, { ph: .785 }); g.cyl(0, 1.7, 0, .34, 0, .34, 4, TR2, { ph: .785, f: TINT }); g.ball(0, 2.06, 0, .05, .07, .05, GOLD, { sub: 0 });
  for (const s of [-1, 1]) torch(g, s * .4, .5, .4);
});
def('bell3', g => {
  g.cyl(0, 0, 0, .66, .62, .14, 4, STONED, { ph: .785, top: STONE }); g.box(0, .12, 0, .72, .84, .72, STONE, { tx: .9, top: STONE2 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) { g.box(x * .36, .1, z * .36, .16, .72, .16, STONED, { tx: .7 }); g.box(x * .26, 1.02, z * .26, .11, .62, .11, STONE2, { tx: .95 }); }
  g.box(0, .12, .35, .2, .34, .06, WOODD); g.box(0, .44, .34, .26, .06, .09, STONE2); for (const s of [-1, 1]) { g.box(s * .2, .62, .335, .07, .16, .04, '#ffd98a', { f: WINDOW }); g.box(s * .345, .55, 0, .04, .2, .09, '#ffd98a', { f: WINDOW }); }
  g.box(0, .94, 0, .8, .09, .8, STONE2); g.box(0, 1.6, 0, .74, .09, .74, STONE2); g.box(0, 1.56, 0, .08, .08, .5, WOODD);
  g.cyl(0, 1.68, 0, .6, .22, .4, 4, TR, { ph: .785, f: TINT, bottom: 1 }); g.cyl(0, 2.08, 0, .22, 0, .42, 4, TR2, { ph: .785, f: TINT }); g.ball(0, 2.52, 0, .055, .075, .055, GOLD, { sub: 0 });
  for (const s of [-1, 1]) { g.box(s * .43, .44, .2, .02, .46, .16, TR, { f: TINT }); g.box(s * .43, .9, .2, .04, .03, .2, GOLD); torch(g, s * .3, .3, .42); }
});
const bell45 = (g, h, top) => {
  g.cyl(0, 0, 0, .54, .52, .1, 8, WHD, { ph: .39, top: WH }); g.cyl(0, .1, 0, .47, .45, .08, 8, GOLD, { ph: .39, top: WH }); g.cyl(0, .16, 0, .39, .34, h - .16, 8, WH, { ph: .39, top: WHD });
  ring8(g, .355, .34, (x, y, z, a, i) => { if (i % 2) g.box(x, y, z, .1, .24, .1, '#ffd98a', { f: WINDOW, ry: -a }); }); g.cyl(0, h * .72, 0, .375, .37, .05, 8, GOLD, { ph: .39 });
  g.box(0, .12, .36, .2, .3, .08, GOLDD); g.box(0, .14, .385, .13, .24, .06, WOODD);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { g.cyl(x * .36, 0, z * .36, .11, .09, h * .82, 6, WHD, { top: WH }); g.ball(x * .36, h * .82, z * .36, .11, .1, .11, GOLD, { sub: 1 }); g.cyl(x * .36, h * .82 + .08, z * .36, .018, 0, .16, 4, GOLD); }
  g.cyl(0, h, 0, .43, .43, .07, 8, GOLD, { ph: .39, top: WH }); ring8(g, .33, h + .06, (x, y, z) => g.cyl(x, y, z, .035, .032, .56, 5, WH)); g.cyl(0, h + .6, 0, .42, .44, .08, 8, GOLD, { ph: .39, bottom: 1 });
  g.ball(0, h + .68, 0, .4, .42, .4, p => (Math.floor((Math.atan2(p[2], p[0]) + 3.1416) / .3927) % 2 ? [246, 194, 66] : [255, 218, 110]), { sub: 2, fn: q => [q[0], Math.max(q[1], 0), q[2]] }); top(g, h + 1.08);
};
def('bell4', g => bell45(g, 1.0, (g, y) => { g.cyl(0, y, 0, .07, .05, .08, 8, GOLDD); g.cyl(0, y + .07, 0, .035, 0, .34, 6, GOLD); g.ball(0, y + .16, 0, .055, .055, .055, '#fff0b8', { sub: 1, f: GLOW }); }));
def('bell5', g => { bell45(g, 1.3, (g, y) => { g.cyl(0, y, 0, .1, .06, .1, 8, GOLDD); }); ring8(g, .395, .62, (x, y, z, a, i) => { if (!(i % 2)) g.box(x * .95, y, z * .95, .05, .3, .05, '#7fe9ff', { f: GLOW, ry: -a }); }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.box(s * (.46 + i * .035), .95 + i * .13, -.1 - i * .03, .05, .34 - i * .04, .16, i % 2 ? '#fff3cf' : WH, { rz: -s * (.35 + i * .12) }); });
def('flagpole', g => { g.cyl(0, 0, 0, .085, .06, .07, 6, STONED, { top: STONE2 }); g.cyl(0, .05, 0, .024, .018, 1.9, 6, WOODD); g.cyl(0, .5, 0, .03, .03, .03, 6, GOLD); g.ball(0, 1.98, 0, .042, .055, .042, GOLD, { sub: 1 }); });
def('ruin', g => {
  const r = mulberry(23), CH = '#3a2f2b', CH2 = '#54443c'; g.box(0, 0, 0, 1.78, .06, 1.62, STONED, { tx: .98, top: '#7d8488' });
  for (const [x, z, w, d, h] of [[-.78, -.3, .15, .9, .62], [-.78, .42, .15, .34, .3], [-.35, -.70, .72, .15, .78], [.22, -.70, .3, .15, .42], [.78, -.1, .15, .5, .36], [.5, .72, .5, .14, .2]]) { g.box(x, .05, z, w, h, d, r() > .5 ? STONE : '#7f898e', { tx: .92, tz: .94, top: STONE2 }); g.box(x + (r() - .5) * .1, .05 + h, z + (r() - .5) * .1, w * .5, .1, d * .5, STONE2, { ry: r() }); }
  g.box(-.42, .10, -.18, .07, 1.0, .07, CH, { rz: .75, rx: .2 }); g.box(.30, .08, -.42, .07, .95, .07, CH2, { rz: -.95 }); g.box(.1, .07, .55, .9, .07, .07, CH, { ry: .4 }); g.box(-.62, .5, -.62, .06, .5, .06, CH, { rx: .5 });
  g.poly([[-.55, .82, -.66], [-.05, .60, -.60], [-.12, .16, -.02], [-.60, .22, -.08]], [205, 205, 205], TINT); g.poly([[-.60, .22, -.08], [-.12, .16, -.02], [-.05, .60, -.60], [-.55, .82, -.66]], [150, 150, 150], TINT);
  for (let i = 0; i < 13; i++) { const a = r() * 6.283, q = .45 + r() * .45, s = .06 + r() * .1; g.box(Math.cos(a) * q, .05, Math.sin(a) * q * .9, s * 1.3, s, s, r() > .5 ? STONE : STONED, { ry: r() * 3, tx: .8 }); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; g.box(Math.cos(a) * .22, .05, .12 + Math.sin(a) * .2, .12, .09, .1, STONED, { ry: -a, tx: .85 }); } for (let i = 0; i < 4; i++) g.box((i - 1.5) * .05, .07, .12, .05, .05, .30, CH2, { ry: i * .8 });
  g.cyl(.52, .20, .28, .25, .16, .16, 9, '#a9822e', { rz: 1.15, bottom: 1 }); g.cyl(.40, .25, .28, .16, .09, .17, 9, '#8f6d27', { rz: 1.15 });
  for (const [x, z, k] of [[-.7, -.5, .13], [.74, .1, .11], [-.2, -.66, .1], [.62, .66, .1], [-.55, .62, .12]]) g.ball(x, .1 + k, z, k * 1.3, k * .7, k * 1.2, '#5d7f3f', { sub: 1, jit: .1, seed: 3 });
});
{
  const SK = p => p[1] > .45 ? [78, 104, 66] : p[1] < -.35 ? [150, 150, 104] : [98, 120, 76], SKN = '#5c7048', SKD = '#465837', BK = '#c9b27c', BKD = '#a58d5a';
  rig('turtle', [['n', null, [0, -.2, -.6]], ['h', 'n', [0, 1.05, -.1]], ['j', 'h', [0, 1.18, .45]], ['e', 'h', [0, 1.72, .92]]], (g, b) => {
    const r = mulberry(31); b('n'); g.ball(0, 1.25, -.02, .74, .55, .72, SK, { sub: 2 });
    b('h'); g.ball(0, 1.52, .42, 1.0, .74, 1.12, SK, { sub: 2, fn: q => [q[0] * (q[2] > 0 ? 1 - q[2] * .16 : 1), q[1] * (q[2] > 0 ? 1 - q[2] * .10 : 1), q[2]] });
    g.ball(0, 1.42, 1.32, .62, .42, .46, p => p[1] < -.3 ? [170, 146, 96] : [206, 184, 130], { sub: 2 }); g.cyl(0, 1.30, 1.68, .13, .02, .26, 5, BKD, { rx: 2.75 }); for (const s of [-1, 1]) { g.ball(s * .2, 1.58, 1.69, .05, .05, .04, '#4a4030', { sub: 0 }); g.ball(s * .70, 2.02, .78, .27, .12, .30, SKD, { sub: 1 }); }
    for (let i = 0; i < 12; i++) { const a = -1.2 + r() * 2.4, z = -.5 + r() * 1.1, k = Math.sqrt(Math.max(.05, 1 - (z / 1.12) ** 2)); g.cyl(sin(a) * .95 * k, 1.52 + cos(a) * .69 * k, .42 + z * .8, .13 + r() * .07, .06, .07, 6, r() > .5 ? SKD : '#8d9a6a', { rz: -a }); }
    for (const [x, z, h] of [[-.28, .1, .5], [.22, -.2, .62], [.05, .45, .38], [-.5, -.25, .42]]) { const y = 1.52 + .72 * Math.sqrt(Math.max(.1, 1 - x * x - ((z - .42) / 1.12) ** 2)); g.cyl(x, y - .04, z, .035, .025, .16, 5, '#6b4b34'); g.cyl(x, y + .08, z, .16, .03, h * .55, 6, '#4f8246'); g.cyl(x, y + .08 + h * .32, z, .115, 0, h * .5, 6, '#62994f'); } g.ball(-.05, 2.2, .05, .5, .10, .42, '#6f9a4a', { sub: 1 });
    for (const s of [-1, 1]) { g.ball(s * .72, 1.74, 1.02, .25, .28, .25, '#ffce5a', { sub: 2, f: GLOW }); g.ball(s * .78, 1.77, 1.17, .115, .21, .125, '#22180c', { sub: 1 }); g.ball(s * .80, 1.89, 1.26, .042, .048, .04, '#ffffff', { sub: 0, f: GLOW }); }
    b('j'); g.ball(0, 1.10, 1.02, .56, .17, .74, p => p[1] > .2 ? [150, 70, 70] : [186, 178, 128], { sub: 2 });
    b('e'); for (const s of [-1, 1]) g.ball(s * .73, 1.74, 1.03, .31, .33, .33, SKN, { sub: 2 });
  }, (() => { const op = .02, lid = k => ({ s: [k > .5 ? 1.02 : 1, Math.max(op, k), 1], t: [0, .20 * (1 - k), 0] }); return {
    idle: { n: 24, dur: 6, fn: t => ({ n: {}, h: { r: [-.62 + .05 * sin(t * TAU - .8), .16 * sin(t * TAU), .05 * sin(t * TAU)] }, j: { r: [.05 + .04 * sin(t * TAU), 0, 0] }, e: lid(t > .46 && t < .54 ? 1 : 0) }) },
    walk: { n: 24, dur: 6.16, fn: t => ({ n: {}, h: { r: [-.08 * sin(t * TAU * 2 - .6), .10 * sin(t * TAU), .06 * sin(t * TAU)] }, j: { r: [.04, 0, 0] }, e: lid(t > .7 && t < .77 ? 1 : 0) }) },
    blink: { n: 10, dur: .8, fn: t => ({ h: { r: [-.62 + .16 * sin(t * Math.PI), 0, 0] }, j: { r: [.2 * sin(t * Math.PI), 0, 0] }, e: lid(sin(t * Math.PI)) }) },
    sleep: { n: 16, dur: 7, fn: t => ({ n: { t: [0, -.05 + .03 * sin(t * TAU), 0] }, h: { r: [-.34, 0, 0] }, j: { r: [.02, 0, 0] }, e: lid(1) }) } }; })());
/* труба вдоль пути: [x,y,z,радиус]; ref — вектор вбок; col(i, угол) — цвет */
const loft = (g, path, n, ref, col, f = 0) => {
  const R = path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)]; let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...t); t = t.map(v => v / l); const u = [t[1] * ref[2] - t[2] * ref[1], t[2] * ref[0] - t[0] * ref[2], t[0] * ref[1] - t[1] * ref[0]], m = Math.hypot(...u) || 1, w = u.map(v => v / m); return Array.from({ length: n }, (_, k) => { const q = k / n * 6.2832, c = Math.cos(q) * p[3], d = Math.sin(q) * p[3]; return [p[0] + ref[0] * c + w[0] * d, p[1] + ref[1] * c + w[1] * d, p[2] + ref[2] * c + w[2] * d]; }); });
  for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < n; k++) { const q = (k + 1) % n, A = R[i][k], B = R[i][q], C = R[i + 1][q], D = R[i + 1][k], c = col(i, (k + .5) / n * 6.2832); g.poly([A, B, C], c, f); g.poly([A, C, D], c, f); }
};
const curve = (P, m) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < m; j++) { const t = j / m; o.push(b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); } } o.push(P[P.length - 1]); return o; };
def('turneck', g => {
  const p = curve([[0, -1.3, 2.7, 1.45], [0, -.62, 1.75, 1.28], [0, -.12, .75, 1.10], [0, .22, -.15, .96], [0, .72, -.42, .84], [0, 1.25, -.08, .73]], 5).map((q, i) => [q[0], q[1], q[2], q[3] * (i % 3 === 2 ? .955 : 1)]);
  loft(g, p, 16, [1, 0, 0], (i, a) => { const u = Math.sin(a), k = i % 3 === 2 ? .80 : 1, b = u > .35 ? [96, 118, 74] : u < -.45 ? [158, 156, 108] : [116, 132, 84]; return b.map(v => Math.round(v * k)); });
  const r = mulberry(12); for (let i = 0; i < 9; i++) { const q = p[3 + i * 2], s = (r() - .5) * 1.1; g.ball(q[0] + Math.sin(s) * q[3] * .95, q[1] + .25 + Math.cos(s) * q[3] * .35, q[2] + .45, .13, .06, .13, '#6f9a4a', { sub: 0 }); }
});
def('turcollar', g => {
  const p = []; for (let i = 0; i <= 12; i++) { const a = -.25 + i / 12 * 3.64; p.push([Math.cos(a) * 2.35, Math.sin(a) * 1.75 - 1.7, 2.35 + .25 * Math.sin(a), .40 + .10 * Math.abs(Math.sin(i * 1.57))]); }
  loft(g, p, 8, [0, 0, 1], (i, a) => i % 3 === 2 ? [104, 84, 54] : Math.sin(a) > .2 ? [150, 126, 84] : [126, 104, 68]);
  for (let i = 1; i < 12; i += 2) { const q = p[i]; g.ball(q[0], q[1] + .34, q[2], .42, .13, .34, i % 4 === 1 ? '#6f9a4a' : '#5b8242', { sub: 1 }); }
});
/* острова, мимо которых она идёт: лёд, пальмы, цветущие сады, красные скалы */
def('isl_ice', g => { const r = mulberry(3); for (let i = 0; i < 7; i++) { const a = i * 2.4, q = i ? .7 + r() * .9 : 0, h = i ? 1 + r() * 1.6 : 3.4; g.cyl(Math.cos(a) * q, -.4, Math.sin(a) * q, .85 - .06 * i, .10 + r() * .16, h, 5, i % 2 ? '#a9d3ec' : '#d3ecf8', { ph: r() * 3, rz: (r() - .5) * .3, top: '#f4fbff' }); } g.cyl(0, -.5, 0, 2.1, 1.7, .6, 7, '#b9dcf0', { top: '#eef8fd' }); });
def('isl_palm', g => { g.cyl(0, -.5, 0, 2.2, 1.5, .8, 9, '#d9bd84', { top: '#ecd8a4' }); g.ball(-.2, .32, .1, 1.1, .22, .9, '#79b04e', { sub: 1 });
  for (const [x, z, h, l] of [[-.5, .1, 2.3, .28], [.45, -.3, 1.8, -.35], [.2, .6, 1.3, .2]]) { let X = x, Y = .3; for (let i = 0; i < 4; i++) { g.cyl(X, Y, z, .10 - i * .012, .09 - i * .012, h / 4 + .03, 6, i % 2 ? '#9a7146' : '#ad8252', { rz: -l * i * .3 }); X += Math.sin(l * i * .3) * h / 4; Y += Math.cos(l * i * .3) * h / 4; } for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, c = Math.cos(a), d = Math.sin(a), q = [[X, Y + .05, z], [X + c * .55 - d * .14, Y + .16, z + d * .55 + c * .14], [X + c * 1.05, Y - .28, z + d * 1.05], [X + c * .55 + d * .14, Y + .16, z + d * .55 - c * .14]]; two(g, q, '#5fae46', '#4a8f38', 0); } g.ball(X + .08, Y - .06, z + .08, .09, .09, .09, '#7a4a2a', { sub: 0 }); } });
def('isl_bloom', g => { const r = mulberry(7); g.cyl(0, -.6, 0, 2.1, 1.6, .8, 8, '#8a7a62', { top: '#8fb75a' }); for (let i = 0; i < 5; i++) { const a = i * 1.26, q = i ? .95 : 0, x = Math.cos(a) * q, z = Math.sin(a) * q, h = i ? .9 : 1.5; g.cyl(x, .1, z, .11, .07, h, 6, '#6a4638', { rz: (r() - .5) * .3 }); for (let j = 0; j < 4; j++) g.ball(x + (r() - .5) * .7, h + .15 + r() * .5, z + (r() - .5) * .7, .42 + r() * .16, .30, .42, ['#f6b6cc', '#fbd3de', '#ee9dba', '#fff0f3'][j], { sub: 1 }); } });
def('isl_mesa', g => { const r = mulberry(9); g.cyl(0, -.5, 0, 2.2, 1.7, .7, 7, '#8f4a36', { top: '#a8603f' }); for (const [x, z, R, h] of [[-.4, 0, .85, 2.7], [.75, .35, .55, 1.6], [.4, -.7, .45, 2.1]]) { let y = .1; for (let i = 0; i < 5; i++) { const k = 1 - i * .05 + (i % 2) * .09; g.cyl(x, y, z, R * k, R * k * .97, h / 5 + .01, 7, ['#b5583a', '#d0764a', '#a44b34', '#dd9058', '#b9603e'][i], { ph: x, top: '#e0a066' }); y += h / 5; } } for (let i = 0; i < 4; i++) g.cyl(-1.1 + i * .75, .15, 1.0 - r() * .3, .05, .02, .5 + r() * .4, 4, '#4a3030', { rz: (r() - .5) * .8 }); });
/* ---------- исполины ---------- */
{ const rk = p => p[1] > .42 ? [150, 146, 128] : p[1] < -.3 ? [84, 78, 70] : [118, 112, 100], EM = '#ff8a30', MS = '#6f9a4a';
  rig('titan', [['b', null, [0, .32, 0]], ['h', 'b', [0, .66, .06]], ['al', 'b', [.27, .58, 0]], ['ar', 'b', [-.27, .58, 0]], ['ll', null, [.12, .3, 0]], ['lr', null, [-.12, .3, 0]]], (g, b) => {
    b('b'); g.ball(0, .50, 0, .31, .25, .24, rk, { sub: 1, jit: .09, seed: 4 }); g.ball(0, .31, .01, .19, .13, .17, rk, { sub: 1, jit: .07, seed: 6 }); g.ball(.2, .60, -.04, .15, .12, .15, rk, { sub: 1, jit: .1, seed: 12 }); g.ball(-.2, .60, -.04, .15, .12, .15, rk, { sub: 1, jit: .1, seed: 15 });
    for (const [x, y, w, h, rz] of [[0, .40, .035, .18, .2], [.08, .52, .03, .13, -.7], [-.08, .50, .03, .14, .6], [.02, .33, .1, .025, .1]]) g.box(x, y, .215, w, h, .03, EM, { f: GLOW, rz });
    g.ball(0, .715, -.06, .22, .05, .17, MS, { sub: 1 }); g.cyl(.17, .70, -.05, .025, .02, .12, 5, '#6b4b34'); g.cyl(.17, .79, -.05, .09, 0, .2, 6, '#4f8246'); g.cyl(-.18, .69, -.08, .02, .016, .08, 5, '#6b4b34'); g.cyl(-.18, .75, -.08, .065, 0, .15, 6, '#62994f');
    b('h'); g.ball(0, .72, .15, .12, .10, .12, rk, { sub: 1, jit: .08, seed: 8 }); g.box(0, .69, .25, .15, .035, .05, '#6e675c'); for (const s of [-1, 1]) g.box(s * .05, .735, .255, .045, .03, .025, EM, { f: GLOW });
    for (const [n, s] of [['al', 1], ['ar', -1]]) { b(n); g.ball(s * .34, .56, 0, .125, .125, .125, rk, { sub: 1, jit: .09, seed: 10 }); g.box(s * .38, .30, .01, .14, .22, .14, '#8d8678', { tx: .85 }); g.box(s * .385, .36, .085, .03, .11, .02, EM, { f: GLOW }); g.ball(s * .40, .20, .04, .165, .15, .165, rk, { sub: 1, jit: .1, seed: 13 }); }
    for (const [n, s] of [['ll', 1], ['lr', -1]]) { b(n); g.box(s * .13, 0, .01, .19, .30, .20, '#8d8678', { tx: .82 }); g.box(s * .13, 0, .05, .22, .08, .25, '#a39c8a'); } }, {
    idle: { n: 10, dur: 2.8, fn: t => ({ b: { t: [0, .014 * sin(t * TAU), 0] }, al: { r: [.06 * sin(t * TAU), 0, .05] }, ar: { r: [-.06 * sin(t * TAU), 0, -.05] } }) },
    walk: { n: 16, dur: 1.6, fn: t => { const a = t * TAU; return { b: { r: [.06, 0, .10 * sin(a)], t: [0, .025 * Math.abs(cos(a)), 0] }, ll: { r: [-.5 * sin(a), 0, 0] }, lr: { r: [.5 * sin(a), 0, 0] }, al: { r: [.42 * sin(a), 0, .06] }, ar: { r: [-.42 * sin(a), 0, -.06] } }; } },
    attack: { n: 14, dur: 1, loop: false, fn: t => { const k = t < .5 ? -2.7 * (t / .5) : -2.7 + 3.3 * Math.min(1, (t - .5) / .16) - .6 * Math.max(0, (t - .66) / .34); return { b: { r: [t < .5 ? -.2 * t / .5 : .35 * sin(Math.min(1, (t - .5) / .3) * Math.PI), 0, 0] }, al: { r: [k, 0, 0] }, ar: { r: [k, 0, 0] } }; } },
    death: { n: 12, dur: .9, loop: false, fn: t => ({ b: { t: [0, -.34 * t * t, 0], r: [.6 * t, 0, .2 * t] }, h: { t: [0, -.3 * t, .3 * t], r: [t * 2.4, 0, 0] }, al: { r: [0, 0, 1.4 * t], t: [.2 * t, -.2 * t, 0] }, ar: { r: [0, 0, -1.4 * t], t: [-.2 * t, -.2 * t, 0] } }) } }); }
{ const LG = [], B = [['b', null, [0, .5, 0]], ['a', 'b', [0, .55, -.2]]]; for (let i = 0; i < 8; i++) { const s = i < 4 ? 1 : -1, j = i % 4, an = (j - 1.5) * .52, dx = s * cos(an), dz = -sin(an) * 1.05 + .02, k = j === 0 || j === 3 ? 1.08 : .96, p0 = [s * .2, .50, .16 - j * .13], p1 = [p0[0] + dx * .52 * k, .98, p0[2] + dz * .52 * k], p2 = [p0[0] + dx * 1.12 * k, 0, p0[2] + dz * 1.12 * k]; LG.push([s, p0, p1, p2]); B.push(['u' + i, 'b', p0], ['d' + i, 'u' + i, p1]); }
  const legs = (f, lift) => { const o = {}; for (let i = 0; i < 8; i++) { const s = LG[i][0], ph = (i % 4 + (s > 0 ? 0 : 1)) % 2 ? Math.PI : 0; const q = f(i, s, ph); o['u' + i] = { r: [0, q[0], s * q[1]] }; o['d' + i] = { r: [0, 0, -s * q[1] * (lift || .6)] }; } return o; };
  rig('arach', B, (g, b) => { const SH = p => p[1] > .35 ? [70, 50, 84] : p[1] < -.3 ? [38, 28, 50] : [54, 38, 68];
    b('b'); g.ball(0, .50, .02, .27, .20, .30, SH, { sub: 2 }); g.ball(0, .50, .32, .19, .15, .16, p => p[1] > .3 ? [86, 60, 98] : [58, 40, 72], { sub: 1 });
    for (const [x, y, r] of [[.055, .57, .04], [.125, .55, .03], [.045, .50, .025], [.10, .49, .02]]) for (const s of [-1, 1]) g.ball(s * x, y, .455 - x * .25, r, r, r * .7, '#ff4a5a', { sub: 1, f: GLOW }); for (const s of [-1, 1]) { g.cyl(s * .07, .43, .45, .045, .012, .20, 5, '#e8dcc0', { rx: 2.75 }); g.ball(s * .07, .44, .43, .06, .06, .06, '#4a3260', { sub: 0 }); }
    b('a'); g.ball(0, .72, -.58, .42, .38, .52, p => p[1] < -.25 ? [44, 32, 58] : [66, 46, 82], { sub: 2 }); for (const [z, w, h] of [[-.42, .11, .03], [-.60, .17, .03], [-.78, .11, .03]]) for (const s of [-1, 1]) g.box(s * w * .55, .70 + .385 * Math.sqrt(1 - ((z + .58) / .52) ** 2), z, w, h, .09, '#c96bff', { f: GLOW, rz: -s * .3, ry: s * .5 }); g.cyl(0, .60, -1.04, .07, .02, .16, 5, '#8a7a9a', { rx: -1.6 });
    LG.forEach((l, i) => { b('u' + i); const r = [.055, .045, .038, .014], ax = [0, 0, 1]; loft(g, [[...l[1], r[0]], [...l[2], r[1]]], 5, ax, () => [64, 46, 78]); g.ball(...l[2], .06, .06, .06, '#7a5590', { sub: 0 }); b('d' + i); loft(g, [[...l[2], r[2]], [...l[2].map((v, k) => v * .45 + l[3][k] * .55), r[2] * .8], [...l[3], r[3]]], 5, ax, q => q ? [40, 28, 50] : [92, 66, 108]); }); }, {
    idle: { n: 12, dur: 1.8, fn: t => Object.assign(legs((i, s, p) => [0, .035 * sin(t * TAU + i)]), { b: { t: [0, .025 * sin(t * TAU), 0] }, a: { r: [.05 * sin(t * TAU), 0, 0] } }) },
    walk: { n: 14, dur: .62, fn: t => Object.assign(legs((i, s, p) => [s * .30 * sin(t * TAU + p), .24 * Math.max(0, cos(t * TAU + p))]), { b: { t: [0, .03 * sin(t * TAU * 2), 0] }, a: { r: [.05 * sin(t * TAU * 2), .05 * sin(t * TAU), 0] } }) },
    attack: { n: 12, dur: .7, loop: false, fn: t => { const k = sin(t * Math.PI); return Object.assign(legs((i, s) => i % 4 === 0 ? [-s * .5 * k, .9 * sin(Math.min(1, t * 1.6) * Math.PI)] : [0, -.05 * k]), { b: { r: [-.35 * k * (t < .5 ? 1 : -.7), 0, 0], t: [0, .08 * k, .18 * k] }, a: { r: [.25 * k, 0, 0] } }); } },
    death: { n: 12, dur: .9, loop: false, fn: t => Object.assign(legs((i, s) => [0, 1.0 * t], 2.1), { b: { r: [0, 0, Math.PI * Math.min(1, t * 1.3)], t: [0, .1 * sin(t * Math.PI) - .1 * t, 0] } }) } }); }
{ const HS = [0, .62, 1.24, 1.82, 2.34], B = HS.map((y, i) => ['s' + i, i ? 's' + (i - 1) : null, [0, y, 0]]); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; B.push(['j' + i, 's4', [sin(a) * .40, 2.86, cos(a) * .40]]); }
  const pose = (y, f, jaw, sq) => { const o = {}; for (let i = 0; i < 5; i++) o['s' + i] = { r: f(i) }; o.s0.t = [0, y, 0]; if (sq) o.s0.s = [1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)]; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; o['j' + i] = { r: [jaw * cos(a), 0, -jaw * sin(a)] }; } return o; };
  rig('worm', B, (g, b) => { const R = [.60, .62, .60, .56, .54, .56], col = (i, a) => { const u = sin(a), k = i % 2 ? .80 : 1, c = u > .3 ? [196, 126, 98] : u < -.4 ? [150, 84, 74] : [176, 106, 86]; return c.map(v => Math.round(v * k)); };
    for (let i = 0; i < 5; i++) { b('s' + i); const y0 = i ? HS[i] - .10 : -.9, y1 = i < 4 ? HS[i + 1] + .04 : 2.88, n = i ? 4 : 6, p = []; for (let j = 0; j <= n; j++) { const q = j / n; p.push([0, y0 + (y1 - y0) * q, 0, (R[i] + (R[i + 1] - R[i]) * q) * (j % 2 ? 1.07 : .97)]); } loft(g, p, 12, [1, 0, 0], col); if (i) for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + i; g.cyl(sin(a) * R[i] * .98, HS[i] + .22, cos(a) * R[i] * .98, .05, 0, .16, 4, '#f0dcb8', { rz: -sin(a) * 1.1, rx: cos(a) * 1.1 }); } }
    b('s4'); g.cyl(0, 2.62, 0, .46, .50, .22, 12, '#4a1418', { top: '#7a1c20' }); g.cyl(0, 2.70, 0, .24, .24, .16, 10, '#ff6a3a', { f: GLOW }); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.cyl(sin(a) * .40, 2.80, cos(a) * .40, .05, 0, .24, 4, '#fff4dc', { rz: sin(a) * .7, rx: -cos(a) * .7 }); }
    for (let i = 0; i < 5; i++) { b('j' + i); const a = i / 5 * TAU, c = cos(a), q = sin(a), P = (r, y, w) => [q * r + c * w, y, c * r - q * w], A = P(.54, 2.80, -.31), D = P(.54, 2.80, .31), E = P(.62, 3.16, -.20), F_ = P(.62, 3.16, .20), T = P(.40, 3.52, 0); g.poly([D, A, E, F_], [186, 112, 90]); g.poly([F_, E, T], [206, 134, 104]); const s = .9, I = v => [v[0] * s, v[1], v[2] * s]; g.poly([I(A), I(D), I(F_), I(E)], [122, 34, 38]); g.poly([I(E), I(F_), I(T)], [150, 48, 48]); g.poly([A, I(A), I(E), E], [150, 84, 74]); g.poly([I(D), D, F_, I(F_)], [150, 84, 74]); g.cyl(T[0], T[1] - .04, T[2], .06, 0, .22, 4, '#fff4dc', { rz: q * 1.2, rx: -c * 1.2 }); } }, {
    idle: { n: 16, dur: 2.0, fn: t => pose(.02 * sin(t * TAU), i => i ? [.10 * sin(t * TAU + i * .8) + .05, 0, .09 * cos(t * TAU + i * .7)] : [0, 0, 0], .30 + .28 * sin(t * TAU)) },
    rise: { n: 14, dur: .75, loop: false, fn: t => { const k = 1 - Math.pow(1 - Math.min(1, t * 1.35), 3), o = t > .7 ? (1 - t) / .3 * .12 : .12 * Math.min(1, t * 2); return pose(-3.7 * (1 - k) + .35 * o, i => i ? [.05 * sin(t * 6 + i), 0, 0] : [0, 0, 0], .95 * sin(Math.min(1, t * 1.2) * Math.PI)); } },
    dive: { n: 14, dur: .8, loop: false, fn: t => { const k = t * t; return pose(-3.8 * k, i => i ? [.42 * Math.min(1, t * 1.8), 0, 0] : [0, 0, 0], .1); } },
    gulp: { n: 26, dur: 1.9, loop: false, fn: t => { const u = t * 1.9, a = Math.min(1, u / .9), c = Math.max(0, Math.min(1, (u - .95) / .5)), d = Math.max(0, (u - 1.45) / .45); return pose(.45 * a * (1 - c) - 1.0 * c - 3.4 * d * d, i => i ? [-.14 * a + .72 * c, 0, 0] : [-.1 * a + .22 * c, 0, 0], 1.15 * a - .9 * d); } } }); }
def('mound', g => { const r = mulberry(17); g.ball(0, 0, 0, .52, .26, .72, p => p[1] > .5 ? [150, 118, 82] : [116, 88, 60], { sub: 2, jit: .06, seed: 4 }); for (let i = 0; i < 12; i++) { const a = r() * 6.283, q = .3 + r() * .4; g.box(cos(a) * q, .04 + (.55 - q) * .4, sin(a) * q * 1.25, .10 + r() * .08, .09, .10, r() > .5 ? '#8a6a48' : '#a08058', { ry: r() * 3, rz: r() - .5 }); } });
  def('scute', g => { const r = mulberry(8); g.cyl(0, -.9, 0, 2.05, 1.62, .95, 6, '#6e5a3c', { ph: .52, top: '#8a7450' }); g.cyl(0, .05, 0, 1.62, .95, .62, 6, '#8f7a52', { ph: .52, top: '#a89266' }); g.cyl(0, .67, 0, .95, .40, .24, 6, '#a08a5c', { ph: .52, top: '#7f9a52' });
    for (let i = 0; i < 9; i++) { const a = r() * 6.283, q = .5 + r() * .9, h = q < .95 ? .68 : .68 - (q - .95) * .9; g.ball(Math.cos(a) * q, h, Math.sin(a) * q, .16 + r() * .2, .08, .14 + r() * .16, r() > .5 ? '#6f9a4a' : '#5b8242', { sub: 1 }); } g.cyl(.3, .82, -.2, .04, .03, .2, 5, '#6b4b34'); g.cyl(.3, .96, -.2, .24, 0, .62, 6, '#4f8246'); });
  def('turleg', g => { g.ball(0, .3, .6, .72, .42, 1.55, SK, { sub: 2, fn: q => [q[0] * (1 + q[2] * .22), q[1] * (1 - q[2] * .2), q[2]] }); for (let i = -1; i <= 1; i++) g.cyl(i * .42, .18, 2.05, .13, .02, .32, 5, BK, { rx: 1.45 }); const r = mulberry(5); for (let i = 0; i < 8; i++) g.cyl((r() - .5) * .9, .62 - r() * .08, -.3 + r() * 1.7, .16, .08, .07, 6, SKD); });
}
def('bellsun', g => { g.ball(0, 0, 0, .15, .15, .15, '#ffd45a', { sub: 2, smooth: 1, f: GLOW }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, l = i % 2 ? .13 : .2; g.cyl(Math.cos(a) * .18, Math.sin(a) * .18, 0, .035, 0, l, 4, '#ffe9a0', { f: GLOW, rz: a - 1.5708 }); } });
export { S as statics, rigs, rigSkins, def, rig, rigSkin, two_, lumc, ramp3, hornsAt, log, blob };
