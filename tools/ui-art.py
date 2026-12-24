# Рамы, камень и кнопки интерфейса «Крепость»: рельеф из формул, свет сверху слева. Нужны numpy и Pillow.
# python3 tools/ui-art.py  ->  assets/ui/*.webp
import numpy as np, os
from PIL import Image, ImageFilter
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'ui'); os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)
SS = 3  # сглаживание

def noise(n, beta, seed):
    """бесшовный шум: спектр 1/f^beta"""
    r = np.random.default_rng(seed); f = np.fft.fftfreq(n) * n; k = np.hypot(*np.meshgrid(f, f)); k[0, 0] = 1
    z = np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n))) / k ** beta).real
    return (z - z.mean()) / z.std()

def blur(a, r):
    """размытие с заворотом краёв"""
    n0, n1 = a.shape; fy, fx = np.fft.fftfreq(n0)[:, None], np.fft.fftfreq(n1)[None]
    return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * r) ** 2 * (fx * fx + fy * fy))).real

def light(h, alb, metal, k=1.0):
    """рельеф -> цвет: рассеянный свет, блик, затенение впадин"""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * k
    n = np.stack([-gx, -gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    L = np.array([-.45, -.68, .58]); L /= np.linalg.norm(L); H = L + [0, 0, 1]; H /= np.linalg.norm(H)
    d = np.clip(n @ L, 0, 1); s = np.clip(n @ H, 0, 1); ao = np.clip(1 + (h - blur(h, 5 * SS)) * .10 / SS, .45, 1.25)
    m = metal[..., None]
    c = alb * (.30 + 1.05 * d[..., None]) * ao[..., None] + m * (s[..., None] ** 22) * np.array([1, .93, .75]) * .75 + (1 - m) * (s[..., None] ** 10) * .05
    return np.clip(c, 0, 1)

PAL = {  # камень, металл, самоцвет, поле кнопки
    'h': dict(stone=(.33, .355, .40), gold=(.68, .47, .18), gem=(.16, .50, .95), btn=(.085, .16, .33)),
    'd': dict(stone=(.245, .20, .30), gold=(.60, .53, .46), gem=(.62, .20, .95), btn=(.21, .09, .32)),
}
def save(name, rgb, a=None, q=90):
    im = np.dstack([rgb, np.ones(rgb.shape[:2]) if a is None else a]); n0, n1 = im.shape[:2]
    im = im.reshape(n0 // SS, SS, n1 // SS, SS, 4); al = im[..., 3:]; w = al.sum((1, 3)); c = (im[..., :3] * al).sum((1, 3)) / np.maximum(w, 1e-6)
    o = np.dstack([c, w / SS / SS]); Image.fromarray((np.clip(o, 0, 1) * 255 + .5).astype('u1')).save(os.path.join(OUT, name + '.webp'), quality=q, method=6)

def grid(n): a = (np.arange(n * SS) + .5) / SS; return np.meshgrid(a, a)
def st(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def ridge(d, a, b): t = np.clip((d - a) / (b - a), 0, 1); return np.sqrt(np.clip(1 - (2 * t - 1) ** 2, 0, 1))
def boxd(X, Y, n, cut):
    """расстояние внутрь от края квадрата со скошенными углами"""
    x = np.minimum(X, n - X); y = np.minimum(Y, n - Y); return np.minimum(np.minimum(x, y), (x + y - cut) / 1.414)
def mix(a, b, m): return a * (1 - m[..., None]) + np.array(b) * m[..., None]

for t, P in PAL.items():
    # камень: плитка 192, крупные блоки со швами
    n = 192; X, Y = grid(n); N = n * SS
    nz = noise(N, 1.55, 3); fine = noise(N, .9, 5); row = np.floor(Y / 64); xs = (X + row * 48) % 96
    wob = noise(N, 1.9, 9) * 1.1; seam = np.minimum(np.minimum(xs, 96 - xs), np.minimum(Y % 64, 64 - Y % 64)) + wob
    h = nz * 2.6 * SS + st(seam, .4, 5) * 5 * SS; tone = 1 + .10 * nz + .05 * fine + .10 * np.sin((row * 5 + np.floor(((X + row * 48) % 192) / 96)) * 2.3)
    alb = np.array(P['stone'])[None, None] * tone[..., None] * (.62 + .38 * st(seam, 0, 3.5))[..., None]
    save('stone-' + t, light(h, alb, np.zeros_like(h), .55 / SS * 1.6) * .82, q=74)

    # большая рама, 9 частей по 48
    n = 144; X, Y = grid(n); d = boxd(X, Y, n, 10); q = noise(n * SS, 1.5, 11); g = noise(n * SS, 1.1, 12)
    h = 7 * ridge(d, 1, 11) + 5 * ridge(d, 33, 43) + (d > 11) * (d < 33) * (2.2 + q * .55 - 1.6 * ridge(d, 11, 33)); met = np.clip(((d < 11) | ((d > 33) & (d < 43))).astype(float), 0, 1)
    alb = mix(np.array(P['stone'])[None, None] * (1 + .13 * q[..., None]) * .92, P['gold'], met); gold = np.array(P['gold'])
    for cx in (25, n - 25):
        for cy in (25, n - 25):   # угловая накладка и самоцвет
            r = np.abs(X - cx) + np.abs(Y - cy); r2 = np.hypot(X - cx, Y - cy); pl = 26 - r; m = pl > 0
            hp = 6 + 4 * st(pl, 0, 5) - 3 * st(pl, 7, 10); h = np.where(m, hp, h); alb = np.where(m[..., None], gold * (1 + .05 * g[..., None]), alb); met = np.where(m, 1, met)
            gm = r2 < 9; h = np.where(gm, 7 + np.sqrt(np.clip(81 - r2 ** 2, 0, 81)) * .75, h); alb = np.where(gm[..., None], np.array(P['gem']), alb)
            rim = (r2 > 8.6) & (r2 < 11); h = np.where(rim, 9.5, h)
    a = np.clip(d * 1.2, 0, 1); inner = d >= 43; sh = np.clip(1 - (d - 43) / 5, 0, 1) * .55; c = light(h * SS, alb, met, 1.0 / SS)
    c *= np.clip(.25 + d / 2.5, 0, 1)[..., None]; pm = np.zeros_like(d)
    for cx in (25, n - 25):
        for cy in (25, n - 25): pm = np.maximum(pm, (np.abs(X - cx) + np.abs(Y - cy) < 26) * 1.)
    out = inner & (pm < 1); c[out] = 0; a = np.where(out, sh, a); save('frame-' + t, c, a)
    k = slice(48 * SS, 96 * SS); save('edge-' + t, c[:48 * SS, k], a[:48 * SS, k])   # прямой кант панели

    # ячейка значка и кнопка: 9 частей по 20
    for nm, fill in (('cell-', 0), ('btn-', 1)):
        n = 72; X, Y = grid(n); d = boxd(X, Y, n, 7 if fill else 4); q = noise(n * SS, 1.6, 21)
        h = 4.5 * ridge(d, 1.5, 8.5); met = ((d > 1.5) & (d < 8.5)).astype(float); base = np.array(P['btn']) if fill else np.array((.055, .065, .085))
        v = Y / n; body = base * (1.55 - .95 * v)[..., None] * (1 + .05 * q[..., None]) if fill else base * (1 + .10 * q[..., None])
        alb = mix(body, P['gold'], met); c = light(h * SS, alb, met, 1.0 / SS); fl = d >= 8.5; c[fl] = body[fl] * (1.0 if fill else 1.1)
        if fill: c += (np.exp(-((d - 11) / 1.6) ** 2) * fl * (1 - v) * .16)[..., None] * np.array([.7, .85, 1])
        c *= np.clip(.15 + (d / 2.2), 0, 1)[..., None] * np.where(fl, np.clip(.55 + (d - 8.5) / 7, 0, 1), 1)[..., None]
        save(nm + t, c, np.clip(d * 1.2, 0, 1))

    # кольцо часов
    n = 120; X, Y = grid(n); r = np.hypot(X - 60, Y - 60); d = 59 - r; h = 6 * ridge(d, 0, 9) + 4 * ridge(d, 9, 15); alb = np.broadcast_to(np.array(P['gold']), (*r.shape, 3)).copy(); met = np.ones_like(r)
    for i in range(4):
        an = i * np.pi / 2; rr = np.hypot(X - 60 - 50 * np.cos(an), Y - 60 - 50 * np.sin(an)); m = rr < 7; h = np.where(m, 5 + np.sqrt(np.clip(49 - rr ** 2, 0, 49)) * .8, h); alb[m] = P['gem']
    a = np.clip(d * 1.2, 0, 1) * np.where(d > 15, np.clip(1 - (d - 15) / 7, 0, 1) * .6, 1); c = light(h * SS, alb, met, 1.0 / SS); c[d > 15] = 0; save('ring-' + t, c, a)

# диск неба: сверху день с солнцем, снизу ночь с луной и звёздами
n = 120; X, Y = grid(n); v = (Y / n)[..., None]; day = np.array([.36, .66, .95]) * (1 - v) + np.array([.98, .80, .50]) * v; night = np.array([.05, .07, .20]) * 1.2 + np.array([.10, .10, .28]) * (1 - v)
c = mix(day, (0, 0, 0), st(Y, 54, 66)) + night * st(Y, 54, 66)[..., None]; r = np.hypot(X - 60, Y - 31); an = np.arctan2(Y - 31, X - 60)
c = mix(c, (1, .93, .55), np.clip(1.3 - r / 15 - .22 * np.cos(an * 8) * (r > 9), 0, 1) ** .6 * (r < 22)); c = mix(c, (1, .97, .78), st(11 - r, 0, 1.5))
m = st(12 - np.hypot(X - 60, Y - 89), 0, 1.5) * (1 - st(11 - np.hypot(X - 66, Y - 86), 0, 1.5)); c = mix(c, (.93, .95, 1), m)
for x, y, s in ((34, 80, 1.6), (84, 96, 1.4), (42, 100, 1.1), (80, 76, 1.2), (28, 92, 1), (92, 84, 1)): c = mix(c, (1, 1, 1), np.clip(s - np.hypot(X - x, Y - y) * .8, 0, 1))
save('sky', np.clip(c, 0, 1), np.clip(59 - np.hypot(X - 60, Y - 60), 0, 1))
