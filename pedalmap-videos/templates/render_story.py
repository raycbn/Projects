"""Renderiza una historia (1080x1920) a JPG. Uso: python3 templates/render_story.py <historia.html> <salida.jpg>
Necesita @fontsource/baloo-2 y @fontsource/nunito en node_modules junto al html, y playwright (node)."""
import os, subprocess, sys
html, out = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
JS = r"""
const {chromium}=require('playwright');const [html,out]=process.argv.slice(1);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
 await p.goto('file://'+html);await p.evaluate('document.fonts.ready');await p.waitForTimeout(500);
 await (await p.$('#s')).screenshot({path:out,type:'jpeg',quality:90});await b.close()})();
"""
subprocess.run(["node", "-e", JS, html, out], check=True); print("ok", out)
