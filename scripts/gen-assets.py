#!/usr/bin/env python3
"""Generate ATLAS demo static assets: lecture PDFs, sample videos, icons, manifest.

Run from the project root:  python3 scripts/gen-assets.py
Reads the seed dump at /tmp/seed.json (produced with esbuild + node) so the
generated file names match exactly what the app requests.
"""
import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, 'public')
FONTS = os.path.join(ROOT, 'src', 'assets', 'fonts')
NAVY = (20, 38, 60)
NAVY_DEEP = (11, 24, 38)
GOLD = (168, 121, 46)
PAPER = (247, 244, 237)
INK = (32, 40, 52)

NOTO = '/usr/share/fonts/truetype/noto'
BODY = os.path.join(NOTO, 'NotoSansArabic-Regular.ttf')
LATIN = os.path.join(FONTS, 'IBMPlexSansArabic-400-latin.woff2')
LATIN_BOLD = os.path.join(FONTS, 'IBMPlexSansArabic-600-latin.woff2')
LATIN_DISPLAY = os.path.join(FONTS, 'Amiri-700-latin.woff2')
BOLD = os.path.join(NOTO, 'NotoSansArabic-Bold.ttf')
DISPLAY = os.path.join(NOTO, 'NotoNaskhArabic-Bold.ttf')

def font(path, size):
    return ImageFont.truetype(path, size, layout_engine=ImageFont.Layout.RAQM)

DASHES = {'\u2014': '،', '\u2013': '،', '\u00b7': '،', '|': '،',
          '(': ' ', ')': ' ', '[': ' ', ']': ' ', '"': ' ', "'": ' ', '\\': ' '}

def _allowed(ch):
    o = ord(ch)
    return (0x0600 <= o <= 0x06FF or 0x0750 <= o <= 0x077F or 0xFB50 <= o <= 0xFDFF
            or 0xFE70 <= o <= 0xFEFF or 0x20 <= o <= 0x7E or ch in '\n\u00a0')

def clean(text):
    for k, v in DASHES.items():
        text = text.replace(k, v)
    out = []
    for ch in text:
        if _allowed(ch):
            out.append(ch)
        elif ch in '\u200f\u200e\u200b\u200c\u200d\ufeff':
            continue
        else:
            out.append('،')
    return ''.join(out)

def rtl(draw, xy, text, f, fill, anchor='ra'):
    draw.text(xy, clean(text), font=f, fill=fill, anchor=anchor, direction='rtl', language='ar')

def wrap(draw, text, f, max_w):
    words, lines, cur = clean(text).split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if draw.textlength(t, font=f) <= max_w or not cur:
            cur = t
        else:
            lines.append(cur); cur = w
    if cur:
        lines.append(cur)
    return lines

