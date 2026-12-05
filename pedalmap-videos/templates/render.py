"""Renderiza las 7 slides de un carrusel (usa el Playwright de Node que ya trae el entorno).
Uso: python3 templates/render.py <carousel.html> <prefijo_salida>   (p. ej. .../2026-12-11/c02-puertos -> c02-puertos-1.jpg ... -7.jpg)
Las fuentes se buscan en node_modules/ junto al html (npm i @fontsource/baloo-2 @fontsource/nunito)."""
import os, subprocess, sys
html, out = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
JS = r"""
const {chromium}=require('playwright');const [html,out]=process.argv.slice(1);
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1200,height:1500}});
 await pg.goto('file://'+html);await pg.evaluate('document.fonts.ready');await pg.waitForTimeout(800);
 for(let i=1;i<=7;i++)await pg.locator('#s'+i).screenshot({path:`${out}-${i}.jpg`,type:'jpeg',quality:92});
 await b.close()})();
"""
subprocess.run(["node", "-e", JS, html, out], check=True)
print("ok", out + "-[1..7].jpg")
