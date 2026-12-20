"""WAZA Annotator の1回分の撮影（2台のスマホ）から、サイトで流す素材を作る。

  python build-waza-motion.py <run のフォルダ> <出力先フォルダ>

出力:
  waza-motion.bin   両手の表面（778頂点）と関節21点の動き。手ごとに平均・基底・係数へ分けて縮める
  waza-motion.json  bin の並びと、カメラの位置・向き
  waza-joints.json  マスコットの手の形に使う関節の動き
  waza-cams.mp4     2台の映像を左右に並べ、3Dの関節をカメラへ投影し直した線を重ねたもの
waza-motion.* は公開しない（local/waza に置き、scripts/render-waza で撮った映像だけをサイトに置く）。
3Dと映像は同じコマ番号で作り、最後の14コマを始まりの直前へなじませて、切れ目なくくり返せるようにする。
"""
import base64, json, os, subprocess, sys
import cv2
import numpy as np
from scipy.signal import medfilt, savgol_filter

run, out = sys.argv[1], sys.argv[2]
F0, F1, FADE, FPS = 126, 446, 14, 30
TIPS = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 5), (5, 6), (6, 7), (7, 8), (5, 9), (9, 10), (10, 11), (11, 12),
        (9, 13), (13, 14), (14, 15), (15, 16), (13, 17), (0, 17), (17, 18), (18, 19), (19, 20)]

# ── 両手を読み、跳んだコマを前後から引き直してならす ──
lo, hi = F0 - 60, F1 + 60
hands = {'Left': [], 'Right': []}
faces = {}
for f in range(lo, hi):
    d = json.load(open(f'{run}/reconstruction/anyhand_adaptive/{f:06d}.json'))
    got = {h['handedness']: h for h in d['instances'] if h.get('mesh')}
    for s in hands:
        m = got[s]['mesh']
        hands[s].append(np.array(m['vertices'] + m['joints'], np.float64))
        faces[s] = np.array(m['faces'], np.uint16)

def steady(x):
    n = len(x)
    c = x.mean(1)
    ref = np.stack([medfilt(c[:, k], 9) for k in range(3)], 1)
    good = np.where(np.linalg.norm(c - ref, axis=1) < 0.008)[0]
    y = x.reshape(n, -1)
    y = np.stack([np.interp(np.arange(n), good, y[good, i]) for i in range(y.shape[1])], 1)
    y = np.stack([medfilt(y[:, i], 5) for i in range(y.shape[1])], 1)
    return savgol_filter(y, 13, 2, axis=0, mode='mirror').reshape(x.shape)

def looped(x):
    a = x[F0 - lo:F1 - lo].copy()
    pre = x[F0 - FADE - lo:F0 - lo]
    w = (0.5 - 0.5 * np.cos(np.pi * (np.arange(FADE) + 1) / (FADE + 1))).reshape(-1, 1, 1)
    a[-FADE:] = a[-FADE:] * (1 - w) + pre * w
    return a

S = {s: steady(np.stack(v)) for s, v in hands.items()}

# ── 板の座標から、上が +y の座標へ ──
cfg = json.load(open(f'{run}/config.json'))['calibration']
Rb, tb = np.array(cfg['board_pose']['R']), np.array(cfg['board_pose']['t'])
Rab, tab = np.array(cfg['R']), np.array(cfg['t'])
cams = {'A': (Rb, tb), 'B': (Rab @ Rb, Rab @ tb + tab)}  # 板 → カメラ
pos = {k: -R.T @ t for k, (R, t) in cams.items()}
fwd = {k: R[2] for k, (R, t) in cams.items()}
# 2台とも横向きに水平に置いたので、それぞれの横軸に直交する向きを上とする
up = np.cross(cams['A'][0][0], cams['B'][0][0])
up /= np.linalg.norm(up)
if up @ (-cams['A'][0][1]) < 0:
    up = -up
mid = np.concatenate([S['Left'], S['Right']], 1)[F0 - lo:F1 - lo].reshape(-1, 3).mean(0)
front = (pos['A'] + pos['B']) / 2 - mid
front -= up * (front @ up)
front /= np.linalg.norm(front)
right = np.cross(up, front)
M = np.stack([right, up, front])  # 行が新しい x, y, z
to = lambda p: (p - mid) @ M.T
print('up と各カメラの上のずれ(度)', {k: round(float(np.degrees(np.arccos(np.clip(up @ -R[1], -1, 1)))), 1) for k, (R, t) in cams.items()})
print('カメラの位置(m)', {k: np.round(to(p), 2).tolist() for k, p in pos.items()})

