"""Paths of the body map out of the labels. Coordinates: 100 wide, the left half; the right one is its mirror."""
import json, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from skimage import measure
from shapely.geometry import Polygon
from render import GROUPS, H, W, XMIN, ZMAX, MM
IDX = {g: i + 2 for i, (g, _) in enumerate(GROUPS)}
EXTRA = {'lat': 60, 'rectus1': 61, 'rectus2': 62, 'rectus3': 63, 'rectus4': 64}
IDX.update(EXTRA)
MAP = {
 'front': {'chest': ['chest_upper', 'chest'], 'shoulders_front': ['delt_front'], 'shoulders_side': ['delt_side'], 'traps': ['traps_upper'],
  'biceps': ['biceps', 'brachialis'], 'triceps': ['triceps'], 'forearms': ['forearm_flex', 'forearm_ext'],
  'abs': ['rectus1', 'rectus2', 'rectus3', 'rectus4'], 'obliques': ['obliques'], 'quads': ['rectus_fem', 'vastus_lat', 'vastus_med'],
  'adductors': ['adductors'], 'abductors': ['tfl', 'glute_med'], 'calves': ['gastroc_med', 'gastroc_lat', 'soleus'],
  'other': ['serratus', 'neck', 'sartorius', 'hip_flexors', 'tibialis', 'fibularis']},
 'back': {'traps': ['traps_upper', 'traps_mid', 'traps_lower'], 'shoulders_rear': ['delt_rear'], 'shoulders_side': ['delt_side'],
  'upper_back': ['rhomboids', 'rotator', 'teres_major'], 'lats': ['lat'], 'lower_back': ['erectors'], 'triceps': ['triceps'],
  'forearms': ['forearm_flex', 'forearm_ext'], 'glutes': ['glute_max'], 'abductors': ['glute_med', 'tfl'], 'hamstrings': ['ham_lat', 'ham_med'],
  'adductors': ['adductors'], 'calves': ['gastroc_lat', 'gastroc_med', 'soleus'], 'other': ['neck', 'serratus', 'obliques', 'fibularis', 'vastus_lat', 'brachialis', 'tibialis']}}
# Tendons of hands and feet, the jaw and what is below a knee cap would only be noise.
LIMITS = {'forearm_flex': (0, 815), 'forearm_ext': (0, 815), 'tibialis': (0, 1590), 'fibularis': (0, 1590), 'soleus': (0, 1600),
 'rectus_fem': (0, 1235), 'vastus_lat': (0, 1235), 'vastus_med': (0, 1235), 'neck': (168, H), 'erectors': (0, 800), 'hip_flexors': (0, H)}
px = lambda pts: [(p[0] - XMIN, p[1]) for p in pts]
def poly(lab, pts, value, keep=()):
    im = Image.new('1', (W, H)); ImageDraw.Draw(im).polygon(px(pts), fill=1)
    m = np.array(im)
    for k in keep: m &= lab != IDX[k]
    lab[m] = value
def prepare(side):
    lab = np.load(f'lab_{side}.npy').copy()
    lab[lab == 255] = 0
    if side == 'front':
        # Rectus abdominis is not in the model: from the linea alba to the linea semilunaris, from the
        # costal cartilages down to the pubis, with three tendinous intersections (Gray 1918, plate 392).
        rows = [(462, 50), (480, 63), (540, 66), (600, 65), (660, 63), (720, 56), (780, 40), (820, 26), (848, 12)]
        ys = np.arange(462, 849); ws = np.interp(ys, [r[0] for r in rows], [r[1] for r in rows])
        cut = [548, 606, 664]
        for y, w in zip(ys, ws):
            part = 61 + sum(y > c + 2.5 * 0 for c in cut)
            x = np.arange(W) + XMIN
            sel = (np.abs(x) < w) & (np.abs(x) >= 2) & ((lab[y] == IDX['obliques']) | (lab[y] == 0)) & np.isfinite(x)
            # slightly bowed intersections
            bow = (np.abs(x) / 70.0) ** 2 * -8
            p = 61 + sum((y - bow > c).astype(int) for c in cut)
            lab[y][sel] = p[sel]
    else:
        # Latissimus dorsi is not in the model: spinous processes from T7, thoracolumbar fascia, the
        # posterior part of the iliac crest, the lower ribs, up to the axilla (Gray 1918, plate 409).
        for s in (-1, 1):
            pts = [(s * x, y) for x, y in [(30, 520), (58, 470), (84, 438), (112, 430), (136, 408), (150, 398), (151, 430), (146, 480), (137, 540), (124, 600), (108, 650), (90, 688), (70, 690), (60, 660), (44, 622), (20, 590), (6, 560)]]
            poly(lab, pts, IDX['lat'], keep=('traps_lower', 'traps_mid', 'teres_major', 'delt_rear', 'triceps', 'rotator', 'forearm_ext', 'forearm_flex'))
    return lab
