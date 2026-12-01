"""Labels of muscles seen from the front and from the back, out of the meshes of BodyParts3D."""
import glob, json, re, sys
import numpy as np
from PIL import Image
MM = 1.0  # millimetres in a pixel
GROUPS = [  # first match wins; names are those of the model, without left/right
 ('chest_upper', r'^clavicular part of pectoralis major'),
 ('chest', r'^(sternocostal|abdominal) part of pectoralis major|^pectoralis minor'),
 ('delt_front', r'^clavicular part of deltoid'),
 ('delt_side', r'^acromial part of deltoid'),
 ('delt_rear', r'^spinal part of deltoid'),
 ('traps_upper', r'^descending part of trapezius'),
 ('traps_mid', r'^transverse part of trapezius'),
 ('traps_lower', r'^ascending part of trapezius'),
 ('rhomboids', r'^rhomboid'),
 ('rotator', r'^(infraspinatus|teres minor|supraspinatus|subscapularis)'),
 ('teres_major', r'^teres major'),
 ('serratus', r'^serratus anterior'),
 ('obliques', r'^external oblique|^internal oblique'),
 ('erectors', r'^(iliocostalis|longissimus|spinalis|semispinalis thoracis|multifidus|quadratus lumborum)'),
 ('biceps', r'head of biceps brachii'),
 ('brachialis', r'^(brachialis|coracobrachialis)'),
 ('triceps', r'head of triceps brachii|^anconeus'),
 ('forearm_flex', r'(flexor carpi|palmaris longus|flexor digitorum (superficialis|profundus)|pronator teres|flexor pollicis longus|pronator quadratus)'),
 ('forearm_ext', r'(extensor carpi|extensor digitorum$|extensor digiti minimi|brachioradialis|extensor pollicis|abductor pollicis longus|supinator|extensor indicis)'),
 ('glute_max', r'^gluteus maximus'),
 ('glute_med', r'^gluteus (medius|minimus)'),
 ('tfl', r'^tensor fasciae latae'),
 ('sartorius', r'^sartorius'),
 ('rectus_fem', r'^rectus femoris'),
 ('vastus_lat', r'^vastus (lateralis|intermedius)'),
 ('vastus_med', r'^vastus medialis'),
 ('adductors', r'^(adductor (longus|brevis|magnus|minimus)|gracilis|pectineus)'),
 ('hip_flexors', r'^(iliacus|psoas)'),
 ('ham_lat', r'head of biceps femoris'),
 ('ham_med', r'^(semitendinosus|semimembranosus)'),
 ('gastroc_lat', r'^lateral head of gastrocnemius'),
 ('gastroc_med', r'^medial head of gastrocnemius'),
 ('soleus', r'^soleus|^plantaris'),
 ('tibialis', r'^(tibialis anterior|extensor digitorum longus|extensor hallucis longus)'),
 ('fibularis', r'^fibularis'),
 ('neck', r'^(sternocleidomastoid|levator scapulae|scalenus|splenius|semispinalis (capitis|cervicis)|platysma__no)'),
]
BONES = r'(femur|tibia|fibula|humerus|radius|ulna|patella|scapula|clavicle|sternum|manubrium|xiphoid|rib|vertebra|sacrum|coccyx|hip bone|ilium|pubis|ischium|mandible|cranium|parietal bone|frontal bone|occipital bone|temporal bone|maxilla|zygomatic|calcaneus|talus|phalanx|metatars|metacarp|carpal)'
NAMES = json.load(open('names.json'))
def label(name):
    n = re.sub(r'\b(left|right)\s+', '', name.lower()).strip().replace(' muscle','')
    for i, (_, p) in enumerate(GROUPS):
        if re.search(p, n): return i + 2
    if n == 'skin': return 1
    return 0
def mesh(i):
    v, f = [], []
    for line in open(glob.glob(f'x/*/{i}.obj')[0] if len(i) == 6 and glob.glob(f'x/*/{i}.obj') else glob.glob(f'x/*/*{i}.obj')[0], encoding='utf8', errors='replace'):
        if line.startswith('v '): v.append(tuple(map(float, line.split()[1:4])))
        elif line.startswith('f '): f.append([int(p.split('/')[0]) - 1 for p in line.split()[1:4]])
    return np.array(v, np.float32), np.array(f, np.int32)
XMIN, XMAX, ZMIN, ZMAX = -340, 340, -82, 1645
W, H = int((XMAX - XMIN) / MM), int((ZMAX - ZMIN) / MM)
def splat(v, f, buf):
    if len(f) == 0: return
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    size = np.maximum(np.linalg.norm(b - a, axis=1), np.linalg.norm(c - a, axis=1))
    for n in (2, 4, 8, 16, 32, 64):
        lo, hi = (n / 4) * MM if n > 2 else 0, (n / 2) * MM if n < 64 else 1e9
        pick = (size > lo) & (size <= hi)
        if not pick.any(): continue
        A, B_, C = a[pick], b[pick], c[pick]
        for i in range(n + 1):
            for j in range(n + 1 - i):
                s, t = i / n, j / n
                p = A * (1 - s - t) + B_ * s + C * t
                x = ((p[:, 0] - XMIN) / MM).astype(int); y = ((ZMAX - p[:, 2]) / MM).astype(int)
                ok = (x >= 0) & (x < W) & (y >= 0) & (y < H)
                np.minimum.at(buf, (y[ok], x[ok]), p[ok, 1])
def view(side):
    sign = 1 if side == 'front' else -1
    best = np.full((H, W), 1e9, np.float32); lab = np.zeros((H, W), np.uint8); skin = np.full((H, W), 1e9, np.float32)
    for i, (name, *_ ) in NAMES.items():
        k = label(name)
        bone = re.search(BONES, name, re.I) and not re.search(r'muscle|artery|vein|nerve|ligament|cost', name, re.I)
        if not k and not bone: continue
        v, f = mesh(i); v = v.copy(); v[:, 1] *= sign
        buf = np.full((H, W), 1e9, np.float32); splat(v, f, buf)
        if k == 1: skin = buf; continue
        win = buf < best; best[win] = buf[win]; lab[win] = k if k else 255
    np.save(f'lab_{side}.npy', lab); np.save(f'depth_{side}.npy', best); np.save(f'skin_{side}.npy', skin)
    rng = np.random.default_rng(4); pal = rng.integers(60, 255, (256, 3)).astype(np.uint8); pal[0] = 12; pal[255] = (90, 90, 90)
    img = pal[lab]; img[(lab == 0) & (skin < 1e8)] = (40, 40, 48)
    Image.fromarray(img).save(f'{side}.png')
    return lab
if __name__ == '__main__':
    used = {g: sorted({n[0] for n in NAMES.values() if label(n[0]) == i + 2}) for i, (g, _) in enumerate(GROUPS)}
    for g, n in used.items(): print(g, len(n), n[:4])
    for s in ('front', 'back'): view(s)
