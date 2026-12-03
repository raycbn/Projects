import asyncio,sys
from playwright.async_api import async_playwright
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1200,'height':1500})
        await pg.goto('file:///home/claude/social/carousel.html'); await pg.wait_for_timeout(800)
        for i in range(1,8):
            await pg.locator(f'#s{i}').screenshot(path=f'/home/claude/projects/pedalmap/public/social/2026-12/c01-errores-{i}.png')
        await b.close()
asyncio.run(m())
