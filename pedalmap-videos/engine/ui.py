"""Phone screens, phone-in-hand POV, laptop router page, router macro, hallway."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from prim import *

SW, SH = 760, 1640  # screen size in POV
F = font
RED = (232, 44, 62)

def status_bar(d, w, t="3:14", wifi=True, data=False, dark=True):
    col = (235, 240, 250)
    d.text((48, 26), t, font=F(34, "SemiBold"), fill=col)
    x = w - 60
    # battery
    d.rounded_rectangle((x - 40, 32, x, 54), radius=6, outline=col, width=3)
    d.rounded_rectangle((x - 36, 36, x - 20, 50), radius=3, fill=col)
    x -= 62
    if wifi:
        for i, r in enumerate((26, 18, 10)):
            d.arc((x - r, 52 - r, x + r, 52 + r), 225, 315, fill=col, width=5)
        d.ellipse((x - 4, 46, x + 4, 54), fill=col)
        x -= 52
    if data or not wifi:
        for i in range(4):
            hh = 8 + i * 6
            d.rounded_rectangle((x - 30 + i * 9, 54 - hh, x - 24 + i * 9, 54), radius=2, fill=col if (data or i < 1) else (110, 120, 140))

def screen_lock(notifs, t_since=None, time="3:14", wifi=True, date="martes, 1 de diciembre", data=False, dim=0.0):
    """notifs: list of (text, age) shown newest first; t_since: list of appear progress 0..1 for each."""
    im = vgrad((SW, SH), hexc("#0E1A3E"), hexc("#060A1C"))
    im.alpha_composite(radial((SW, SH), (SW * 0.7, SH * 0.25), 600, (60, 80, 170), 2, 0.6))
    d = ImageDraw.Draw(im)
    status_bar(d, SW, time, wifi, data)
    text_center(d, SW / 2, 150, date, F(32, "Medium"), (220, 228, 245))
    text_center(d, SW / 2, 190, time, F(190, "SemiBold"), (240, 244, 252))
    y = 470
    n = len(notifs)
    for i, (txt, age) in enumerate(reversed(notifs)):
        p = 1.0 if t_since is None else t_since[n - 1 - i]
        if p <= 0:
            continue
        e = 1 - (1 - min(1, p)) ** 3
        card = layer((SW - 60, 150))
        cd = ImageDraw.Draw(card)
        cd.rounded_rectangle((0, 0, SW - 61, 149), radius=34, fill=(40, 52, 88, 235))
        cd.rounded_rectangle((26, 30, 86, 90), radius=16, fill=(60, 200, 110, 255))
        cd.rounded_rectangle((40, 44, 72, 70), radius=8, outline=(255, 255, 255), width=4)
        cd.polygon([(46, 68), (42, 80), (56, 70)], fill=(255, 255, 255))
        cd.text((106, 24), "Número desconocido", font=F(30, "SemiBold"), fill=(240, 244, 252))
        cd.text((SW - 200, 26), age, font=F(26, "Regular"), fill=(170, 180, 205))
        cd.text((106, 72), txt, font=F(32, "Regular"), fill=(225, 230, 245))
        a = card.getchannel("A").point(lambda v: int(v * e))
        card.putalpha(a)
        im.alpha_composite(card, (30, int(y - (1 - e) * 60)))
        y += int(170 * e)
        if y > SH - 220:
            break
    # flashlight / camera buttons
    for cx in (110, SW - 110):
        d.ellipse((cx - 50, SH - 190, cx + 50, SH - 90), fill=(40, 50, 80))
    d.rounded_rectangle((SW / 2 - 110, SH - 34, SW / 2 + 110, SH - 24), radius=5, fill=(230, 235, 245))
    if dim:
        im.alpha_composite(Image.new("RGBA", (SW, SH), (0, 0, 0, int(255 * dim))))
    return im

def screen_chat(msgs, prog, typing=False, header="+34 6•• ••• •14", status="en línea", time="3:14", wifi=True, red_last=False, highlight=None):
    """msgs list of text (incoming). prog: number of messages visible (float -> last one animating)."""
    im = Image.new("RGBA", (SW, SH), hexc("#0B1124"))
    # subtle wallpaper pattern
    d = ImageDraw.Draw(im)
    for yy in range(200, SH, 90):
        for xx in range((yy // 90) % 2 * 45, SW, 90):
            d.ellipse((xx, yy, xx + 6, yy + 6), fill=(18, 26, 52))
    # header
    d.rectangle((0, 0, SW, 200), fill=(16, 24, 48))
    status_bar(d, SW, time, wifi)
    d.line((44, 140, 30, 125, 44, 110), fill=(120, 170, 255), width=6, joint="curve")
    d.ellipse((76, 92, 146, 162), fill=(70, 80, 110))
    text_center(d, 111, 100, "?", F(44, "Bold"), (210, 215, 230))
    d.text((166, 92), header, font=F(34, "SemiBold"), fill=(240, 244, 252))
    d.text((166, 136), status, font=F(26, "Regular"), fill=(110, 220, 150) if status == "en línea" else (160, 170, 195))
    # messages from bottom up
    y = SH - 170
    nvis = int(np.ceil(prog))
    items = msgs[:nvis]
    bubbles = []
    for i, m in enumerate(items):
        fnt = F(38, "Regular")
        bb = d.textbbox((0, 0), m, font=fnt)
        bw, bh = max(bb[2] - bb[0] + 130, 200), 92
        bubbles.append((m, bw, bh))
    if typing:
        bubbles.append(("…", 140, 92))
    ytop = y
    for i in range(len(bubbles) - 1, -1, -1):
        m, bw, bh = bubbles[i]
        ytop -= bh + 22
        p = 1.0
        if i == nvis - 1 and not (typing and i == len(bubbles) - 1) and prog < nvis:
            p = prog - (nvis - 1)
        e = 1 - (1 - max(0, min(1, p))) ** 3
        if ytop < 210:
            break
        is_last = i == len(items) - 1
        col = (36, 48, 82, 255)
        if red_last and is_last:
            col = (120, 22, 36, 255)
        if highlight is not None and i == highlight:
            col = (120, 22, 36, 255)
        b = layer((bw + 4, bh + 4))
        bd = ImageDraw.Draw(b)
        bd.rounded_rectangle((0, 0, bw, bh), radius=36, fill=col)
        if m == "…":
            for k in range(3):
                bd.ellipse((34 + k * 28, 38, 50 + k * 28, 54), fill=(200, 205, 220))
        else:
            bd.text((34, 20), m, font=F(38, "Regular"), fill=(238, 241, 250))
            bd.text((bw - 70, bh - 30), "3:14", font=F(18, "Regular"), fill=(150, 160, 190))
        sc_ = 0.6 + 0.4 * e
        b2 = b.resize((max(1, int(b.width * sc_)), max(1, int(b.height * sc_))), Image.BICUBIC)
        b2.putalpha(b2.getchannel("A").point(lambda v: int(v * e)))
        im.alpha_composite(b2, (30, int(ytop + (1 - sc_) * bh)))
    # input bar
    d.rectangle((0, SH - 130, SW, SH), fill=(16, 24, 48))
    d.rounded_rectangle((30, SH - 110, SW - 120, SH - 40), radius=35, fill=(32, 42, 72))
    d.text((64, SH - 95), "Mensaje", font=F(32, "Regular"), fill=(120, 130, 160))
    d.ellipse((SW - 100, SH - 112, SW - 28, SH - 40), fill=(60, 120, 230))
    return im

def screen_wifi(on, connected=False, time="3:14", net="Casa_Lucia"):
    im = Image.new("RGBA", (SW, SH), hexc("#0B0F1E"))
    d = ImageDraw.Draw(im)
    status_bar(d, SW, time, wifi=on and connected, data=not on)
    d.line((44, 140, 30, 125, 44, 110), fill=(120, 170, 255), width=6, joint="curve")
    d.text((60, 104), "Ajustes", font=F(32, "Regular"), fill=(120, 170, 255))
    d.text((40, 190), "Wi-Fi", font=F(72, "Bold"), fill=(240, 244, 252))
    d.rounded_rectangle((30, 320, SW - 30, 430), radius=26, fill=(24, 30, 52))
    d.text((64, 350), "Wi-Fi", font=F(40, "Medium"), fill=(240, 244, 252))
    tx = SW - 170
    d.rounded_rectangle((tx, 345, tx + 110, 405), radius=30, fill=(60, 200, 110) if on else (70, 76, 100))
    kx = tx + 80 if on else tx + 30
    d.ellipse((kx - 26, 349, kx + 26, 401), fill=(255, 255, 255))
    if on:
        d.rounded_rectangle((30, 450, SW - 30, 560), radius=26, fill=(24, 30, 52))
        if connected:
            d.line((60, 505, 76, 522, 104, 488), fill=(90, 160, 255), width=7)
        d.text((130, 480), net, font=F(40, "Medium"), fill=(240, 244, 252))
        d.text((SW - 230, 486), "Conectado" if connected else "Conectando…", font=F(28, "Regular"), fill=(150, 160, 190))
        d.text((46, 600), "OTRAS REDES", font=F(26, "Medium"), fill=(130, 140, 170))
        d.rounded_rectangle((30, 640, SW - 30, 860), radius=26, fill=(24, 30, 52))
        for i, n in enumerate(["MOVISTAR_8F21", "Vodafone-2C4D"]):
            d.text((130, 670 + i * 104), n, font=F(36, "Regular"), fill=(200, 205, 220))
    else:
        d.text((46, 470), "Usando datos móviles", font=F(30, "Regular"), fill=(150, 160, 190))
    return im

def screen_setup(stage=0):
    im = vgrad((SW, SH), hexc("#122A6E"), hexc("#0A1436"))
    d = ImageDraw.Draw(im)
    status_bar(d, SW, "21:40", wifi=False, data=True)
    if stage == 0:
        text_center(d, SW / 2, 600, "Hola", F(150, "Bold"), (245, 248, 255))
        text_center(d, SW / 2, 820, "Configurando tu nuevo móvil", F(34, "Regular"), (190, 205, 240))
    else:
        text_center(d, SW / 2, 520, "Tu número", F(44, "Medium"), (190, 205, 240))
        text_center(d, SW / 2, 600, "+34 6•• ••• •27", F(64, "Bold"), (245, 248, 255))
        d.rounded_rectangle((90, 760, SW - 90, 860), radius=50, fill=(60, 200, 110))
        text_center(d, SW / 2, 784, "Nueva SIM activa", F(36, "SemiBold"), (255, 255, 255))
    return im

# ---------------------------------------------------------------- POV composition
class POV:
    """Static layers for phone-in-hand POV; screen pasted per frame."""
    def __init__(self, newphone=False):
        W, H = 1080, 1920
        self.W, self.H = W, H
        bg = vgrad((W, H), hexc("#121C44"), hexc("#0A1230"))
        rng = np.random.default_rng(2)
        # pajama + blanket below phone, out of focus
        shape(bg, [(0, 1100), (300, 1000), (700, 1050), (1080, 980), (1080, 1920), (0, 1920)], hexc("#2C56C4"))
        for i in range(60):
            x, y = rng.uniform(0, W), rng.uniform(1000, H)
            ellipse(bg, (x - 14, y - 14, x + 14, y + 14), hexc("#BFD3FF"), opacity=0.5)
        shape(bg, [(0, 1500), (400, 1450), (800, 1520), (1080, 1460), (1080, 1920), (0, 1920)], hexc("#27305E"))
        self.bg_sharp = bg
        self.bg = bg.filter(ImageFilter.GaussianBlur(26))
        # phone body
        self.px, self.py = 160, 120
        self.pw, self.ph = SW + 40, SH + 40
        body = layer((W, H))
        sh = layer((W, H))
        rect(sh, (self.px + 20, self.py + 40, self.px + self.pw + 30, self.py + self.ph + 60), (0, 0, 8, 255), blur=30, opacity=0.7, radius=90)
        body.alpha_composite(sh)
        col = hexc("#C9CED8") if newphone else hexc("#1A1E2E")
        rect(body, (self.px, self.py, self.px + self.pw, self.py + self.ph), col, radius=90)
        rect(body, (self.px + 6, self.py + 6, self.px + self.pw - 6, self.py + self.ph - 6), hexc("#05060A"), radius=84)
        self.body = body
        self.sx, self.sy = self.px + 20, self.py + 20
        smask = mask((SW, SH))
        ImageDraw.Draw(smask).rounded_rectangle((0, 0, SW - 1, SH - 1), radius=70, fill=255)
        self.smask = smask
        # hand: thumb lower-left over the edge, fingers along right edge
        hand = layer((W, H))
        SK = hexc("#8A7486"); SKD = hexc("#4E3E58")
        shape(hand, [(40, 1920), (30, 1800), (90, 1720), (170, 1700), (230, 1760), (260, 1920)], SK)
        shape(hand, [(120, 1740), (190, 1680), (260, 1650), (310, 1670), (290, 1720), (210, 1770)], SK)  # thumb
        ellipse(hand, (262, 1652, 306, 1690), hexc("#B8A2B4"), opacity=0.6)
        for i, y in enumerate((900, 1060, 1220, 1380)):
            shape(hand, [(self.px + self.pw - 20, y), (self.px + self.pw + 60, y - 30), (W + 20, y - 10), (W + 20, y + 120), (self.px + self.pw + 50, y + 110), (self.px + self.pw - 25, y + 80)], SK)
            stroke(hand, [(self.px + self.pw + 10, y + 100), (W, y + 110)], SKD, 6, opacity=0.6)
        shape(hand, [(self.px + self.pw + 40, 1500), (W + 20, 1450), (W + 20, 1920), (820, 1920)], SK)
        self.hand = hand
        # hand shadow on phone body
        hs = layer((W, H))
        hs.putalpha(ImageChops.offset(hand.getchannel("A"), -12, -6).filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v * 0.5)))
        self.hand_shadow = hs

    def frame(self, screen, glow=1.0, sharp_bg=False):
        out = (self.bg_sharp if sharp_bg else self.bg).copy()
        out = add_light(out, radial(out.size, (self.px + self.pw / 2, self.py + self.ph / 2), (900, 1200), (110, 170, 255), 1.6, 0.5 * glow), "screen")
        out.alpha_composite(self.body)
        scr = screen.copy()
        scr.putalpha(ImageChops.multiply(scr.getchannel("A"), self.smask))
        out.alpha_composite(scr, (self.sx, self.sy))
        # glass glare
        g = layer(out.size)
        shape(g, [(self.sx, self.sy), (self.sx + 420, self.sy), (self.sx + 60, self.sy + 900), (self.sx, self.sy + 1000)], (255, 255, 255, 255), opacity=0.035, smooth=False)
        out.alpha_composite(g)
        out.alpha_composite(self.hand_shadow)
        hand = add_light(self.hand, radial(out.size, (540, 900), (900, 1100), (150, 200, 255), 1.4, 0.45 * glow), "screen")
        hand.putalpha(self.hand.getchannel("A"))
        out.alpha_composite(hand)
        return out

# ---------------------------------------------------------------- laptop router page
LW, LH = 1000, 2000

def router_page(sel=None, blocked=False, detail=False, reappear=False, scroll=0):
    """Portrait-friendly crop of the router admin web page as seen on the laptop."""
    im = Image.new("RGBA", (LW, LH), hexc("#0E1324"))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, LW, 150), fill=(20, 28, 54))
    d.text((60, 46), "192.168.1.1", font=F(40, "Medium"), fill=(150, 160, 190))
    d.rectangle((0, 150, LW, 300), fill=(18, 40, 96))
    d.text((60, 194), "Mi Router · Casa_Lucia", font=F(54, "Bold"), fill=(240, 244, 252))
    d.text((60, 340), "Dispositivos conectados", font=F(56, "SemiBold"), fill=(240, 244, 252))
    devs = [("iPhone de Lucía", "192.168.1.21", "teléfono"), ("Portátil de Lucía", "192.168.1.22", "portátil"), ("Smart TV", "192.168.1.30", "tele"), ("Cocina", "192.168.1.66", "?")]
    y = 450 - scroll
    for i, (n, ip, kind) in enumerate(devs):
        is_k = n == "Cocina"
        col = (34, 44, 74)
        if is_k and sel is not None:
            col = (110, 20, 34) if not blocked else (50, 54, 70)
        d.rounded_rectangle((50, y, LW - 50, y + 190), radius=30, fill=col)
        d.rounded_rectangle((80, y + 40, 190, y + 150), radius=24, fill=(60, 72, 110) if not is_k else (150, 30, 46))
        sym = {"teléfono": "▯", "portátil": "▭", "tele": "▭", "?": "?"}[kind]
        text_center(d, 135, y + 52, "?" if is_k else ("•" if kind == "teléfono" else "■"), F(70, "Bold"), (230, 235, 250))
        d.text((230, y + 38), n, font=F(58, "SemiBold"), fill=(245, 245, 252))
        st = "Conectado"
        if is_k and blocked:
            st = "Bloqueado"
        if is_k and reappear:
            st = "Conectado"
        d.text((230, y + 112), ip + "  ·  " + st, font=F(38, "Regular"), fill=(190, 198, 220) if not is_k else (255, 190, 196))
        # signal bars
        for k in range(4):
            hh = 22 + k * 18
            on = True
            d.rounded_rectangle((LW - 220 + k * 34, y + 140 - hh, LW - 196 + k * 34, y + 140), radius=4, fill=(120, 230, 160) if on else (80, 90, 110))
        y += 220
    if detail:
        y += 20
        d.rounded_rectangle((50, y, LW - 50, y + 640), radius=30, fill=(22, 26, 44), outline=(232, 44, 62), width=4)
        rows = [("Nombre", "Cocina"), ("Fabricante", "Desconocido"), ("MAC", "3C:14:A0:••:••:66"), ("Conectado desde", "03:14"), ("Señal", "Excelente · muy cerca")]
        for k, (a, b) in enumerate(rows):
            d.text((90, y + 46 + k * 92), a, font=F(34, "Regular"), fill=(150, 160, 190))
            d.text((420, y + 40 + k * 92), b, font=F(44, "SemiBold"), fill=(255, 120, 130) if a in ("Señal", "Conectado desde") else (240, 244, 252))
        bx = y + 500
        d.rounded_rectangle((100, bx, LW - 100, bx + 110), radius=55, fill=(232, 44, 62) if not blocked else (60, 64, 84))
        text_center(d, LW / 2, bx + 28, "Bloquear dispositivo" if not blocked else "Dispositivo bloqueado", F(46, "Bold"), (255, 255, 255))
    return im

def router_macro():
    W, H = 1300, 2312
    R = vgrad((W, H), hexc("#0A1028"), hexc("#070B1C"))
    # shelf
    rect(R, (0, 1400, W, 1470), hexc("#2A2F5A"))
    rect(R, (0, 1470, W, 1520), hexc("#0E1230"))
    # books left, blurred later
    for i, (x, bw, bh, c) in enumerate([(30, 80, 420, "#5A3A6E"), (115, 70, 380, "#2F4A8A"), (190, 90, 460, "#7A3A4A")]):
        rect(R, (x, 1400 - bh, x + bw, 1400), hexc(c))
    # router body
    rect(R, (300, 1180, 1100, 1400), hexc("#151A34"), radius=40)
    rect(R, (310, 1186, 1090, 1230), hexc("#2E3666"), radius=30)
    for x, ang in ((380, -0.18), (1020, 0.18)):
        stroke(R, [(x, 1200), (x + 520 * np.sin(ang), 1200 - 520 * np.cos(ang))], hexc("#151A34"), 40, smooth=False)
    # label
    d = ImageDraw.Draw(R)
    d.text((360, 1300), "Casa_Lucia", font=F(48, "SemiBold"), fill=(120, 130, 170))
    R = texture(R, 0.06, 8)
    return R

ROUTER_LEDS = [(760, 1330), (840, 1330), (920, 1330), (1000, 1330)]

# ---------------------------------------------------------------- hallway POV
def hallway():
    S = 2
    W, H = 1440 * S, 2560 * S
    R = Image.new("RGBA", (W, H), hexc("#04060E"))
    def sp(pts):
        return [(x * S, y * S) for x, y in pts]
    vx, vy = 720, 1180  # vanishing point
    # walls
    shape(R, sp([(0, 0), (520, 760), (520, 1560), (0, 2560)]), hexc("#0E1430"), smooth=False)
    shape(R, sp([(1440, 0), (920, 760), (920, 1560), (1440, 2560)]), hexc("#0B1028"), smooth=False)
    shape(R, sp([(0, 0), (1440, 0), (920, 760), (520, 760)]), hexc("#070A1A"), smooth=False)
    shape(R, sp([(0, 2560), (1440, 2560), (920, 1560), (520, 1560)]), hexc("#0A0E20"), smooth=False)
    # floor boards
    for i in range(-6, 7):
        stroke(R, sp([(720 + i * 33, 1560), (720 + i * 260, 2560)]), hexc("#05070F"), 3 * S, smooth=False, opacity=0.8)
    # side doors (closed)
    shape(R, sp([(120, 600), (380, 690), (380, 1650), (120, 1900)]), hexc("#151B3C"), smooth=False)
    shape(R, sp([(1300, 560), (1060, 670), (1060, 1660), (1300, 1960)]), hexc("#12183A"), smooth=False)
    # end wall with kitchen door ajar
    rect(R, [v * S for v in (520, 760, 920, 1560)], hexc("#0A0F24"))
    rect(R, [v * S for v in (600, 900, 840, 1560)], hexc("#141A38"))
    rect(R, [v * S for v in (620, 920, 700, 1560)], hexc("#000000"))  # gap
    shape(R, sp([(700, 920), (840, 900), (840, 1560), (700, 1560)]), hexc("#1A2046"), smooth=False)
    # picture frame on wall + runner rug
    shape(R, sp([(200, 900), (330, 940), (330, 1100), (200, 1080)]), hexc("#1E2650"), smooth=False)
    shape(R, sp([(640, 1580), (800, 1580), (900, 2560), (540, 2560)]), hexc("#1A1E40"), smooth=False, opacity=0.8)
    # light from bedroom behind camera (cool) on floor
    R = add_light(R, radial(R.size, (720 * S, 2560 * S), (900 * S, 900 * S), (70, 110, 210), 1.6, 0.45), "screen")
    R = texture(R, 0.08, 12)
    return R.resize((1440, 2560), Image.LANCZOS)

HALL_GAP = (660, 1240)  # where the red light sits inside the door gap

if __name__ == "__main__":
    import os
    os.makedirs("__PROJ__/assets", exist_ok=True)
    router_macro().convert("RGB").save("__PROJ__/assets/router.png")
    hallway().convert("RGB").save("__PROJ__/assets/hallway.png")
    pv = POV()
    msgs = ["¿Duermes?", "Sé que no.", "Lucía", "Lucía", "Contesta.", "Bonito pijama azul."]
    pv.frame(screen_chat(msgs, 6)).convert("RGB").save("__PROJ__/pv_chat.png")
    pv.frame(screen_lock([("¿Duermes?", "ahora"), ("Sé que no.", "ahora"), ("Lucía", "ahora")])).convert("RGB").save("__PROJ__/pv_lock.png")
    router_page(sel=3, detail=True).convert("RGB").save("__PROJ__/pv_router.png")
