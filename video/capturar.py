"""Genera una imagen 1920x1080 por escena del vídeo a partir de las diapositivas.

Uso: backend\\.venv\\Scripts\\python video\\capturar.py <carpeta_diapositivas>
"""
import re
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
VIDEO = RAIZ / "video"
DECK = Path(sys.argv[1])
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
CUERPO = RAIZ / "frontend" / "public" / "cuerpo"
BLOBS = {
    "6080e91bc6581b8cea227645dfcddda6": RAIZ / "frontend" / "public" / "inicio" / "laboratorio.webp",
    "4042fec2091fd86ab5ea754328abae4d": CUERPO / "cerebro.png",
    "a67ed24f5bd1f9322cdf39ac7f602375": CUERPO / "corazon.png",
    "79b070eb404395aba75a7c3431d1212e": CUERPO / "higado.png",
    "2cde4b5fa170b8bd5b59c57572892ea7": CUERPO / "estomago.png",
    "8a8a20890d4687fa1a7971ea84e1fcff": CUERPO / "rinones.png",
}
ESCENAS = {
    "portada": DECK / "project/slides/portada.html",
    "problema": DECK / "project/slides/problema.html",
    "ataque": VIDEO / "escena_ataque.html",
    "solucion": DECK / "project/slides/solucion.html",
    "innovacion": DECK / "project/slides/innovacion.html",
    "funciona": DECK / "project/slides/funciona.html",
    "resultados": DECK / "project/slides/resultados.html",
    "cierre": DECK / "project/slides/cierre.html",
}

css = (DECK / "project/deck.css").read_text(encoding="utf-8")
salida = VIDEO / "escenas"
salida.mkdir(exist_ok=True)
tmp = VIDEO / "tmp"
tmp.mkdir(exist_ok=True)

for nombre, archivo in ESCENAS.items():
    html = archivo.read_text(encoding="utf-8")
    html = re.sub(r"<aside>.*?</aside>", "", html, flags=re.S)
    for blob, ruta in BLOBS.items():
        html = html.replace(f"/_blob/{blob}", ruta.as_uri())
    pagina = f"""<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400..700&family=Inter:wght@400..700&display=swap" rel="stylesheet">
<style>html,body{{margin:0;width:1920px;height:1080px;overflow:hidden}} section{{width:1920px;height:1080px;box-sizing:border-box}}
{css}
*{{animation:none!important}}</style></head><body>{html}</body></html>"""
    p = tmp / f"{nombre}.html"
    p.write_text(pagina, encoding="utf-8")
    png = salida / f"{nombre}.png"
    subprocess.run([EDGE, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                    "--window-size=1920,1080", "--virtual-time-budget=4000", f"--screenshot={png}", p.as_uri()],
                   check=False, capture_output=True, timeout=60)
    print(nombre, png.exists())
