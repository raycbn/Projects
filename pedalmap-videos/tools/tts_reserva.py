#!/usr/bin/env python3
"""Voces de reserva para cuando Gemini TTS falla o se acaba la cuota gratuita (desde el 11-dic-2026).

tts.py llama a `sintetizar(texto, salida_wav, estilo, voz)` y este módulo prueba, por orden, hasta que uno funcione:

  1. Gemini TTS con el modelo de siempre y la clave GEMINI_API_KEY.
  2. Gemini TTS con OTROS modelos TTS de Google (cada modelo tiene su propia cuota diaria gratuita) y con
     GEMINI_API_KEY_2 si existe (clave gratuita de OTRO proyecto de Google = otra cuota).
  3. Google Cloud Text-to-Speech, voces Chirp 3 HD (mismos nombres de voz que Gemini: es-ES-Chirp3-HD-Puck,
     -Sadaltager…). Necesita GOOGLE_TTS_API_KEY (proyecto con la API activada y facturación; 1 M de caracteres
     gratis al mes según la página de precios).
  4. Azure Speech (nivel gratuito F0: 0,5 M de caracteres al mes). Necesita AZURE_SPEECH_KEY y AZURE_SPEECH_REGION
     y que el dominio <región>.tts.speech.microsoft.com esté permitido en la red del entorno.
  5. edge-tts (voces neuronales de Microsoft Edge, sin clave; no oficial). Necesita speech.platform.bing.com permitido.
  6. Kokoro-82M en local (Apache 2.0, sin clave ni red tras la primera descarga desde GitHub). Calidad por debajo
     de Gemini: solo como último recurso, y la autoauditoría tiene que valorarlo con el mismo listón.

Siempre escribe WAV mono a 24 kHz y deja al lado `<salida>.proveedor` con qué servicio y voz se generó, para
apuntarlo en la auditoría. Variables: TTS_RESERVA=0 desactiva las reservas (solo Gemini, como antes).
"""
import base64, json, os, subprocess, sys, time, urllib.request, urllib.error, wave

GEM = "https://generativelanguage.googleapis.com/v1beta/models"
# Voz de reserva equivalente por proveedor (Chirp 3 HD usa los mismos nombres que Gemini).
EDGE_ES = {"m": "es-ES-AlvaroNeural", "f": "es-ES-ElviraNeural"}
KOKORO_ES = {"m": "em_alex", "f": "ef_dora"}
FEMENINAS = {"Kore", "Aoede", "Leda", "Zephyr", "Autonoe", "Callirrhoe", "Despina", "Erinome", "Gacrux",
             "Laomedeia", "Pulcherrima", "Sulafat", "Vindemiatrix", "Achernar"}


def _wav24(pcm, out):
    with wave.open(out, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)


def _a_wav24(src, out):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-ar", "24000", "-ac", "1", "-sample_fmt", "s16", out],
                   check=True)


def _marca(out, proveedor):
    with open(out + ".proveedor", "w") as f:
        f.write(proveedor + "\n")
    print(f"voz generada con: {proveedor}", file=sys.stderr)


def modelos_gemini(clave):
    """Modelos TTS que ofrece Google ahora mismo (el de siempre primero)."""
    preferido = os.environ.get("TTS_MODEL", "gemini-2.5-flash-preview-tts")
    lista = [preferido]
    try:
        req = urllib.request.Request(f"{GEM}?pageSize=200", headers={"x-goog-api-key": clave})
        with urllib.request.urlopen(req, timeout=20) as r:
            for m in json.load(r).get("models", []):
                n = m["name"].split("/")[-1]
                if "tts" in n and n not in lista:
                    lista.append(n)
    except Exception:
        pass
    return lista


