import json,sys,re
import os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from build import svg, IDS, NAMES, ZH, BR, COL, HOURS, P
from data import ANIMALS
cards=''
for i,A in enumerate(ANIMALS):
    rec=[1924+i+12*k for k in range(10) if 1970<=1924+i+12*k<=2026]
    cards+=f'<a class="zh-card wb-pop" href="/zodiac/{A["id"]}">{svg(A["id"])}<span class="zh-name">{A["name"]} <span class="cjk" lang="zh-Hant">{A["zh"]}</span></span><span class="zh-meta"><i class="zd-dot" style="background:{COL[A["el"]]}"></i><span class="cjk" lang="zh-Hant">{A["br"]}</span> · {A["pol"]} {A["el"].title()}</span><span class="zh-years">{", ".join(map(str,rec))}</span></a>'
faq=[('What are the 12 Chinese zodiac animals in order?','Rat, Ox, Tiger, Rabbit, Dragon, Snake, Horse, Goat, Monkey, Rooster, Dog and Pig. They are the twelve Earthly Branches, from 子 to 亥.'),
('What is my Chinese zodiac animal?','The animal of your birth year, counted from Lichun, around 4 February. Born in January or early February? You belong to the previous year\'s animal. The finder on this page and the free reading work it out.'),
('What is the Chinese zodiac animal for 2027?','The Goat. 2027 is 丁未, the Year of the Fire Goat, from Lichun on 4 February 2027. Lunar New Year is on 6 February.'),
('Is the Chinese zodiac the same as BaZi?','No. Your zodiac animal is one of the eight characters in a BaZi chart: the branch of your year pillar. BaZi also reads your month, day and hour.')]
faq_html=''.join(f'<details{" open" if k==0 else ""}><summary>{q}</summary><div class="ans">{a}</div></details>' for k,(q,a) in enumerate(faq))
ld={"@context":"https://schema.org","@graph":[
 {"@type":"CollectionPage","name":"The Chinese zodiac: the twelve animals","url":"https://fourpillarsastro.com/zodiac","inLanguage":"en","description":"All twelve Chinese zodiac animals, their years, elements and compatibility.",
  "mainEntity":{"@type":"ItemList","itemListElement":[{"@type":"ListItem","position":i+1,"name":f"Year of the {NAMES[i]}","url":f"https://fourpillarsastro.com/zodiac/{IDS[i]}"} for i in range(12)]}},
 {"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Four Pillars","item":"https://fourpillarsastro.com/"},{"@type":"ListItem","position":2,"name":"Chinese zodiac","item":"https://fourpillarsastro.com/zodiac"}]},
 {"@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faq]}]}
LC=json.load(open(os.path.join(HERE,'lichun.json')))
lichun={y:LC[y][5:10] for y in LC}
t=open(os.path.join(HERE,'page.html')).read()
head=t[:t.index('<script type="application/ld+json">')]
head=re.sub(r'<title>.*?</title>','<title>Chinese zodiac: the 12 animals, their years, elements and compatibility · Four Pillars</title>',head)
head=re.sub(r'<meta name="description" content="[^"]*">','<meta name="description" content="The twelve Chinese zodiac animals: find your animal by birth date (from Lichun, around 4 February), with each sign\'s years, element, personality and best matches.">',head)
for a,b in [('{{URL}}','https://fourpillarsastro.com/zodiac'),('Year of the {{NAME}} {{ZH}} · Chinese zodiac','The Chinese zodiac · the twelve animals'),('{{NAME}} years, the five kinds of {{NAME}}, best matches and the 2027 Fire Goat outlook.','Find your animal and read its years, element and best matches.'),('content="article"','content="website"')]:
    head=head.replace(a,b)
body_start=t.index('<body>'); hdr=t[body_start:t.index('<main>')]
cta=t[t.index('<section id="reading"'):]
html=head+'<script type="application/ld+json">\n'+json.dumps(ld,ensure_ascii=False,indent=1)+'\n</script>\n</head>\n'+hdr+f'''<main>
<div class="wb-wrap">
<nav aria-label="Breadcrumb"><ol class="wb-crumbs"><li><a href="/">HOME</a></li><li aria-current="page">CHINESE ZODIAC</li></ol></nav>
<section class="wb-hero" aria-labelledby="top">
<div class="wb-hero-text">
<p class="wb-kicker"><span class="cjk" lang="zh-Hant">生肖</span> THE CHINESE ZODIAC</p>
<h1 id="top">The twelve animals of the Chinese zodiac</h1>
<div class="wb-answer"><span class="wb-label">THE SHORT ANSWER</span><p>The Chinese zodiac (<span class="cjk" lang="zh-Hant">生肖</span>, shēngxiào) gives each year one of twelve animals, in a fixed order from the <strong>Rat</strong> to the <strong>Pig</strong>. They are the twelve Earthly Branches of BaZi. In BaZi the animal changes at <strong>Lichun, around 4 February</strong>. 2027 is the Year of the <a href="/zodiac/goat">Goat</a>.</p></div>
</div>
<form class="zh-find wb-cta-form" id="finder" style="flex: 1 1 380px">
<span class="wb-label">FIND YOUR ANIMAL</span>
<label class="px-field"><span class="px-label">BIRTH DATE</span><input type="date" id="zh-date" required min="1900-01-01" max="2045-12-31"></label>
<button type="submit" class="wb-btn">▶ FIND MY ANIMAL</button>
<p id="zh-out" role="status" style="min-height: 1.3em">Born in January or early February? This checks the Lichun date for you.</p>
</form>
</section>
</div>
{P['mtn']}
<section class="wb-wrap wb-sec" aria-labelledby="all-h">
<div class="wb-head"><h2 id="all-h">The twelve, in order</h2><p class="wb-muted">Each animal has its own page: years and the five element kinds, personality, compatibility on the wheel, and what the 2027 Fire Goat year means for it. Looking for one year? <a href="/zodiac/years">Every birth year from 1924 to 2043 →</a></p></div>
<div class="zh-grid">{cards}</div>
</section>
<section class="wb-wrap wb-sec" style="padding-top: 0" aria-labelledby="faq-h">
<h2 id="faq-h">Questions about the Chinese zodiac</h2>
<div class="wb-faq">{faq_html}</div>
</section>
</main>
'''+cta
# finder script
js='<script>{const L='+json.dumps(lichun,separators=(',',':'))+';const N='+json.dumps(NAMES)+';const I='+json.dumps(IDS)+';'+r'''const f=document.getElementById('finder'),o=document.getElementById('zh-out');f.addEventListener('submit',e=>{e.preventDefault();const v=document.getElementById('zh-date').value;if(!v)return;let y=+v.slice(0,4);const md=v.slice(5);const lc=L[y];if(lc&&md<lc)y--;if(!L[y]&&!L[y+1]){o.textContent='Try a date between 1900 and 2045.';return}const i=((y-1900)%12+12)%12;const k=(i+0)%12;o.innerHTML='You are a <a href="/zodiac/'+I[k]+'"><strong>'+N[k]+'</strong></a> ('+(y>=1924&&y<=2043?'<a href="/zodiac/'+y+'">'+y+' zodiac year</a>':y+' zodiac year')+(lc&&md<lc?', since you were born before Lichun on '+(+lc.slice(3))+' Feb':'')+'). <a href="/zodiac/'+I[k]+'">Read the '+N[k]+' page ›</a>'});}</script>'''
html=html.replace('<script type="module" src="/js/home.js"></script>',js+'\n<script type="module" src="/js/home.js"></script>')
assert '{{' not in html, html[html.index('{{')-50:html.index('{{')+40]
open(sys.argv[1],'w').write(html)
print('hub ok')
