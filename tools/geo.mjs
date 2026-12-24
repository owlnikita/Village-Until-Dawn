// Геометрия для процедурных моделей: плоские нормали, цвет и метка материала в вершинах.
// Метки: 0 обычный, 1 перекрашиваемый (крыши, листва, ткань), 2 окно (светится ночью), 3 светится всегда.
export const F = { PLAIN: 0, TINT: 1, WINDOW: 2, GLOW: 3 };
export const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export class Geo {
  constructor() { this.v = []; this.i = []; this.bone = 0; }
  vert(p, n, c, f, b) { this.v.push({ p, n, c, f: f || 0, b: b === undefined ? this.bone : b }); return this.v.length - 1; }
  // многоугольник с плоской нормалью
  poly(ps, col, f = 0) {
    const [a, b, c] = ps, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
    const cc = typeof col === 'string' ? hex(col) : col, s = ps.map(p => this.vert(p, n, cc, f));
    for (let k = 1; k < s.length - 1; k++) this.i.push(s[0], s[k], s[k + 1]);
    return this;
  }
  // коробка: центр по x/z, низ в y; tx/tz сужение кверху
  box(x, y, z, w, h, d, col, o = {}) {
    const a = w / 2, b = d / 2, tx = o.tx === undefined ? 1 : o.tx, tz = o.tz === undefined ? tx : o.tz, f = o.f || 0;
    const L = [[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b]], U = [[-a * tx, h, -b * tz], [a * tx, h, -b * tz], [a * tx, h, b * tz], [-a * tx, h, b * tz]];
    const T = p => { let [X, Y, Z] = p; if (o.ry) { const c = Math.cos(o.ry), s = Math.sin(o.ry); [X, Z] = [X * c + Z * s, -X * s + Z * c]; } if (o.rz) { const c = Math.cos(o.rz), s = Math.sin(o.rz); [X, Y] = [X * c - Y * s, X * s + Y * c]; } if (o.rx) { const c = Math.cos(o.rx), s = Math.sin(o.rx); [Y, Z] = [Y * c - Z * s, Y * s + Z * c]; } return [X + x, Y + y, Z + z]; };
    const l = L.map(T), u = U.map(T), top = o.top || col;
    this.poly([u[3], u[2], u[1], u[0]], top, o.ft === undefined ? f : o.ft);
    if (!o.nobottom) this.poly([l[0], l[1], l[2], l[3]], col, f);
    for (let k = 0; k < 4; k++) { const q = (k + 1) % 4; this.poly([l[q], l[k], u[k], u[q]], col, f); }
    return this;
  }
  // усечённый конус вдоль y
  cyl(x, y, z, r0, r1, h, n, col, o = {}) {
    const P = (r, yy, k) => { const a = (k / n) * Math.PI * 2 + (o.ph || 0); let q = [Math.cos(a) * r * (o.sx || 1), yy, Math.sin(a) * r * (o.sz || 1)]; if (o.rx) { const c = Math.cos(o.rx), s = Math.sin(o.rx); q = [q[0], q[1] * c - q[2] * s, q[1] * s + q[2] * c]; } if (o.rz) { const c = Math.cos(o.rz), s = Math.sin(o.rz); q = [q[0] * c - q[1] * s, q[0] * s + q[1] * c, q[2]]; } return [q[0] + x, q[1] + y, q[2] + z]; };
    const f = o.f || 0;
    for (let k = 0; k < n; k++) {
      if (r1 > 1e-4 && r0 > 1e-4) this.poly([P(r0, 0, k + 1), P(r0, 0, k), P(r1, h, k), P(r1, h, k + 1)], col, f);
      else if (r1 <= 1e-4) this.poly([P(r0, 0, k + 1), P(r0, 0, k), P(0, h, k)], col, f);
      else this.poly([P(0, 0, k), P(r1, h, k), P(r1, h, k + 1)], col, f);
    }
    if (r1 > 1e-4) { const t = []; for (let k = n - 1; k >= 0; k--) t.push(P(r1, h, k)); this.poly(t, o.top || col, o.ft === undefined ? f : o.ft); }
    if (r0 > 1e-4 && o.bottom) { const t = []; for (let k = 0; k < n; k++) t.push(P(r0, 0, k)); this.poly(t, col, f); }
    return this;
  }
  // шар из икосаэдра; sub 0..2, fn(p) искажает вершину, smooth сглаживает нормали
  ball(x, y, z, rx, ry, rz, col, o = {}) {
    const t = (1 + Math.sqrt(5)) / 2;
    let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(p => { const l = Math.hypot(...p); return p.map(q => q / l); });
    let T = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (let s = 0; s < (o.sub === undefined ? 1 : o.sub); s++) {
      const m = {}, mid = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (m[k] === undefined) { const p = V[a].map((q, i) => (q + V[b][i]) / 2), l = Math.hypot(...p); V.push(p.map(q => q / l)); m[k] = V.length - 1; } return m[k]; };
      T = T.flatMap(([a, b, c]) => { const d = mid(a, b), e = mid(b, c), g = mid(c, a); return [[a, d, g], [b, e, d], [c, g, e], [d, e, g]]; });
    }
    const r = mulberry(o.seed || 7), jit = o.jit || 0, D = V.map(p => { const k = 1 + (r() - 0.5) * 2 * jit; let q = [p[0] * rx * k, p[1] * ry * k, p[2] * rz * k]; if (o.fn) q = o.fn(q, p); return [q[0] + x, q[1] + y, q[2] + z]; });
    const cc = typeof col === 'function' ? null : (typeof col === 'string' ? hex(col) : col);
    if (o.smooth) { const s = D.map((p, i) => { const n = [V[i][0] / rx, V[i][1] / ry, V[i][2] / rz], l = Math.hypot(...n); return this.vert(p, n.map(q => q / l), cc || col(V[i]), o.f); }); T.forEach(q => this.i.push(s[q[0]], s[q[1]], s[q[2]])); }
    else T.forEach(q => this.poly(q.map(k => D[k]), cc || col([0, 1, 2].map(a => (V[q[0]][a] + V[q[1]][a] + V[q[2]][a]) / 3)), o.f));
    return this;
  }
  add(g, o = {}) {
    const s = o.s || 1, c = Math.cos(o.ry || 0), n = Math.sin(o.ry || 0), b0 = this.v.length;
    g.v.forEach(v => { const r = p => [p[0] * c + p[2] * n, p[1], -p[0] * n + p[2] * c]; const p = r(v.p); this.vert([p[0] * s + (o.x || 0), p[1] * s * (o.sy || 1) + (o.y || 0), p[2] * s + (o.z || 0)], r(v.n), v.c, v.f, o.keepBone ? v.b : undefined); });
    g.i.forEach(k => this.i.push(k + b0)); return this;
  }
  recolor(fn) { this.v.forEach(v => { const q = fn(v.c, v.f, v); if (q) { if (q.c) { v.c = q.c; if (q.f !== undefined) v.f = q.f; } else v.c = q; } }); return this; }
}

