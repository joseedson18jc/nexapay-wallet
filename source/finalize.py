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
meta_extra = None
meta += '\n<!-- Optional: URL of your own Claude proxy (it keeps the API key on the server). Safe to publish. Empty = each visitor adds their own key. -->\n<meta name="nexapay-ai-endpoint" content="' + os.environ.get('NEXAPAY_AI_ENDPOINT', '') + '" />'
fonts = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500;600&family=Schibsted+Grotesk:wght@600;700;800&display=swap">')
out = ('<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n'
       '<title>NexaPay Trading - Brazil</title>\n' + meta + '\n' + open('theme_head.html', encoding='utf-8').read().rstrip('\n') + '\n' + fonts + '\n<style>' + css + '</style>\n</head>\n<body>\n'
       '<div id="root"><p style="font:15px system-ui,sans-serif;padding:24px;color:#57564f">NexaPay Trading Wallet…</p></div>\n'
       '<script type="module">' + js + '</script>\n' + open('theme_body.html', encoding='utf-8').read().rstrip('\n') + '\n</body>\n</html>\n')
os.makedirs('out', exist_ok=True)
open('out/NexaPay_Wallet_BR.html', 'w', encoding='utf-8').write(out)
print(len(out.encode()), 'bytes')
