"""Graba la demo real (fotogramas PNG) con Edge sin interfaz vía DevTools.

Requiere el backend corriendo en http://127.0.0.1:8002 con la web compilada.
Uso: backend\\.venv\\Scripts\\python video\\grabar_demo.py
"""
import asyncio
import base64
import json
import subprocess
import time
import urllib.request
from pathlib import Path

import websockets

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
BASE = "http://127.0.0.1:8002"
SALIDA = Path(__file__).resolve().parent / "demo_frames"
SALIDA.mkdir(exist_ok=True)
for f in SALIDA.glob("*.png"):
    f.unlink()

perfil = Path(__file__).resolve().parent / "tmp" / "perfil_edge"
proc = subprocess.Popen([EDGE, "--headless=new", "--remote-debugging-port=9333", "--window-size=1920,1080",
                         "--force-device-scale-factor=1", "--hide-scrollbars", f"--user-data-dir={perfil}", "about:blank"])
time.sleep(3)


def post(ruta):
    urllib.request.urlopen(urllib.request.Request(BASE + ruta, method="POST", data=b""), timeout=10).read()


async def main():
    tabs = json.loads(urllib.request.urlopen("http://127.0.0.1:9333/json").read())
    ws_url = next(t["webSocketDebuggerUrl"] for t in tabs if t["type"] == "page")
    async with websockets.connect(ws_url, max_size=50_000_000) as ws:
        n = 0

        async def cmd(metodo, params=None):
            nonlocal n
            n += 1
            mi_id = n
            await ws.send(json.dumps({"id": mi_id, "method": metodo, "params": params or {}}))
            while True:
                r = json.loads(await ws.recv())
                if r.get("id") == mi_id:
                    return r.get("result", {})

        await cmd("Emulation.setDeviceMetricsOverride", {"width": 1920, "height": 1080, "deviceScaleFactor": 1, "mobile": False})
        await cmd("Page.enable")
        await cmd("Page.navigate", {"url": BASE + "/?vista=organismo"})
        await asyncio.sleep(4)
        post("/api/reiniciar")
        await asyncio.sleep(1)
        cuadro = 0

        async def grabar(segundos, intervalo=0.25):
            nonlocal cuadro
            fin = time.time() + segundos
            while time.time() < fin:
                t0 = time.time()
                r = await cmd("Page.captureScreenshot", {"format": "png"})
                (SALIDA / f"f{cuadro:04d}.png").write_bytes(base64.b64decode(r["data"]))
                cuadro += 1
                await asyncio.sleep(max(0, intervalo - (time.time() - t0)))

        post("/api/escenario/infiltracion")
        await grabar(9)
        post("/api/escenario/ataque")
        await grabar(13)
        print("fotogramas:", cuadro)


asyncio.run(main())
proc.terminate()
