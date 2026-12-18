import os, re
s = open('bundle.html', encoding='utf-8').read()
src = open('index.html', encoding='utf-8').read()
css_start = s.index('<style>') + len('<style>'); css_end = s.index('</style>', css_start)
css = s[css_start:css_end]
js_start = s.index('<script type="module">') + len('<script type="module">'); js_end = s.rindex('</script>')
js = s[js_start:js_end]
assert '</script' not in js.lower()
# A literal U+FFFD inside a JS string is written as its escape: same value, and publishing tools accept it.
js = js.replace('"\ufffd"', '"\\uFFFD"')
assert '\ufffd' not in js, 'unexpected U+FFFD outside a string literal'
meta = re.search(r'<meta name="claude:search" content="[^"]*" />', src).group(0)
m = re.search(r'<script type=["]?importmap["]?>(.*?)</script>', open('dist/index.html', encoding='utf-8').read(), re.S)
# Parcel names each later file by a short id that an import map turns into a path. Write the paths in directly,
# so the page needs no import map (a viewer that adds its own script first would make the browser ignore one).
import json as _json
IDS = _json.loads(m.group(1))['imports'] if m else {}
# Parcel leaves some later files out of its import map. Find them: a loader imports its files, then runs a module
# that the last of those files registers; a file shared by several loaders is the one left over.
import glob as _glob
files = {os.path.basename(f): open(f, encoding='utf-8').read() for f in _glob.glob('dist/*.js') if 'src=' + os.path.basename(f) not in open('dist/index.html', encoding='utf-8').read()}
everything = js + ''.join(files.values())
wanted = set(re.findall(r'import\("([A-Za-z0-9]{5})"\)', everything)) - set(IDS)
for ids, mod in re.findall(r'e\.exports=(?:Promise\.all\(\[)?((?:import\("[A-Za-z0-9]{5}"\),?)+)\]?\)?\.then\(\(\)=>\w+\("([A-Za-z0-9]{5})"\)\)', everything):
    last = re.findall(r'"([A-Za-z0-9]{5})"', ids)[-1]
    if last in wanted:
        hit = [n for n, c in files.items() if re.search(r'register\)?\("' + mod + r'"|\b[A-Za-z_$][\w$]?\("' + mod + r'",\s*function', c)]
        if len(hit) == 1: IDS[last] = './' + hit[0]
left_ids = wanted - set(IDS); left_files = [n for n in files if './' + n not in IDS.values()]
if len(left_ids) == 1 and len(left_files) == 1: IDS[left_ids.pop()] = './' + left_files[0]
assert not (wanted - set(IDS)), ('later files Parcel did not map', wanted - set(IDS), left_files)
def direct(code):
    for k, v in IDS.items(): code = code.replace('import("' + k + '")', 'import("' + v + '")')
    return code
js = direct(js)
importmap = ''
meta += '\n<!-- Optional: URL of your own Claude proxy (it keeps the API key on the server). Safe to publish. Empty = each visitor adds their own key. -->\n<meta name="nexapay-ai-endpoint" content="' + os.environ.get('NEXAPAY_AI_ENDPOINT', '') + '" />'
# Fonts load without holding up the first paint: the page draws with system fonts and swaps when they arrive.
FONT_CSS = 'https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500;600&family=Schibsted+Grotesk:wght@600;700;800&display=swap'
fonts = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
         '<link rel="preload" as="style" href="' + FONT_CSS + '">')
js = ('{const l=document.createElement("link");l.rel="stylesheet";l.href=' + repr(FONT_CSS).replace("'", '"') + ';document.head.appendChild(l);}\n') + js
out = ('<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n'
       '<title>NexaPay Trading - Brazil</title>\n' + meta + '\n' + open('theme_head.html', encoding='utf-8').read().rstrip('\n') + '\n' + fonts + '\n' + importmap + '<style>' + css + '</style>\n</head>\n<body>\n'
       '<div id="root"><p style="font:15px system-ui,sans-serif;padding:24px;color:#57564f">NexaPay Trading Wallet…</p></div>\n'
       '<script type="module">' + js + '</script>\n' + open('theme_body.html', encoding='utf-8').read().rstrip('\n') + '\n</body>\n</html>\n')
os.makedirs('out', exist_ok=True)
open('out/NexaPay_Wallet_BR.html', 'w', encoding='utf-8').write(out)
# Pages that open later (and the AI library) are separate files next to the page.
import glob, shutil
entry = open('dist/index.html', encoding='utf-8').read()
for f in glob.glob('dist/*.js'):
    if 'src=' + os.path.basename(f) not in entry and 'src="' + os.path.basename(f) not in entry:
        open('out/' + os.path.basename(f), 'w', encoding='utf-8').write(direct(open(f, encoding='utf-8').read()).replace('\ufffd', '\\uFFFD'))  # claude.ai refuses a raw U+FFFD
print(len(out.encode()), 'bytes')
