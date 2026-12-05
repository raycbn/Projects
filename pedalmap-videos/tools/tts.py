#!/usr/bin/env python3
"""Genera la narración con Gemini TTS (voz fija de PedalMap, estilo alegre y rápido, español de España).

Uso (dentro de work/<slug>/):  python3 ../../tools/tts.py <parte> [<parte> ...]
Lee el texto de lines.py (T[parte] = lista de frases) y escribe el/<parte>.wav (24 kHz mono).

La clave va en la variable de entorno GEMINI_API_KEY (variables del entorno de la nube).
Comprobar red y clave sin gastar cuota: python3 tools/tts.py --check
Límite gratuito: ~10 peticiones/día -> 1 petición por parte, sin reintentos innecesarios.
"""
import base64, json, os, sys, time, urllib.request, wave, importlib.util

MODEL = os.environ.get("TTS_MODEL", "gemini-2.5-flash-preview-tts")
VOICE = os.environ.get("TTS_VOICE", "Sadaltager")
STYLE = ("Lee esto rápido y con mucha energía, como un divulgador alegre de curiosidades de ciclismo en TikTok, "
         "con acento de España (castellano), tono cercano y sonriente, como quien le cuenta algo sorprendente a un amigo, "
         "sin pausas dramáticas ni tono de misterio")
STYLE_CURIO = STYLE
SPEED = float(os.environ.get("TTS_SPEED", "1.2"))  # se aplica con ffmpeg atempo al wav final
# Variación entre historias (evita parecer plantilla): TTS_STYLE sustituye el estilo entero.
if os.environ.get("TTS_STYLE"):
    STYLE = STYLE_CURIO = os.environ["TTS_STYLE"]

def tts(text, out, style):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"
    body = {"contents": [{"parts": [{"text": f"{style}: {text}"}]}],
            "generationConfig": {"responseModalities": ["AUDIO"],
                                 "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": VOICE}}}}}
    hdr = {"Content-Type": "application/json"}
    if os.environ.get("GEMINI_API_KEY"):
        hdr["x-goog-api-key"] = os.environ["GEMINI_API_KEY"]
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, json.dumps(body).encode(), hdr)
            try:
                with urllib.request.urlopen(req, timeout=180) as r:
                    d = json.load(r)
            except urllib.error.URLError as e:
                if not isinstance(e, urllib.error.HTTPError) and "403" in str(e.reason):
                    raise SystemExit(
                        "TTS bloqueado: el proxy de red de este entorno no permite generativelanguage.googleapis.com "
                        "(403). Solución: en claude.ai > Ajustes > Capacidades, añadir ese dominio a los dominios "
                        "permitidos (en planes Team/Enterprise lo hace el admin). Mientras, generar la voz en el "
                        "navegador (aistudio.google.com) en una sesión interactiva.")
                raise
            pcm = base64.b64decode(d["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])
            with wave.open(out, "wb") as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)
            if abs(SPEED - 1.0) > 0.01:
                import subprocess, shutil
                tmp = out + ".tmp.wav"
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out, "-af", f"atempo={SPEED}", "-ar", "24000",
                                "-ac", "1", tmp], check=True)
                shutil.move(tmp, out)
            print(out, round(len(pcm) / 48000 / SPEED, 1), "s")
            return
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:300]
            print("HTTP", e.code, msg, file=sys.stderr)
            if e.code == 429 and attempt < 2:
                time.sleep(40); continue
            raise
    raise SystemExit("TTS falló")

def spoken_text(lines, p):
    """Frases de la parte p con SPOKEN aplicado. SPOKEN admite {texto: pronunciación}
    o {parte: {índice_de_frase: frase_hablada}} (formato de los ejemplos de curiosidades)."""
    frases = list(lines.T[p])
    sp = getattr(lines, "SPOKEN", {})
    if isinstance(sp.get(p), dict):
        for i, f in sp[p].items():
            frases[int(i)] = f
    text = " ".join(frases)
    for a, b in sp.items():
        if isinstance(b, str):
            text = text.replace(a, b)
    return text

def check():
    """Comprueba red + clave sin gastar cuota de TTS. Sale con 0 si todo está bien."""
    hdr = {}
    if os.environ.get("GEMINI_API_KEY"):
        hdr["x-goog-api-key"] = os.environ["GEMINI_API_KEY"]
    req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}", headers=hdr)
    try:
        urllib.request.urlopen(req, timeout=20).read()
        print("TTS OK: red y clave correctas"); sys.exit(0)
    except urllib.error.HTTPError as e:
        k = os.environ.get("GEMINI_API_KEY", "")
        limpia = k.strip().strip('"').strip("'")
        extra = ", con espacios o comillas de sobra" if k and k != limpia else ""
        estado = (f"la variable GEMINI_API_KEY SI llega ({len(k)} caracteres, empieza por {k[:4]}{extra})"
                  if k else "la variable GEMINI_API_KEY NO llega a esta sesion")
        try:
            detalle = e.read().decode()[:300].replace("\n", " ")
        except Exception:
            detalle = ""
        sys.exit(f"TTS: HTTP {e.code}; {estado}. Respuesta de Google: {detalle}")
    except urllib.error.URLError as e:
        sys.exit(f"TTS: la red no llega a Google ({e.reason}). Añadir generativelanguage.googleapis.com en "
                 "claude.ai > Ajustes > Capacidades (dominios permitidos).")

if __name__ == "__main__":
    if sys.argv[1:] == ["--check"]:
        check()
    spec = importlib.util.spec_from_file_location("lines", "lines.py")
    lines = importlib.util.module_from_spec(spec); spec.loader.exec_module(lines)
    curio = os.environ.get("TTS_KIND") == "curio"
    os.makedirs("el", exist_ok=True)
    for p in sys.argv[1:]:
        text = spoken_text(lines, p)
        tts(text, f"el/{p}.wav", STYLE_CURIO if curio else STYLE)
