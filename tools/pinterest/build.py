import sys; sys.path.insert(0,'/mnt/project-files/social/series-3/source')
from lib import *
MO={'lantern':(36,32),'knot':(40,34),'coin':(28,30),'liondance':(32,38),'fan':(32,24)}
def mo(n,s,frame=0,inv=False):
    w,h=MO[n]
    return f'<div class="mo" style="width:{w*s}px;height:{h*s}px;background:url(src/{n}.png) -{frame*w*s}px 0/auto {h*s}px;{"filter:invert(1)" if inv else ""}"></div>'
cloud=lambda s:f'<img class="cl" src="src/cloud-light.png" style="width:{32*s}px">'
PCSS='''
.pin{width:1000px;height:1500px;position:relative;overflow:hidden;padding:64px 72px 0;display:flex;flex-direction:column;background:#F2EEE6;color:#22211F;font-family:VT323,monospace}
.pin header{font-size:24px}
.pin .lab{font-size:24px;margin-top:44px}
.pin h1{font-size:96px;line-height:1.04;margin-top:18px}
.pin h1 em{color:#A33A2C;font-style:normal}
.pin .vis{flex:1;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:30px;position:relative}
.pin .sub{font-size:52px;line-height:1.08;color:#3D3A36;margin-bottom:44px}
.pin .bar{margin:0 -72px;background:#22211F;color:#F2EEE6;padding:40px 72px 48px;display:flex;justify-content:space-between;align-items:center}
.pin .bar .u{font-family:'Pixelify Sans';font-size:44px;white-space:nowrap}
.pin .bar .b{font-family:Silkscreen;font-size:24px;letter-spacing:.03em;white-space:nowrap;background:#F2EEE6;color:#22211F;padding:18px 22px;box-shadow:8px 8px 0 #A33A2C}
.mo{image-rendering:pixelated;flex:none}
.cl{image-rendering:pixelated;position:absolute;opacity:.9}
.tag{font-family:Silkscreen;font-size:26px;letter-spacing:.08em;background:#A33A2C;color:#F2EEE6;padding:12px 18px}
.cal{display:flex;gap:22px}.cal div{border:4px solid #22211F;background:#FAF8F3;padding:16px 20px;text-align:center;box-shadow:8px 8px 0 #22211F}
.cal b{display:block;font-family:Silkscreen;font-size:22px;font-weight:400;color:#4F4B46}.cal span{font-family:'Tiny5';font-size:56px}
'''
def pin(key,label,h1,vis,sub,btn):
    return key,f'''<section class="pin"><div class="dots"></div>
<header><span class="logo">{LOGO}<span>FOUR PILLARS</span></span><span>四柱</span></header>
<div class="lab">{label}</div><h1>{num(h1)}</h1>
<div class="vis">{vis}</div><div class="sub">{sub}</div>
<div class="bar"><span class="u">fourpillarsastro.com</span><span class="b">{btn} ▸</span></div></section>'''
P=[]
P.append(pin('cny-2027','CHINESE NEW YEAR 2027 · 春節','Chinese New Year 2027: the Year of the <em>Fire Goat</em>',
 f'''{cloud(7).replace('style="','style="left:10px;top:40px;')}{cloud(5).replace('style="','style="right:40px;top:10px;')}
 <div class="row" style="gap:70px;align-items:flex-end">{mo('lantern',7)}{sp('goat',22,RED)}{mo('lantern',7)}</div>
 <div class="cal"><div><b>LUNAR NEW YEAR</b><span>6 FEB</span></div><div><b>LANTERN FESTIVAL</b><span>20 FEB</span></div></div>''',
 'Key dates, red envelopes, what to do and what to avoid, and the signs that meet Tai Sui.','READ THE GUIDE'))
P.append(pin('horoscope-2027','2027 CHINESE HOROSCOPE · 丁未','2027 horoscope: what the Fire Goat year means for <em>your sign</em>',
 grid12(8),'What the Fire Goat year means, and how it meets each of the 12 Chinese zodiac signs.','FIND YOUR SIGN'))
P.append(pin('compatibility','CHINESE ZODIAC COMPATIBILITY · 合婚','Are you <em>compatible?</em> Chinese zodiac love match',
 f'''<div class="pair" style="width:100%"><div class="pill">{sp('rabbit',13)}<div class="sub">Rabbit 兔</div></div><div class="plus" style="color:#A33A2C">♥</div><div class="pill">{sp('dog',13)}<div class="sub">Dog 狗</div></div></div>
 <div class="tag">SECRET FRIENDS · 六合</div>''',
 'Check any two signs: secret friends, triangles of affinity, clashes, with a score for all 78 pairs.','CHECK YOUR MATCH'))
P.append(pin('zodiac-signs','THE 12 CHINESE ZODIAC SIGNS · 生肖','What is my Chinese <em>zodiac sign?</em>',
 f'''<div class="row" style="gap:50px;align-items:flex-end">{sp('rat',16)}{sp('ox',16)}{sp('tiger',16)}</div>
 <div class="tag">IT STARTS AT LICHUN, NOT 1 JANUARY</div>''',
 'Born in January or early February? You may not be the sign you think. Find your animal, element and best matches.','FIND YOUR ANIMAL'))
P.append(pin('free-bazi-chart','FREE BAZI BIRTH CHART · 八字','Your free <em>BaZi</em> chart: meet your Day Master',
 pillars([('HOUR','庚','午',''),('DAY','甲','子','day'),('MONTH','壬','寅',''),('YEAR','丁','未','')],110),
 'Enter your birth date and time to see your Four Pillars, your Day Master and your five-element balance.','GET YOUR CHART'))
html=f'''<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;500;600&family=VT323&family=Silkscreen&family=DotGothic16&family=Tiny5&display=swap" rel="stylesheet">
<style>{CSS}{PCSS}</style></head><body>'''
for k,h in P: open(f'/tmp/pins/{k}.html','w').write(html+h+'</body></html>')
print([k for k,_ in P])