def make_pdf(lecture, course, path):
    W, H = 992, 1403
    f_title = font(DISPLAY, 52); f_sub = font(BOLD, 26); f_body = font(BODY, 25)
    f_small = font(BODY, 20); f_kicker = font(BOLD, 20)
    pages = []
    img = Image.new('RGB', (W, H), PAPER)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, 190], fill=NAVY)
    d.rectangle([0, 190, W, 196], fill=GOLD)
    d.text((56, 62), 'ATLAS', font=font(LATIN_DISPLAY, 40), fill=PAPER)
    rtl(d, (W - 56, 62), 'أطلس', font(DISPLAY, 40), PAPER)
    rtl(d, (W - 56, 122), 'منصة أ/ عماد عادل — الدراسات الاجتماعية', f_kicker, (210, 200, 180))
    y = 250
    for line in wrap(d, lecture['title'], f_title, W - 120):
        rtl(d, (W - 56, y), line, f_title, INK); y += 68
    rtl(d, (W - 56, y + 4), f"{course['title']}، {course['subject']}", f_sub, GOLD); y += 56
    d.line([(56, y + 10), (W - 56, y + 10)], fill=(214, 206, 190), width=2); y += 44
    rtl(d, (W - 56, y), 'ملخص المحاضرة', font(BOLD, 28), NAVY); y += 48
    for point in lecture.get('summary', [])[:6]:
        for line in wrap(d, '• ' + point, f_body, W - 150):
            rtl(d, (W - 66, y), line, f_body, INK); y += 40
        y += 6
    y += 20
    if y < H - 300:
        rtl(d, (W - 56, y), 'أهم النقاط', font(BOLD, 28), NAVY); y += 48
        for point in lecture.get('keyPoints', [])[:6]:
            for line in wrap(d, '• ' + point, f_body, W - 150):
                rtl(d, (W - 66, y), line, f_body, INK); y += 40
            y += 6
    rtl(d, (W - 56, H - 96), 'نسخة تجريبية للعرض، محتوى توضيحي وليس ملزمة رسمية', f_small, (120, 118, 112))
    d.rectangle([0, H - 10, W, H], fill=GOLD)
    pages.append(img)

    img2 = Image.new('RGB', (W, H), PAPER)
    d2 = ImageDraw.Draw(img2)
    d2.rectangle([0, 0, W, 96], fill=NAVY)
    rtl(d2, (W - 56, 34), f"{lecture['title']}، تمارين", font(DISPLAY, 34), PAPER)
    y = 150
    rtl(d2, (W - 56, y), 'أسئلة للمراجعة', font(BOLD, 28), NAVY); y += 52
    qs = [
        'اشرح في خمسة أسطر أهم ما تناولته المحاضرة.',
        'اذكر ثلاثة أسباب أدت إلى النتيجة التي درستها.',
        'حدد على الخريطة المواقع المرتبطة بالدرس.',
        'قارن بين موقفين تاريخيين وردا في المحاضرة.',
    ]
    for i, q in enumerate(qs, 1):
        for line in wrap(d2, f'{i}. {q}', f_body, W - 150):
            rtl(d2, (W - 66, y), line, f_body, INK); y += 40
        y += 14
    y += 30
    rtl(d2, (W - 56, y), 'الواجب', font(BOLD, 28), NAVY); y += 50
    hw = lecture.get('homework') or {}
    for line in wrap(d2, hw.get('instructions', 'لخّص المحاضرة في صفحة واحدة مع رسم الخريطة الذهنية للدرس.'), f_body, W - 150):
        rtl(d2, (W - 66, y), line, f_body, INK); y += 40
    rtl(d2, (W - 56, H - 96), 'أطلس، نسخة تجريبية للعرض', f_small, (120, 118, 112))
    pages.append(img2)

    from reportlab.pdfgen import canvas as pdfcanvas
    from reportlab.lib.utils import ImageReader
    c = pdfcanvas.Canvas(path, pagesize=(W / 2, H / 2))
    tmp = '/tmp/_atlas_page.png'
    for p in pages:
        p.save(tmp, 'PNG')
        c.drawImage(ImageReader(tmp), 0, 0, width=W / 2, height=H / 2)
        c.showPage()
    c.save()

def make_video(name, title, subtitle, out):
    W, H = 1280, 720
    img = Image.new('RGB', (W, H), NAVY_DEEP)
    d = ImageDraw.Draw(img)
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(11 + 12 * t), int(24 + 20 * t), int(38 + 26 * t)))
    d.rectangle([0, 0, W, 6], fill=GOLD)
    d.rectangle([0, H - 6, W, H], fill=GOLD)
    d.text((80, 120), 'ATLAS', font=font(LATIN_DISPLAY, 46), fill=(214, 202, 176))
    rtl(d, (W - 80, 120), 'أطلس', font(DISPLAY, 46), (214, 202, 176))
    y = 300
    for line in wrap(d, title, font(DISPLAY, 54), W - 200):
        rtl(d, (W - 80, y), line, font(DISPLAY, 54), PAPER); y += 74
    for line in wrap(d, subtitle, font(BODY, 28), W - 240):
        rtl(d, (W - 80, y + 16), line, font(BODY, 28), (198, 186, 162)); y += 44
    rtl(d, (W - 80, H - 96), 'فيديو تجريبي، محتوى المعاينة وليس محاضرة حقيقية', font(BODY, 22), (150, 142, 128))
    still = f'/tmp/_still_{name}.png'
    img.save(still, 'PNG')
    subprocess.run([
        'ffmpeg', '-y', '-loop', '1', '-i', still, '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono',
        '-t', '20', '-vf', 'scale=1280:720,format=yuv420p', '-r', '12',
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-c:a', 'aac', '-b:a', '32k', '-shortest', out,
    ], check=True, capture_output=True)

