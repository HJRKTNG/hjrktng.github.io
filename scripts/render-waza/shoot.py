"""WAZAの手の3Dを向きごとに撮り、サイトに置く映像を作る。

  npm run dev を動かしたまま、websocket-client の入った python で:
  python shoot.py <作業フォルダ> [orbit] [turn] [still]

出力（public/media/waza/）:
  orbit.mp4       自動で回る映像
  turn.mp4        30方向を並べた映像（引いて回している間に使う）
  v00.mp4〜v29.mp4  1方向ずつの映像（向きが決まったあとに使う）
3Dのデータ（local/waza）は公開しない。
"""
import json, os, subprocess, sys, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import websocket

CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
work, jobs = sys.argv[1], sys.argv[2:] or ['orbit', 'turn', 'still']
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/media/waza')
os.makedirs(out, exist_ok=True)
CRF = {'orbit': '26', 'turn': '31'}
enc, got, lock = {}, {}, threading.Lock()

def encoder(name):
    if name not in enc:
        enc[name] = subprocess.Popen(
            ['ffmpeg', '-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '15' if name == 'turn' else '30', '-c:v', 'png', '-i', '-',
             '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slower', '-crf', CRF.get(name, '28'),
             '-g', '30' if name == 'turn' else '60', '-refs', '3', *(['-level', '5.1'] if name == 'turn' else []), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart',
             os.path.join(out, name + '.mp4')], stdin=subprocess.PIPE)
    return enc[name]

class H(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(204); self.cors(); self.end_headers()
    def cors(self):
        self.send_header('Access-Control-Allow-Origin', 'http://localhost:5173')
        self.send_header('Access-Control-Allow-Headers', '*')
    def do_POST(self):
        name, i = self.path[1:].split('/')
        body = self.rfile.read(int(self.headers['Content-Length']))
        with lock:
            if int(i) == got.get(name, 0) and len(body) == int(self.headers['Content-Length']):
                encoder(name).stdin.write(body)
                got[name] = int(i) + 1
        self.send_response(200); self.cors(); self.send_header('Content-Length', '0'); self.end_headers()
    def log_message(self, *a): pass

srv = ThreadingHTTPServer(('127.0.0.1', 5199), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
chrome = subprocess.Popen([CHROME, '--headless=new', '--remote-debugging-port=9351', f'--user-data-dir={work}/chrome-waza', '--use-angle=metal', 'about:blank'],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    for _ in range(60):
        try:
            page = next(t for t in json.load(urllib.request.urlopen('http://127.0.0.1:9351/json')) if t['type'] == 'page'); break
        except Exception: time.sleep(0.2)
    ws = websocket.create_connection(page['webSocketDebuggerUrl'], suppress_origin=True)
    k = 0
    def call(method, **p):
        global k
        k += 1
        ws.send(json.dumps({'id': k, 'method': method, 'params': p}))
        while True:
            m = json.loads(ws.recv())
            if m.get('id') == k: return m.get('result', {})
    def js(e):
        r = call('Runtime.evaluate', expression=e, awaitPromise=True, returnByValue=True)
        if 'exceptionDetails' in r: raise SystemExit(json.dumps(r['exceptionDetails'])[:800])
        return r['result'].get('value')
    call('Page.enable'); call('Page.navigate', url='http://localhost:5173/scripts/render-waza/index.html')
    for _ in range(60):
        if js('!!window.ready'): break
        time.sleep(0.3)
    else: raise SystemExit('撮影用のページが開かなかった')
    print(js('window.info'))
    CMD = {'orbit': 'orbit(1280,800)', 'turn': 'turn(6,640,400,2)', 'still': 'still(1280,800)'}
    for j in jobs:
        t = time.time(); print(j, js(CMD[j]), round(time.time() - t), '秒', flush=True)
finally:
    chrome.kill()
    for p in enc.values():
        p.stdin.close(); p.wait()