# ── 縮めて書き出す ──
K = 28
blob, info = bytearray(), []
for s in ('Left', 'Right'):
    x = to(looped(S[s]))
    c = x.mean(1, keepdims=True)
    y = (x - c).reshape(len(x), -1)
    m = y.mean(0)
    U, sv, Vt = np.linalg.svd(y - m, full_matrices=False)
    coef, base = U[:, :K] * sv[:K], Vt[:K]
    # 係数は行ごと、基底は列ごとに 16bit へ
    qb = np.abs(base).max(1) / 32767
    qc = np.abs(coef).max(0) / 32767
    Bq, Cq = np.round(base / qb[:, None]).astype('<i2'), np.round(coef / qc[None]).astype('<i2')
    rec = (Cq * qc) @ (Bq * qb[:, None]) + m
    err = np.linalg.norm((rec - y).reshape(len(x), -1, 3), axis=2) * 1000
    print(s, 'ずれ(mm) 中央', round(float(np.median(err)), 3), '最大', round(float(err.max()), 2))
    h = {'label': s, 'scaleBase': (qb * 1).tolist(), 'scaleCoef': (qc * 1).tolist()}
    for name, a in (('mean', m.astype('<f4')), ('center', c.reshape(-1, 3).astype('<f4')), ('base', Bq), ('coef', Cq), ('faces', faces[s].astype('<u2'))):
        while len(blob) % 4:
            blob.append(0)
        h[name] = len(blob)
        blob += a.tobytes()
    info.append(h)
open(f'{out}/waza-motion.bin', 'wb').write(blob)
floor = min(float(to(looped(S[s]))[..., 1].min()) for s in S)
json.dump({'frames': F1 - F0, 'fps': FPS, 'points': 799, 'bases': K, 'faces': len(faces['Left']), 'floor': round(floor, 4), 'hands': info,
           'cameras': {k: {'p': np.round(to(pos[k]), 4).tolist(), 'f': np.round(fwd[k] @ M.T, 4).tolist()} for k in pos}},
          open(f'{out}/waza-motion.json', 'w'), separators=(',', ':'))
print('bin', len(blob) // 1024, 'KB')

# ── マスコット用に、関節21点だけを4コマおきに取り出す（左手、右手の順） ──
j = np.concatenate([to(looped(S[s]))[::4, 778:] for s in ('Left', 'Right')], 1)
js = np.abs(j).max() / 32767
json.dump({'frames': len(j), 'fps': FPS / 4, 'scale': js, 'joints': base64.b64encode(np.round(j / js).astype('<i2').tobytes()).decode()},
          open(f'{out}/waza-joints.json', 'w'), separators=(',', ':'))

# ── 2台の映像に、3Dの関節を投影し直した線を重ねる ──
W, H = 1076, 808
CROP = {'A': (10, 60), 'B': (844, 110)}
COL = {'Left': (255, 255, 255), 'Right': (28, 74, 255)}
def view(k, f):
    # 実写は白黒にして、重ねる線の色を見分けやすくする
    g = cv2.cvtColor(cv2.imread(f'{run}/frames/{k}/{f:06d}.jpg'), cv2.COLOR_BGR2GRAY)
    im = cv2.cvtColor(cv2.convertScaleAbs(g, alpha=0.86, beta=-6), cv2.COLOR_GRAY2BGR)
    R, t = cams[k]
    cal = cfg[k]
    ov = im.copy()
    for s in ('Left', 'Right'):
        P = S[s][f - lo][778:]
        uv, _ = cv2.projectPoints(P, cv2.Rodrigues(R)[0], t, np.array(cal['K']), np.array(cal['dist']))
        uv = (uv.reshape(-1, 2) * 16).astype(int)
        for a, b in TIPS:
            cv2.line(ov, tuple(uv[a]), tuple(uv[b]), (20, 20, 20), 9, cv2.LINE_AA, 4)
        for a, b in TIPS:
            cv2.line(ov, tuple(uv[a]), tuple(uv[b]), COL[s], 5, cv2.LINE_AA, 4)
        for p in uv:
            cv2.circle(ov, tuple(p), 8 * 16, (20, 20, 20), -1, cv2.LINE_AA, 4)
            cv2.circle(ov, tuple(p), 6 * 16, COL[s], -1, cv2.LINE_AA, 4)
    im = cv2.addWeighted(ov, 0.85, im, 0.15, 0)
    x, y = CROP[k]
    return cv2.resize(im[y:y + H, x:x + W], (640, 480), interpolation=cv2.INTER_AREA)

p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '1280x480', '-r', str(FPS), '-i', '-', '-an',
                      '-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-g', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'{out}/waza-cams.mp4'], stdin=subprocess.PIPE)
n = F1 - F0
for i in range(n):
    fr = np.hstack([view(k, F0 + i) for k in 'AB'])
    j = i - (n - FADE)
    if j >= 0:
        w = 0.5 - 0.5 * np.cos(np.pi * (j + 1) / (FADE + 1))
        fr = cv2.addWeighted(np.hstack([view(k, F0 - FADE + j) for k in 'AB']), w, fr, 1 - w, 0)
    if i == 0:
        cv2.imwrite(f'{out}/waza-cams.jpg', fr, [cv2.IMWRITE_JPEG_QUALITY, 82])
    p.stdin.write(fr.tobytes())
p.stdin.close(); p.wait()
print('mp4', os.path.getsize(f'{out}/waza-cams.mp4') // 1024, 'KB')
