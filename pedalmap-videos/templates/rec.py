import asyncio,sys,os,shutil
from playwright.async_api import async_playwright
html,out,dur=sys.argv[1],sys.argv[2],float(sys.argv[3]);fps=30
async def m():
  d='/tmp/frames';shutil.rmtree(d,ignore_errors=True);os.makedirs(d)
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1080,'height':1920})
    await pg.goto('file:///home/claude/social/'+html);await pg.wait_for_timeout(500)
    for i in range(int(dur*fps)):
      await pg.evaluate(f'render({i/fps})');await pg.screenshot(path=f'{d}/{i:04d}.jpg',type='jpeg',quality=92)
    await b.close()
  os.system(f'ffmpeg -y -loglevel error -framerate {fps} -i {d}/%04d.jpg -f lavfi -i anullsrc=r=44100:cl=stereo -shortest -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -c:a aac -movflags +faststart {out}')
asyncio.run(m())