def smooth_fields(lab, skin, sigma=2.6):
    keys = [k for k in np.unique(lab) if k > 1]
    out = np.zeros_like(lab); best = nd.gaussian_filter((lab <= 1).astype(np.float32), sigma)
    for k in keys:
        b = nd.gaussian_filter((lab == k).astype(np.float32), sigma)
        win = b > best; out[win] = k; best[win] = b[win]
    out[~skin] = 0
    return out
S = 100.0 / W
def curve(pts):
    """A closed path through the points: round where it bends, sharp where it has a corner."""
    n = len(pts); f = lambda v: ('%.1f' % v).rstrip('0').rstrip('.')
    def tangent(i):
        a, b, c = np.array(pts[i - 1]), np.array(pts[i]), np.array(pts[(i + 1) % n])
        u, v = b - a, c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v)
        if lu < 1e-6 or lv < 1e-6 or (u @ v) / (lu * lv) < 0.55: return np.zeros(2), 0.0
        t = u / lu + v / lv; t /= np.linalg.norm(t)
        return t, min(lu, lv)
    T = [tangent(i) for i in range(n)]
    d = f'M{f(pts[0][0])} {f(pts[0][1])}'
    for i in range(n):
        p1, p2 = np.array(pts[i]), np.array(pts[(i + 1) % n]); L = np.linalg.norm(p2 - p1) / 3
        c1 = p1 + T[i][0] * min(L, T[i][1] or L); c2 = p2 - T[(i + 1) % n][0] * min(L, T[(i + 1) % n][1] or L)
        d += f' C{f(c1[0])} {f(c1[1])} {f(c2[0])} {f(c2[1])} {f(p2[0])} {f(p2[1])}'
    return d + ' Z'
def warp(kind):
    # How wide something is at a height, against the model; mild, between an average man and woman.
    Z = [0, 250, 290, 330, 420, 560, 660, 760, 860, 960, 1150, 1727]
    F = {'masculine': [1] * 12,
         'feminine': [.95, .84, .82, .82, .82, .82, .80, 1.0, 1.09, 1.04, .98, .95],
         'neutral': [.97, .92, .91, .91, .91, .91, .90, 1.0, 1.04, 1.02, .99, .97]}[kind]
    shoulder = np.interp(330, Z, F)
    def at(x, y):
        ax = abs(x); f = np.interp(y, Z, F)
        torso = np.interp(y, [0, 280, 400, 560, 660, 780, 900, 1727], [400, 185, 150, 128, 122, 150, 168, 400])
        arm = np.interp(y, [0, 280, 400, 560, 700, 1000, 1001, 1727], [900, 400, 158, 172, 185, 190, 900, 900])
        inner = ax * f
        # An arm moves as a whole with the shoulder, and is a little slimmer with it.
        t = np.clip((ax - torso) / max(8.0, arm - torso), 0, 1)
        outer = ax - 190 * (1 - shoulder)
        return (1 if x > 0 else -1) * (inner * (1 - t) + outer * t), y
    return at
def outlines(mask, tol, least):
    m = np.pad(mask.astype(np.float32), 3); f = nd.gaussian_filter(m, 1.3)
    res = []
    for c in measure.find_contours(f, 0.5):
        pts = [(x - 3, y - 3) for y, x in c]
        if len(pts) < 8: continue
        p = Polygon(pts)
        if p.area < least: continue
        p = p.buffer(0)
        if p.geom_type != 'Polygon': p = max(p.geoms, key=lambda g: g.area)
        q = p.simplify(tol)
        res.append((p.area, list(q.exterior.coords)[:-1]))
    return [c for _, c in sorted(res, key=lambda r: -r[0])]
