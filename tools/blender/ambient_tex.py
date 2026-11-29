import sys; sys.argv = ['x', 'none']
exec(open('textures.py').read().split("import sys\nonly")[0])

def newspaper():
    W, H = 1400, 1900; im = paper(W, H, (232, 226, 208), 6).convert('RGBA'); d = ImageDraw.Draw(im)
    d.text((W // 2, 110), 'INDORE SAMACHAR', font=font(COND, 120), fill=(20, 18, 16), anchor='mm')
    d.text((W // 2, 200), 'इंदौर समाचार   प्रातः संस्करण', font=font(DEV, 34), fill=(60, 50, 40), anchor='mm')
    d.line([(60, 240), (W - 60, 240)], fill=(20, 18, 16), width=4); d.text((70, 252), 'TUESDAY, 21 JULY 2026', font=font(MONOB, 24), fill=(30, 30, 30)); d.text((W - 70, 252), 'Rs 4 · 16 PAGES', font=font(MONOB, 24), fill=(30, 30, 30), anchor='ra')
    d.line([(60, 290), (W - 60, 290)], fill=(20, 18, 16), width=2)
    d.text((70, 320), 'NINTH DAY OF RAIN:', font=font(COND, 92), fill=(20, 18, 16)); d.text((70, 420), 'KHAN NEAR DANGER MARK', font=font(COND, 92), fill=(20, 18, 16))
    import textwrap
    col = lambda x, y, txt, w=40: typed(im, (x, y), '\n'.join('\n'.join(textwrap.wrap(l, w)) if l else '' for l in txt.split('\n')), 25, (35, 32, 28), 1.45, MONO)
    # photo block
    ph = Image.new('RGBA', (620, 400)); pd = ImageDraw.Draw(ph)
    for y in range(400): pd.line([(0, y), (620, y)], fill=(int(90 + y * .15), int(95 + y * .15), int(100 + y * .12), 255))
    for _ in range(600): x, y = random.uniform(0, 620), random.uniform(0, 400); pd.line([(x, y), (x - 6, y + 22)], fill=(200, 205, 210, 90), width=1)
    pd.rectangle([0, 270, 620, 400], fill=(70, 75, 72, 255)); pd.polygon([(80, 270), (200, 160), (330, 270)], fill=(60, 62, 60, 255)); pd.rectangle([380, 190, 560, 270], fill=(55, 58, 56, 255))
    ph = ph.filter(ImageFilter.GaussianBlur(1.2)); im.alpha_composite(ph, (70, 540)); typed(im, (70, 950), 'Waterlogging near Palasia on Monday evening.', 20, (60, 55, 50), 1, SANS)
    col(70, 1000, 'Rain lashed the city for the ninth straight day on Monday. The Khan river was 30 cm below the danger mark at Harsiddhi by evening, and low-lying lanes in Chhoti Gwaltoli and Malharganj reported water entering homes.', 40)
    col(730, 540, 'A.B. ROAD TRAFFIC DIVERTED\n\nTraffic on A.B. Road near Palasia was diverted for four hours after knee-deep water stalled two city buses and a dozen autos.', 40)
    col(730, 900, 'SARAFA SHUT THIRD NIGHT\n\nThe night food market at Sarafa stayed closed for the third night running. Vendors say they lose up to Rs 5,000 a night.', 40)
    col(730, 1260, 'BUS STRIKE CALLED OFF\n\nCity bus drivers called off their two-day strike after talks with the transport office.', 38)
    d.line([(705, 540), (705, 1800)], fill=(120, 110, 95), width=2)
    d.rectangle([70, 1500, 680, 1800], outline=(30, 30, 30), width=3); typed(im, (95, 1525), 'CLASSIFIEDS\n\nTUITION: Maths/Science, Cl 9-12,\nnear Geeta Bhawan. Ph 98260 ....\n\nWANTED: Loaders, night shift,\nrailway godown area. Cash daily.', 22, (35, 32, 28), 1.4, MONO)
    ring(im, 1100, 1650, 140, a=60); ring(im, 1160, 1700, 120, a=40); fold(im, False, .5); water(im, 1, 25)
    save(im, 'newspaper')

def calendar():
    W, H = 900, 1300; im = paper(W, H, (245, 240, 228), 4, False, .05).convert('RGBA'); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 560], fill=(180, 40, 40)); 
    for i in range(14): d.ellipse([40 + i * 60, 10, 62 + i * 60, 32], fill=(40, 30, 20))
    d.text((W // 2, 120), 'SHUBH LAXMI', font=font(COND, 96), fill=(255, 230, 150), anchor='mm'); d.text((W // 2, 210), 'KIRANA STORES', font=font(COND, 64), fill=(255, 240, 200), anchor='mm')
    d.text((W // 2, 290), 'शुभ लक्ष्मी किराना स्टोर्स', font=font(DEVB, 40), fill=(255, 235, 190), anchor='mm')
    d.text((W // 2, 370), 'Malharganj, Indore · Ph 0731 245 77 08', font=font(SANS, 30), fill=(255, 225, 200), anchor='mm')
    d.text((W // 2, 440), 'Atta · Dal · Masale · Home delivery', font=font(SANS, 28), fill=(255, 215, 190), anchor='mm')
    d.text((W // 2, 520), 'Wishing you a happy 2026', font=font(SANSB, 30), fill=(255, 240, 210), anchor='mm')
    d.text((W // 2, 630), 'JULY  2026', font=font(COND, 70), fill=(40, 30, 25), anchor='mm'); d.text((W // 2, 690), 'जुलाई', font=font(DEV, 34), fill=(90, 70, 60), anchor='mm')
    days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']; x0, y0, cw, ch = 50, 730, 115, 88
    for i, dn in enumerate(days): d.text((x0 + i * cw + cw // 2, y0 + 20), dn, font=font(SANSB, 26), fill=(180, 40, 40) if i == 0 else (60, 50, 45), anchor='mm')
    start = 3  # 1 July 2026 is a Wednesday
    for n in range(1, 32):
        k = start + n - 1; r, c = divmod(k, 7); x, y = x0 + c * cw, y0 + 50 + r * ch
        d.text((x + cw // 2, y + ch // 2), str(n), font=font(SANSB, 40), fill=(180, 40, 40) if c == 0 else (40, 32, 28), anchor='mm')
        if n <= 21:
            o = Image.new('RGBA', im.size); od = ImageDraw.Draw(o); j = random.uniform(-6, 6)
            od.line([(x + 22, y + 18 + j), (x + cw - 22, y + ch - 18 - j)], fill=(30, 40, 120, 190), width=4); im.alpha_composite(o)
    hand(im, (x0 + 3 * cw - 10, y0 + 50 + 3 * ch + 52), 'rent!', 30, (170, 30, 30), -8)
    hand(im, (x0 + 5 * cw, y0 + 50 + 1 * ch + 50), 'Maa bday', 26, (30, 40, 120), -4)
    save(im, 'calendar')

def licence():
    W, H = 1260, 900; im = paper(W, H, (240, 232, 210), 4, False, .06).convert('RGBA'); d = ImageDraw.Draw(im)
    for k in range(3): d.rectangle([20 + k * 10, 20 + k * 10, W - 20 - k * 10, H - 20 - k * 10], outline=(120, 90, 40), width=2)
    d.text((W // 2, 120), 'CERTIFICATE OF REGISTRATION', font=font(COND, 64), fill=(60, 40, 20), anchor='mm')
    d.text((W // 2, 190), 'Private Investigation Agency', font=font(SANS, 34), fill=(90, 70, 50), anchor='mm')
    d.text((W // 2, 330), 'L. PORWAL INVESTIGATIONS', font=font(COND, 78), fill=(30, 25, 20), anchor='mm')
    d.text((W // 2, 410), '12, First Floor, Siyaganj, Indore (M.P.)', font=font(SANS, 32), fill=(60, 50, 40), anchor='mm')
    d.text((W // 2, 500), 'is registered to carry on the business of private investigation', font=font(SANS, 28), fill=(70, 60, 50), anchor='mm')
    d.text((W // 2, 545), 'Reg. No. PI/IND/2019/0447 · Valid till 2029', font=font(MONOB, 28), fill=(50, 40, 30), anchor='mm')
    d.ellipse([110, 600, 330, 820], outline=(150, 40, 30), width=6); d.ellipse([130, 620, 310, 800], outline=(150, 40, 30), width=2); d.text((220, 710), 'SEAL', font=font(COND, 48), fill=(150, 40, 30), anchor='mm')
    hand(im, (820, 680), 'Issuing officer', 36, (30, 40, 110), 0); d.line([(800, 670), (1150, 670)], fill=(60, 50, 40), width=2)
    ring(im, 1050, 230, 80, a=30)
    save(im, 'licence')

def clipping():
    W, H = 700, 820; im = paper(W, H, (226, 218, 196), 6, True, .25).convert('RGBA'); d = ImageDraw.Draw(im)
    d.text((40, 40), 'INDORE EVENING POST · 14 MARCH 2025', font=font(MONOB, 22), fill=(60, 55, 50))
    d.text((40, 90), 'RATION CARD RACKET', font=font(COND, 66), fill=(20, 18, 16)); d.text((40, 165), 'BUSTED IN MALHARGANJ', font=font(COND, 66), fill=(20, 18, 16))
    typed(im, (40, 270), 'By Rakesh Mehra\n\nA private detective helped this paper\ntrace 400 fake ration cards to a\nsingle shop in Malharganj. "Follow\nthe paper trail," said L. Porwal of\nSiyaganj, who declined to be\nphotographed.', 24, (35, 32, 28), 1.5, MONO)
    hand(im, (380, 690), 'first case with R.', 34, (30, 40, 120), -5)
    save(im, 'clipping')

def cassette():
    W, H = 640, 400; im = Image.new('RGBA', (W, H), (25, 25, 28, 255)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([30, 30, W - 30, 250], 10, fill=(236, 230, 210)); d.rectangle([30, 30, W - 30, 70], fill=(200, 60, 50))
    hand(im, (60, 85), 'Rafi + Kishore\n(dad\'s mix) side A', 40, (30, 30, 80), -1)
    d.rounded_rectangle([170, 270, 470, 360], 30, fill=(15, 15, 18)); d.ellipse([200, 290, 250, 340], fill=(240, 240, 240)); d.ellipse([390, 290, 440, 340], fill=(240, 240, 240))
    im.save(OUT + 'cassette.png')

def biscuits():
    W, H = 800, 360; im = Image.new('RGBA', (W, H), (245, 205, 70, 255)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 50], fill=(210, 50, 40)); d.rectangle([0, H - 50, W, H], fill=(210, 50, 40))
    d.text((W // 2, 150), 'GLUCOSE', font=font(COND, 110), fill=(150, 30, 20), anchor='mm'); d.text((W // 2, 240), 'BISCUITS · 70 g', font=font(SANSB, 40), fill=(120, 40, 20), anchor='mm')
    d.text((W // 2, 290), 'ग्लूकोज़ बिस्कुट', font=font(DEVB, 34), fill=(120, 40, 20), anchor='mm')
    im.save(OUT + 'biscuits.png')

for fn in (newspaper, calendar, licence, clipping, cassette, biscuits): fn(); print(fn.__name__)