def gemini(texto, out, estilo, voz, clave, modelo):
    body = {"contents": [{"parts": [{"text": f"{estilo}: {texto}"}]}],
            "generationConfig": {"responseModalities": ["AUDIO"],
                                 "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voz}}}}}
    req = urllib.request.Request(f"{GEM}/{modelo}:generateContent", json.dumps(body).encode(),
                                 {"Content-Type": "application/json", "x-goog-api-key": clave})
    with urllib.request.urlopen(req, timeout=180) as r:
        d = json.load(r)
    _wav24(base64.b64decode(d["candidates"][0]["content"]["parts"][0]["inlineData"]["data"]), out)


def chirp(texto, out, estilo, voz, clave):
    body = {"input": {"text": texto}, "voice": {"languageCode": "es-ES", "name": f"es-ES-Chirp3-HD-{voz}"},
            "audioConfig": {"audioEncoding": "LINEAR16", "sampleRateHertz": 24000}}
    req = urllib.request.Request("https://texttospeech.googleapis.com/v1/text:synthesize", json.dumps(body).encode(),
                                 {"Content-Type": "application/json", "x-goog-api-key": clave})
    with urllib.request.urlopen(req, timeout=120) as r:
        audio = base64.b64decode(json.load(r)["audioContent"])
    tmp = out + ".chirp.wav"
    open(tmp, "wb").write(audio); _a_wav24(tmp, out); os.remove(tmp)


def azure(texto, out, voz_ms, clave, region):
    ssml = (f"<speak version='1.0' xml:lang='es-ES'><voice name='{voz_ms}'>"
            f"{texto.replace('&', 'y').replace('<', '').replace('>', '')}</voice></speak>")
    req = urllib.request.Request(f"https://{region}.tts.speech.microsoft.com/cognitiveservices/v1", ssml.encode(),
                                 {"Ocp-Apim-Subscription-Key": clave, "Content-Type": "application/ssml+xml",
                                  "X-Microsoft-OutputFormat": "riff-24khz-16bit-mono-pcm", "User-Agent": "yestopaso"})
    with urllib.request.urlopen(req, timeout=120) as r:
        open(out, "wb").write(r.read())


def edge(texto, out, voz_ms):
    import asyncio, edge_tts  # pip install edge-tts
    tmp = out + ".edge.mp3"
    asyncio.run(edge_tts.Communicate(texto, voz_ms).save(tmp))
    _a_wav24(tmp, out); os.remove(tmp)


def kokoro(texto, out, voz_k):
    import soundfile as sf  # pip install kokoro-onnx soundfile
    from kokoro_onnx import Kokoro
    d = os.path.expanduser("~/.cache/kokoro")
    os.makedirs(d, exist_ok=True)
    base = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
    for f in ("kokoro-v1.0.onnx", "voices-v1.0.bin"):
        if not os.path.exists(f"{d}/{f}"):
            urllib.request.urlretrieve(base + f, f"{d}/{f}")
    a, sr = Kokoro(f"{d}/kokoro-v1.0.onnx", f"{d}/voices-v1.0.bin").create(texto, voice=voz_k, speed=1.0, lang="es")
    tmp = out + ".kokoro.wav"
    sf.write(tmp, a, sr); _a_wav24(tmp, out); os.remove(tmp)


def sintetizar(texto, out, estilo, voz):
    """Prueba proveedor tras proveedor. Devuelve el nombre del que funcionó o sale con error."""
    sexo = "f" if voz in FEMENINAS else "m"
    errores = []
    claves = [k for k in (os.environ.get("GEMINI_API_KEY"), os.environ.get("GEMINI_API_KEY_2")) if k]
    reserva = os.environ.get("TTS_RESERVA", "1") != "0"
    for n, clave in enumerate(claves):
        modelos = modelos_gemini(clave) if reserva else [os.environ.get("TTS_MODEL", "gemini-2.5-flash-preview-tts")]
        for modelo in modelos:
            for intento in range(2):
                try:
                    gemini(texto, out, estilo, voz, clave, modelo)
                    p = f"gemini:{modelo}:{voz}" + (" (clave 2)" if n else "")
                    _marca(out, p); return p
                except urllib.error.HTTPError as e:
                    errores.append(f"gemini {modelo} clave{n + 1}: HTTP {e.code}")
                    if e.code == 429 and intento == 0 and "PerDay" not in e.read().decode(errors="ignore"):
                        time.sleep(40); continue  # límite por minuto: esperar y repetir una vez
                    break  # 429 diario, 404 (modelo retirado) u otro: siguiente modelo
                except Exception as e:  # red, respuesta sin audio…
                    errores.append(f"gemini {modelo}: {e}"); break
            if not reserva:
                break
    if not reserva:
        raise SystemExit("TTS falló (solo Gemini): " + "; ".join(errores))
    pasos = []
    if os.environ.get("GOOGLE_TTS_API_KEY"):
        pasos.append((f"google-chirp3hd:{voz}",
                      lambda: chirp(texto, out, estilo, voz, os.environ["GOOGLE_TTS_API_KEY"])))
    if os.environ.get("AZURE_SPEECH_KEY"):
        pasos.append((f"azure:{EDGE_ES[sexo]}", lambda: azure(texto, out, EDGE_ES[sexo], os.environ["AZURE_SPEECH_KEY"],
                                                              os.environ.get("AZURE_SPEECH_REGION", "westeurope"))))
    pasos.append((f"edge-tts:{EDGE_ES[sexo]}", lambda: edge(texto, out, EDGE_ES[sexo])))
    if os.environ.get("TTS_KOKORO", "1") != "0":
        pasos.append((f"kokoro:{KOKORO_ES[sexo]} (calidad inferior, revisar)", lambda: kokoro(texto, out, KOKORO_ES[sexo])))
    for nombre, f in pasos:
        try:
            f(); _marca(out, nombre); return nombre
        except Exception as e:
            errores.append(f"{nombre}: {str(e)[:120]}")
    raise SystemExit("TTS falló con todos los proveedores: " + "; ".join(errores))


def estado():
    """Resumen para --check: qué reservas están disponibles en este entorno (sin gastar cuota)."""
    lineas = []
    for var in ("GEMINI_API_KEY", "GEMINI_API_KEY_2", "GOOGLE_TTS_API_KEY", "AZURE_SPEECH_KEY"):
        lineas.append(f"  {var}: {'sí' if os.environ.get(var) else 'no'}")
    if os.environ.get("GEMINI_API_KEY"):
        lineas.append("  modelos TTS de Gemini disponibles: " + ", ".join(modelos_gemini(os.environ["GEMINI_API_KEY"])))
    for mod, nombre in (("edge_tts", "edge-tts"), ("kokoro_onnx", "Kokoro")):
        try:
            __import__(mod); lineas.append(f"  {nombre}: instalado")
        except ImportError:
            lineas.append(f"  {nombre}: no instalado (pip install --break-system-packages "
                          f"{'edge-tts' if mod == 'edge_tts' else 'kokoro-onnx soundfile'})")
    return "\n".join(lineas)