def build(kind):
    w = warp(kind); out = {}
    to = lambda pts: [((w(x + XMIN + .5, y)[0] - XMIN) * S, w(x + XMIN + .5, y)[1] * S) for x, y in pts]
    for side in ('front', 'back'):
        skin = np.load(f'skin_{side}.npy') < 1e8
        skin = nd.binary_fill_holes(nd.binary_closing(skin, iterations=2))
        skin = skin | skin[:, ::-1]
        lab = prepare(side)
        # Both halves are the same person: what the mirror image has as well, counts.
        lab[:, W // 2:] = lab[:, :W - W // 2][:, ::-1]
        lab = smooth_fields(lab, nd.binary_erosion(skin, iterations=3))
        shapes = {}
        half = np.zeros_like(skin); half[:, :W // 2 - 1] = True
        for muscle, parts in MAP[side].items():
            for part in parts:
                m = (lab == IDX[part]) & half
                m = nd.binary_opening(m, iterations=2)
                lo, hi = LIMITS.get(part, (0, H)); m[:lo] = False; m[hi:] = False
                m = nd.distance_transform_edt(m) > 2.0
                for pts in outlines(m, 1.1, 160):
                    q = to(pts)
                    q = [(min(max(x, 0), 49.7), min(max(y, 0), 253.9)) for x, y in q]
                    shapes.setdefault(muscle, []).append(curve(q))
        s = skin & half; s[:, W // 2 - 1] = skin[:, W // 2 - 1]
        big = outlines(s, 0.8, 4000)[0]
        q = [(50 if x > W / 2 - 4 else a, b) for (x, _), (a, b) in zip(big, to(big))]
        out[side] = {'outline': 'M' + ' L'.join(f'{a:.1f} {b:.1f}' for a, b in q) + ' Z', 'shapes': shapes}
    return out
def svg(body, side, on=(), soft=(), width=300):
    flip = lambda d: f'<g transform="translate(100 0) scale(-1 1)">{d}</g>'
    b = body[side]; h = H * S
    draw = f'<path d="{b["outline"]}" fill="#1d1d21"/>'
    for k, l in b['shapes'].items():
        c = '#3D7BFF' if k in on else '#244a99' if k in soft else '#3a3a40'
        draw += ''.join(f'<path d="{d}" fill="{c}"/>' for d in l)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 {h:.1f}" width="{width}" height="{width*h/100:.0f}">{draw}{flip(draw)}</svg>'
if __name__ == '__main__':
    all_ = {k: build(k) for k in ('neutral', 'feminine', 'masculine')}
    json.dump(all_, open('body.json', 'w'))
    page = '<body style="margin:20px;background:#0a0a0b;display:flex;gap:14px;flex-wrap:wrap">'
    for k, b in all_.items():
        page += svg(b, 'front', ('chest', 'quads', 'abs'), ('shoulders_front', 'biceps', 'adductors')) + svg(b, 'back', ('glutes', 'lats'), ('hamstrings', 'upper_back', 'triceps'))
    open('look.html', 'w', encoding='utf8').write(page)
    print({k: len(json.dumps(v)) for k, v in all_.items()}, H * S)
    page = '<body style="margin:20px;background:#0a0a0b;display:flex;gap:30px">' + svg(all_['feminine'], 'front', ('chest','quads','abs'), ('shoulders_front','biceps','adductors'), 560) + svg(all_['feminine'], 'back', ('glutes','lats'), ('hamstrings','upper_back','triceps'), 560)
    for w_ in (40, 84): page += svg(all_['neutral'], 'back', ('glutes',), ('hamstrings',), w_)
    open('big.html', 'w', encoding='utf8').write(page)

    ts = open('bodyShapes.ts', 'w', encoding='utf8', newline='')
    ts.write("""/**
 * The muscles of a person, computed from BodyParts3D, not drawn by hand: every contour is what is
 * seen of that muscle of the model from the front or from the back (scripts in docs/research/mapa).
 *
 * BodyParts3D, (c) The Database Center for Life Science licensed under CC Attribution 4.0
 * International. Changed: projected, smoothed, mirrored, and widened or narrowed for the figures.
 * Latissimus dorsi and rectus abdominis are missing from the model and were added by their
 * attachments. Not reviewed by an anatomist yet.
 *
 * The left half of the body in a 100 x 254 box; the right half is its mirror image.
 */
export const BODY_WIDTH = 100;
export const BODY_HEIGHT = 254;

type Shapes = Readonly<Record<string, readonly string[]>>;

export interface BodyShapes {
  readonly outline: { readonly front: string; readonly back: string };
  readonly front: Shapes;
  readonly back: Shapes;
}

export const FIGURES = ['neutral', 'feminine', 'masculine'] as const;
export type Figure = (typeof FIGURES)[number];

""")
    ts.write('export const SHAPES: Readonly<Record<Figure, BodyShapes>> = {\n')
    for k, b in all_.items():
        ts.write(f'  {k}: {{\n    outline: {{ front: {json.dumps(b["front"]["outline"])}, back: {json.dumps(b["back"]["outline"])} }},\n')
        for side in ('front', 'back'):
            ts.write(f'    {side}: {{\n')
            for m, l in b[side]['shapes'].items(): ts.write(f'      {m}: {json.dumps(l)},\n')
            ts.write('    },\n')
        ts.write('  },\n')
    ts.write('};\n')
