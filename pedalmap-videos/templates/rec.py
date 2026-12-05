"""Graba una animación HTML con window.render(t) a mp4 (sin voz). Usa el Playwright de Node del entorno.
Uso: python3 templates/rec.py <reel.html> <salida.mp4> <duración_s>"""
import os, shutil, subprocess, sys, tempfile
html, out, dur = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]), float(sys.argv[3]); fps = 30
d = tempfile.mkdtemp(prefix="frames_")
JS = r"""
const {chromium}=require('playwright');const [html,d,n,fps]=process.argv.slice(1);
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1080,height:1920}});
 await pg.goto('file://'+html);await pg.evaluate('document.fonts.ready');await pg.waitForTimeout(500);
 for(let i=0;i<+n;i++){await pg.evaluate(`render(${i/+fps})`);await pg.screenshot({path:`${d}/${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:92})}
 await b.close()})();
"""
subprocess.run(["node", "-e", JS, html, d, str(int(dur * fps)), str(fps)], check=True)
os.system(f"ffmpeg -y -loglevel error -framerate {fps} -i {d}/%04d.jpg -f lavfi -i anullsrc=r=44100:cl=stereo -shortest "
          f"-c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -c:a aac -movflags +faststart {out}")
shutil.rmtree(d, ignore_errors=True); print("ok", out)
