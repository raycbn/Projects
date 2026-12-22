# Encargo: montar los vídeos con voz del 24, 27 y 30 de diciembre

Trabaja en `pedalmap-videos/` siguiendo su `CLAUDE.md` (sistema de calidad incluido) y lee antes `content/voz/LEEME.md`.
NO llames al TTS: usa los WAV de `content/voz/`, acelerados a 1,2x con `atempo` como `el/t1.wav`.

Tres vídeos verticales con voz, música y efectos:
1. `2026-12-24_reto-adivina-mortirolo.wav`: añade la voz al reel que ya existe (`work_src/reto_mortirolo`). Ajusta las
   escenas a la narración (puede pasar de 14 s), con la música por debajo de la voz. Nombre NUEVO:
   `pedalmap/public/social/2026-12-24/reto-adivina-mortirolo-voz.mp4` (no borres el antiguo).
2. `2026-12-27_stelvio-cima-coppi.wav`: guion en `content/borradores/2026-12-20_stelvio-cima-coppi.md`. Salida en
   `pedalmap/public/social/2026-12-27/` con portada.
3. `2026-12-30_rueda-te-debe-30.wav`: guion en `content/borradores/2026-12-16_rueda-te-debe-30.md`. Salida en
   `pedalmap/public/social/2026-12-30/` con portada.

Si una grabación no coincide con su guion (frases que faltan, mala pronunciación), dilo claramente.

Sube MP4 y portadas a `master` (autorizado), espera al Action de estáticos y comprueba que cada URL
`https://pedalmap.es/social/...` responde 200. Actualiza `content/queue.json` (estado `listo_para_publer`) y
`content/publer_pendientes.json` (en el 24, `media_url` a la versión `-voz` e `ia: true`, sin cambiar el estado).
NO programes nada en Metricool ni en ningún sitio: se programa en Publer desde otra sesión y el 24 ya está allí.

Termina con un resumen: URL de cada MP4 y portada, textos de Instagram, TikTok y YouTube con fecha y hora, y lo que
no se haya podido verificar.
