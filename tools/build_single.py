"""Tek dosyalık sürüm üretir: dist/mks-hazirlik.html
Fontlar ve ikon dosyanın içine gömülür; internet olmadan çalışır.
HTML'den APK yapan uygulamalara (ör. WebToApp) bu dosya verilir.
Kullanım: python3 tools/build_single.py
"""
import base64, pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent
b64 = lambda p: base64.b64encode((R / p).read_bytes()).decode()
css = (R / "css/app.css").read_text(encoding="utf-8")
css = re.sub(r"url\(\.\./fonts/([^)]+)\.woff\)", lambda m: f"url(data:font/woff;base64,{b64('fonts/' + m.group(1) + '.woff')})", css)
html = (R / "index.html").read_text(encoding="utf-8")
html = re.sub(r'\s*<link rel="manifest"[^>]*>', "", html)
html = re.sub(r'\s*<link rel="preload"[^>]*>', "", html)
html = html.replace('href="icons/icon.svg"', f'href="data:image/svg+xml;base64,{b64("icons/icon.svg")}"')
html = re.sub(r'\s*<link rel="apple-touch-icon"[^>]*>', "", html)
html = html.replace('<link rel="stylesheet" href="css/app.css">', f"<style>\n{css}\n</style>")
for js in ["js/questions.js", "js/cards.js", "js/study.js", "js/speech.js", "js/map.js", "js/app.js"]:
    code = (R / js).read_text(encoding="utf-8").replace("</script", "<\\/script")
    html = html.replace(f'<script src="{js}"></script>', f"<script>\n{code}\n</script>")
out = R / "dist/mks-hazirlik.html"
out.write_text(html, encoding="utf-8")
print(out, round(out.stat().st_size / 1024), "KB")
