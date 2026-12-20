"""Cliff Aces の機体（glb）を立方体の並びに直す。マスコットの形に使う。

  python voxelize-plane.py <機体.glb> <出力.json> [1辺の大きさ]

機体の面に沿って点を打ち、格子の升目に入れて、升目ごとに色（明るさ、差し色）を決める。
プロペラは別に持ち、サイトで回す。出力は [x, y, z, 色] を int8 で並べて base64 にしたもの。
"""
import base64, json, struct, sys
from collections import Counter, defaultdict
import numpy as np

src, out = sys.argv[1], sys.argv[2]
H = float(sys.argv[3]) if len(sys.argv) > 3 else 0.2
b = open(src, 'rb').read()
n = struct.unpack('<I', b[12:16])[0]
g = json.loads(b[20:20 + n])
blob = b[20 + n + 8:]

def acc(i):
    a = g['accessors'][i]
    v = g['bufferViews'][a['bufferView']]
    w = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    t = {5123: '<u2', 5125: '<u4', 5126: '<f4', 5121: 'u1'}[a['componentType']]
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    s = v.get('byteStride')
    if s and s != w * np.dtype(t).itemsize:
        raw = np.frombuffer(blob, 'u1', count=s * (a['count'] - 1) + w * np.dtype(t).itemsize, offset=o)
        return np.stack([np.frombuffer(raw.tobytes(), t, count=w, offset=k * s) for k in range(a['count'])])
    return np.frombuffer(blob, t, count=a['count'] * w, offset=o).reshape(a['count'], w)

def quat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])

# 0 黒, 1 濃い灰, 2 灰, 3 明るい灰, 9 差し色。機体の赤を差し色、羽の帯とガラスを明暗に置き換える
TONE = {'Body': 9, 'Trim': 0, 'Glass': 1, 'Accent': 3, 'Metal': 2, 'Emissive': 9}
cells = {'body': defaultdict(Counter), 'prop': defaultdict(Counter)}
hub = None
for nd in g['nodes']:
    if 'mesh' not in nd or nd['name'] == 'Gear':
        continue
    R = quat(nd.get('rotation', [0, 0, 0, 1]))
    T = np.array(nd.get('translation', [0, 0, 0]))
    part = 'prop' if nd['name'] == 'Prop' else 'body'
    if part == 'prop':
        hub = T
    for p in g['meshes'][nd['mesh']]['primitives']:
        v = acc(p['attributes']['POSITION']) @ R.T + (0 if part == 'prop' else T)
        tri = v[acc(p['indices']).reshape(-1, 3)]
        tone = TONE[g['materials'][p['material']]['name']]
        area = np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1) / 2
        for t, a in zip(tri, area):
            k = max(3, int(a / (H * H) * 24))
            u = (np.arange(k) + 0.5) / k
            w = (np.arange(k) * 0.754877666) % 1
            s = np.sqrt(u)
            pts = t[0] * (1 - s)[:, None] + t[1] * (s * (1 - w))[:, None] + t[2] * (s * w)[:, None]
            for c in np.floor(pts / H).astype(int):
                cells[part][tuple(c)][tone] += a / k
res = {'size': H}
for part, d in cells.items():
    # 左右が対称になるよう、升目を x の正負でそろえる（機体だけ）
    if part == 'body':
        for c in list(d):
            d[(-1 - c[0], c[1], c[2])].update(d[c])
    # 面が升目の角をかすめただけの所は落とす
    keep = {c: t for c, t in d.items() if sum(t.values()) > H * H * 0.12}
    # 機首が +z を向くように回し、プロペラは軸を中心に置く
    a = np.array([[-c[0] - 1, c[1], -c[2] - 1, t.most_common(1)[0][0]] for c, t in sorted(keep.items())], np.int8)
    print(part, len(a), a.min(0), a.max(0), Counter(a[:, 3].tolist()))
    res[part] = base64.b64encode(a.tobytes()).decode()
res['hub'] = [round(float(-hub[0]), 3), round(float(hub[1]), 3), round(float(-hub[2]), 3)]
json.dump(res, open(out, 'w'), separators=(',', ':'))
