"""Crea el vídeo de presentación (MP4) con ffmpeg: escenas + narración + subtítulos.

Uso: backend\\.venv\\Scripts\\python video\\hacer_video.py
Salida: video/ORGANISMO_presentacion.mp4
"""
import json
import re
import subprocess
import wave
from pathlib import Path

import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFont

VIDEO = Path(__file__).resolve().parent
TMP = VIDEO / "tmp" / "cuadros"
TMP.mkdir(parents=True, exist_ok=True)
for f in TMP.glob("*"):
    f.unlink()
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
ORDEN = ["portada", "problema", "ataque", "solucion", "innovacion", "funciona", "demo", "resultados", "cierre"]
PAUSA = 0.6  # segundos de silencio entre escenas
guion = {e["escena"]: e["texto"] for e in json.loads((VIDEO / "guion.json").read_text(encoding="utf-8"))}
fuente_ruta = next((p for p in (r"C:\Windows\Fonts\seguisb.ttf", r"C:\Windows\Fonts\segoeui.ttf", r"C:\Windows\Fonts\arial.ttf") if Path(p).exists()))
FUENTE = ImageFont.truetype(fuente_ruta, 40)


def duracion(wav):
    with wave.open(str(wav)) as w:
        return w.getnframes() / w.getframerate()


def frases(texto):
    salida = []
    for p in (x.strip() for x in re.split(r"(?<=[.:?!])\s+", texto) if x.strip()):
        if len(p) > 110:
            c = p.rfind(",", 0, len(p) // 2 + 20)
            if c > 30:
                salida += [p[: c + 1], p[c + 1:].strip()]
                continue
        salida.append(p)
    return salida


def con_subtitulo(base: Path, texto: str, destino: Path):
    im = Image.open(base).convert("RGB").resize((1920, 1080))
    d = ImageDraw.Draw(im, "RGBA")
    # partir en líneas de hasta ~1450 px
    palabras, lineas, actual = texto.split(), [], ""
    for p in palabras:
        prueba = (actual + " " + p).strip()
        if d.textlength(prueba, font=FUENTE) > 1450 and actual:
            lineas.append(actual)
            actual = p
        else:
            actual = prueba
    lineas.append(actual)
    alto_linea = 52
    alto = alto_linea * len(lineas) + 36
    ancho = max(d.textlength(l, font=FUENTE) for l in lineas) + 64
    x0, y1 = (1920 - ancho) / 2, 1080 - 40
    d.rounded_rectangle((x0, y1 - alto, x0 + ancho, y1), radius=22, fill=(10, 22, 56, 215))
    for i, l in enumerate(lineas):
        w = d.textlength(l, font=FUENTE)
        d.text(((1920 - w) / 2, y1 - alto + 16 + i * alto_linea), l, font=FUENTE, fill=(255, 255, 255))
    im.save(destino, quality=92)


# ------------------------------------------------------------------ cuadros con su duración
lista = []  # (archivo, segundos)
n = 0
cuadros_demo = sorted((VIDEO / "demo_frames").glob("*.png"))
for escena in ORDEN:
    seg = duracion(VIDEO / "audio" / f"{escena}.wav")
    partes = frases(guion[escena])
    total = sum(len(p) for p in partes)
    t = 0.0
    for k, p in enumerate(partes):
        d = seg * len(p) / total + (PAUSA if k == len(partes) - 1 else 0)
        if escena == "demo":
            # reparte los fotogramas reales de la demo a lo largo de la frase
            ini = int(len(cuadros_demo) * t / seg)
            fin = max(ini + 1, int(len(cuadros_demo) * (t + seg * len(p) / total) / seg))
            sub = cuadros_demo[ini:fin]
            for c in sub:
                out = TMP / f"{n:04d}.jpg"
                con_subtitulo(c, p, out)
                lista.append((out, d / len(sub)))
                n += 1
        else:
            out = TMP / f"{n:04d}.jpg"
            con_subtitulo(VIDEO / "escenas" / f"{escena}.png", p, out)
            lista.append((out, d))
            n += 1
        t += seg * len(p) / total

concat = VIDEO / "tmp" / "cuadros.txt"
with open(concat, "w", encoding="utf-8") as f:
    for archivo, d in lista:
        f.write(f"file '{archivo.as_posix()}'\nduration {d:.3f}\n")
    f.write(f"file '{lista[-1][0].as_posix()}'\n")

# ------------------------------------------------------------------ audio: escenas con una pausa entre ellas
audio_txt = VIDEO / "tmp" / "audio.txt"
silencio = VIDEO / "tmp" / "silencio.wav"
with wave.open(str(VIDEO / "audio" / "portada.wav")) as w:
    params = w.getparams()
with wave.open(str(silencio), "wb") as s:
    s.setparams(params)
    s.writeframes(b"\x00" * int(params.framerate * PAUSA) * params.sampwidth * params.nchannels)
with open(audio_txt, "w", encoding="utf-8") as f:
    for escena in ORDEN:
        f.write(f"file '{(VIDEO / 'audio' / f'{escena}.wav').as_posix()}'\nfile '{silencio.as_posix()}'\n")

salida = VIDEO / "ORGANISMO_presentacion.mp4"
cmd = [FFMPEG, "-y", "-f", "concat", "-safe", "0", "-i", str(concat), "-f", "concat", "-safe", "0", "-i", str(audio_txt),
       "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "20",
       "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(salida)]
subprocess.run(cmd, check=True, capture_output=True)
print("LISTO", salida, round(salida.stat().st_size / 1e6, 1), "MB")