def make_icon(size, path):
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = int(size * 0.22)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=r, fill=NAVY)
    s = size
    # compass rose: four-point star in gold
    cx, cy, a = s / 2, s / 2, s * 0.30
    pts = [(cx, cy - a), (cx + a * 0.34, cy - a * 0.34), (cx + a, cy), (cx + a * 0.34, cy + a * 0.34),
           (cx, cy + a), (cx - a * 0.34, cy + a * 0.34), (cx - a, cy), (cx - a * 0.34, cy - a * 0.34)]
    d.polygon(pts, fill=GOLD)
    d.ellipse([cx - a * 0.16, cy - a * 0.16, cx + a * 0.16, cy + a * 0.16], fill=NAVY)
    d.arc([s * 0.2, s * 0.2, s * 0.8, s * 0.8], 0, 360, fill=(214, 202, 176), width=max(2, s // 90))
    img.save(path)

def main():
    seed = json.load(open('/tmp/seed.json'))
    courses = {c['id']: c for c in seed['courses']}
    lectures = seed['lectures']
    os.makedirs(os.path.join(PUB, 'pdfs'), exist_ok=True)
    os.makedirs(os.path.join(PUB, 'videos'), exist_ok=True)

    made = 0
    for lec in lectures:
        pdf = lec.get('pdf')
        if not pdf:
            continue
        name = os.path.basename(pdf['url'])
        make_pdf(lec, courses[lec['courseId']], os.path.join(PUB, 'pdfs', name))
        made += 1
    print(f'pdfs: {made}')

    vids = {'lesson-a': ('الحملة الفرنسية على مصر', 'المحاضرة الأولى — الصف الثالث الثانوي'),
            'lesson-b': ('مصر بين الاحتلال والاستقلال', 'المحاضرة الثانية — الصف الثالث الثانوي'),
            'lesson-c': ('جغرافيا العالم: المناخ والنشاط البشري', 'محاضرة الجغرافيا — الصف الثاني الثانوي')}
    for key, (title, sub) in vids.items():
        make_video(key, title, sub, os.path.join(PUB, 'videos', f'{key}.mp4'))
    print('videos: 3')

    make_icon(192, os.path.join(PUB, 'icon-192.png'))
    make_icon(512, os.path.join(PUB, 'icon-512.png'))
    print('icons: 2')

    manifest = {
        'name': 'ATLAS | أطلس — منصة أ/ عماد عادل',
        'short_name': 'أطلس',
        'description': 'منصة تعليمية للدراسات الاجتماعية والتاريخ والجغرافيا — نسخة تجريبية للعرض.',
        'lang': 'ar', 'dir': 'rtl', 'start_url': './', 'scope': './', 'display': 'standalone',
        'background_color': '#F7F4ED', 'theme_color': '#14263C',
        'icons': [
            {'src': './icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
            {'src': './icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
        ],
    }
    json.dump(manifest, open(os.path.join(PUB, 'manifest.webmanifest'), 'w'), ensure_ascii=False, indent=2)
    open(os.path.join(PUB, 'favicon.svg'), 'w').write(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#14263C"/>'
        '<circle cx="32" cy="32" r="19" fill="none" stroke="#D6CAB0" stroke-width="1.6"/>'
        '<path d="M32 13 37 27 51 32 37 37 32 51 27 37 13 32 27 27Z" fill="#A8792E"/>'
        '<circle cx="32" cy="32" r="4" fill="#14263C"/></svg>\n')
    print('manifest + favicon ok')

if __name__ == '__main__':
    main()