// матрицы 3×4 (построчно) для скелетов
export const M = {
  id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0],
  mul(a, b) { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o.push(a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0)); return o; },
  trs(t, q, s) { const [x, y, z, w] = q; return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y - z * w) * s[1], 2 * (x * z + y * w) * s[2], t[0], 2 * (x * y + z * w) * s[0], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z - x * w) * s[2], t[1], 2 * (x * z - y * w) * s[0], 2 * (y * z + x * w) * s[1], (1 - 2 * (x * x + y * y)) * s[2], t[2]]; },
  // поворот Эйлера XYZ вокруг точки pivot + сдвиг + масштаб
  pivot(p, r = [0, 0, 0], t = [0, 0, 0], s = [1, 1, 1]) {
    const [a, b, c] = r, X = [1, 0, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, 0, Math.sin(a), Math.cos(a), 0], Y = [Math.cos(b), 0, Math.sin(b), 0, 0, 1, 0, 0, -Math.sin(b), 0, Math.cos(b), 0], Z = [Math.cos(c), -Math.sin(c), 0, 0, Math.sin(c), Math.cos(c), 0, 0, 0, 0, 1, 0];
    let m = M.mul([1, 0, 0, p[0] + t[0], 0, 1, 0, p[1] + t[1], 0, 0, 1, p[2] + t[2]], M.mul(Y, M.mul(X, Z)));
    m = M.mul(m, [s[0], 0, 0, 0, 0, s[1], 0, 0, 0, 0, s[2], 0]);
    return M.mul(m, [1, 0, 0, -p[0], 0, 1, 0, -p[1], 0, 0, 1, -p[2]]);
  },
  inv(m) { const [a, b, c, tx, d, e, f, ty, g, h, i, tz] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = 1 / (a * A + b * B + c * C); const r = [A * D, (c * h - b * i) * D, (b * f - c * e) * D, B * D, (a * i - c * g) * D, (c * d - a * f) * D, C * D, (b * g - a * h) * D, (a * e - b * d) * D]; return [r[0], r[1], r[2], -(r[0] * tx + r[1] * ty + r[2] * tz), r[3], r[4], r[5], -(r[3] * tx + r[4] * ty + r[5] * tz), r[6], r[7], r[8], -(r[6] * tx + r[7] * ty + r[8] * tz)]; },
  pt(m, p) { return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]]; },
  dir(m, p) { const q = [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[4] * p[0] + m[5] * p[1] + m[6] * p[2], m[8] * p[0] + m[9] * p[1] + m[10] * p[2]], l = Math.hypot(...q) || 1; return q.map(x => x / l); }
};
