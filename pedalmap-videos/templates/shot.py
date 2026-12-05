"""Captura una plantilla estática (post 1080x1350). Uso: python3 templates/shot.py <post.html> <salida.jpg> [ancho alto]"""
import os, subprocess, sys
html, out = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
w, h = (sys.argv[3], sys.argv[4]) if len(sys.argv) > 4 else ("1080", "1350")
JS = r"""
const {chromium}=require('playwright');const [html,out,w,h]=process.argv.slice(1);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:+w,height:+h}});
 await p.goto('file://'+html);await p.evaluate('document.fonts.ready');await p.waitForTimeout(400);
 await p.screenshot({path:out,type:'jpeg',quality:92});await b.close()})();
"""
subprocess.run(["node", "-e", JS, html, out, w, h], check=True); print("ok", out)
