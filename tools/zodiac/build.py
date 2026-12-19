import json, sys, datetime, os
import os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from data import ANIMALS
P=json.load(open(os.path.join(HERE,'parts.json')))
LC=json.load(open(os.path.join(HERE,'lichun.json')))
IDS=['rat','ox','tiger','rabbit','dragon','snake','horse','goat','monkey','rooster','dog','pig']
NAMES=[i.title() for i in IDS]
ZH=['鼠','牛','虎','兔','龍','蛇','馬','羊','猴','雞','狗','豬']
BR='子丑寅卯辰巳午未申酉戌亥'
STEMS='甲乙丙丁戊己庚辛壬癸'
SEL=['wood','wood','fire','fire','earth','earth','metal','metal','water','water']
COL={'wood':'#5E8A5C','fire':'#A33A2C','earth':'#5C3D24','metal':'#22211F','water':'#3B5B7A'}
HOURS=['23–01','01–03','03–05','05–07','07–09','09–11','11–13','13–15','15–17','17–19','19–21','21–23']
TRINE_EL={0:'water',1:'metal',2:'fire',3:'wood'}
MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
def svg(a,fill='#1A1A18',cls='',label=None):
    vb,path=P['animals'][a]
    path=path.replace('fill="#1A1A18"',f'fill="{fill}"')
    lab=f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    return f'<svg class="px {cls}" viewBox="{vb}" {lab}>{path}</svg>'
def d(s): # 'YYYY-MM-DD hh:mm:ss' -> '4 Feb 1996'
    y,m,dd=s[:10].split('-'); return f'{int(dd)} {MON[int(m)-1]} {y}'
def dayminus(s):
    dt=datetime.date(*map(int,s[:10].split('-')))-datetime.timedelta(days=1)
    return f'{dt.day} {MON[dt.month-1]} {dt.year}'

def page(A):
    i=IDS.index(A['id']); name=A['name']; zh=A['zh']; br=A['br']; slug=A['id']
    years=[1924+i+12*k for k in range(10)]
    rows=''
    for y in years:
        st=STEMS[(y-4)%10]; el=SEL[(y-4)%10]; yy='Yang' if (y-4)%2==0 else 'Yin'
        rows+=f'<tr><td><a href="/zodiac/{y}"><strong>{y}</strong></a></td><td>{d(LC[str(y)])} – {dayminus(LC[str(y+1)])}</td><td class="cjk" lang="zh-Hant">{st}{br}</td><td><i class="sw el-{el}" aria-hidden="true"></i><a href="/zodiac/{el}-{slug}">{el.title()} {name}</a></td></tr>'
    # five types
    seen={}
    for y in range(1924+i,2045,12):
        el=SEL[(y-4)%10]; seen.setdefault(el,[]).append(y)
    order=['wood','fire','earth','metal','water']
    types=''
    for k,el in enumerate(order):
        ys=', '.join(str(y) for y in seen[el] if 1920<y<2040)
        st=STEMS[(seen[el][0]-4)%10]
        types+=f'<li class="zd-type wb-pop" style="--c:{COL[el]};animation-delay:{2*k}s">{svg(slug,COL[el])}<h3><a href="/zodiac/{el}-{slug}" style="text-decoration: none">{el.upper()} {name.upper()}</a> <span class="cjk" lang="zh-Hant">{st}{br}</span></h3><p>{A["types"][el]}</p><p class="zd-years">{ys}</p></li>'
    tri=[(i+4)%12,(i+8)%12]; six=(1-i)%12; clash=(i+6)%12; harm=(7-i)%12
    trel=TRINE_EL[i%4]
    # wheel nodes
    nodes=''
    import math
    for j in range(12):
        ang=math.radians(-90+30*((j-i)%12)); x=50+41*math.cos(ang); y=50+41*math.sin(ang)
        cls='zd-node'+(' is-me' if j==i else '')+(' is-tri' if j in tri else '')+(' is-six' if j==six else '')+(' is-clash' if j==clash else '')+(' is-harm' if j==harm else '')
        nodes+=f'<a class="{cls}" href="/zodiac/{IDS[j]}" style="left:{x:.1f}%;top:{y:.1f}%" aria-label="{NAMES[j]}">{svg(IDS[j])}</a>'
    def pt(j):
        ang=math.radians(-90+30*((j-i)%12)); return (50+41*math.cos(ang),50+41*math.sin(ang))
    def line(a,b,cls):
        (x1,y1),(x2,y2)=pt(a),pt(b); return f'<line class="{cls}" x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" pathLength="100"></line>'
    lines=line(i,tri[0],'l-tri')+line(tri[0],tri[1],'l-tri')+line(tri[1],i,'l-tri')+line(i,six,'l-six')+line(i,clash,'l-clash')+line(i,harm,'l-harm')
    def mate(j): return f'<a href="/zodiac/{IDS[j]}">{NAMES[j]} <span class="cjk" lang="zh-Hant">{ZH[j]}</span></a>'
    rel=f'''<li class="zd-rel wb-pop" style="--c:#5E8A5C"><span class="zd-tag"><span class="cjk" lang="zh-Hant">三合</span> TRIANGLE OF AFFINITY</span><p class="zd-mates">{mate(tri[0])} · {mate(tri[1])}</p><p>The three animals four years apart. Together they form a full {trel.title()} frame (<span class="cjk" lang="zh-Hant">{BR[min(i,tri[0],tri[1])]}{BR[sorted([i]+tri)[1]]}{BR[max(i,tri[0],tri[1])]}</span>): easy teamwork, shared rhythm.</p></li>
<li class="zd-rel wb-pop" style="--c:#3B5B7A"><span class="zd-tag"><span class="cjk" lang="zh-Hant">六合</span> SECRET FRIEND</span><p class="zd-mates">{mate(six)}</p><p>Different temperaments that quietly complete each other. The classic pairing for close friendship and partnership.</p></li>
<li class="zd-rel wb-pop" style="--c:#A33A2C"><span class="zd-tag"><span class="cjk" lang="zh-Hant">沖</span> CLASH</span><p class="zd-mates">{mate(clash)}</p><p>Your opposite on the wheel. Strong pull or strong friction; either way, things move. Not a bad match, a lively one.</p></li>
<li class="zd-rel wb-pop" style="--c:#8A6A2E"><span class="zd-tag"><span class="cjk" lang="zh-Hant">害</span> HARM</span><p class="zd-mates">{mate(harm)}</p><p>A sign that rubs a little. Fine in small doses; misunderstandings need clear words.</p></li>'''
    hours=''.join(f'<li class="zd-h{" is-me" if j==i else ""}"><span class="cjk" lang="zh-Hant">{BR[j]}</span><small>{HOURS[j]}</small></li>' for j in range(12))
    tag,tagen,tagcol,t27=A['y2027']
    others=''.join(f'<a class="zd-other{" is-me" if j==i else ""}" href="/zodiac/{IDS[j]}"{" aria-current=\"page\"" if j==i else ""}>{svg(IDS[j])}<span>{NAMES[j]}</span></a>' for j in range(12))
    pairs_txt=f'{NAMES[tri[0]]} and {NAMES[tri[1]]} (triangle of affinity) and the {NAMES[six]} (secret friend)'
    recent=[y for y in years if y>=1960]
    faq=[
     (f'What years are Rat years?'.replace('Rat',name), f'{", ".join(str(y) for y in recent)} and {years[-1]+12}. In BaZi each {name} year starts at Lichun, around 4 February, not on 1 January or at Lunar New Year.'),
     (f'What element is the {name}?', f'The {name}\'s branch {br} is {A["pol"]} {A["el"].title()}. Each {name} year also has its own element from the year\'s stem, so there are five kinds of {name}: Wood, Fire, Earth, Metal and Water.'),
     (f'Which signs are most compatible with the {name}?', f'Traditionally the {pairs_txt}. The {NAMES[clash]} is the {name}\'s opposite (clash).'),
     (f'Is 2027 a good year for the {name}?', f'2027 is the Year of the Fire Goat (丁未). ' + (f'For the Goat it is its own year (本命年).' if slug=='goat' else f'For the {name} the Goat brings {tagen}' + (f' ({tag}).' if tag else '.')) + ' How it plays out depends on your whole chart, not just your animal.'),
     (f'I was born in January. Am I a {name}?', f'Only if the year before was a {name} year. In BaZi the zodiac year changes at Lichun, around 4 February, so January and early February births belong to the previous year\'s animal.'),
     (f'Is my Chinese zodiac animal my whole chart?', f'No. Your animal is one of the eight characters in your BaZi chart: the branch of your year pillar. Your month, day and hour add seven more, and your Day Master matters most.'),
    ]
    faq_html=''.join(f'<details{" open" if k==0 else ""}><summary>{q}</summary><div class="ans">{a}</div></details>' for k,(q,a) in enumerate(faq))
    faq_ld=',\n'.join(json.dumps({"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}},ensure_ascii=False) for q,a in faq)
    url=f'https://fourpillarsastro.com/zodiac/{slug}'
    title=f'Year of the {name} ({zh}): personality, years, elements and compatibility · Four Pillars'
    desc=f'Chinese zodiac {name} ({zh}, {br}): {A["lede"]}. {name} years and their elements, best and worst matches, and what the 2027 Fire Goat year means for the {name}.'
    shop=''.join(f'<a class="zd-shop wb-pop" href="/shop/zodiac-{p}?animal={slug}" data-product="{p}" data-colour="{col}" data-cam="{cam}" data-animal="{slug}"><span class="zd-shop-img" style="background:{bg}"><img src="/merch/print/v1/animal-{slug}/{f}" alt="{name} {lab} design" width="400" height="400"></span><span class="zd-shop-name">{name} {lab}</span></a>' for p,f,lab,bg,col,cam in [('tote','tote-natural.png','tote','#E9E1CF','natural','lifestyle-front'),('tee','tee-black.png','tee','#22211F','black','front'),('print','print-paper-12x16.png','print','#FAF8F3','paper','context-2'),('mug','mug-white.png','mug','#FFFFFF','white','right')])
    t=open(os.path.join(HERE,'page.html')).read()
    rep=dict(NAME=name,ZH=zh,BR=br,PY=A['py'],SLUG=slug,URL=url,TITLE=title,DESC=desc,LEDE=A['lede'],
      ANIMAL_HERO=svg(slug,'#22211F','zd-hero-animal',f'Pixel {name}'),ENSO=P['enso'].replace('style="position: absolute; left: 50%; top: 50%; width: 92%; margin-left: -46%; margin-top: -46%; opacity: .22"',''),
      MTN=P['mtn'],EL=A['el'].title(),ELC=COL[A['el']],POL=A['pol'],HOUR=HOURS[i],MONTH=A['month'],JIE1=A['jie'][0],JIE2=A['jie'][1],SEASON=A['season'],DIR=A['dirn'],
      FRIENDS=f'{NAMES[tri[0]]}, {NAMES[tri[1]]}, {NAMES[six]}',ROWS=rows,TYPES=types,STORY=A['story'],ELTEXT=A['water'],
      TRAITS=''.join(f'<li>{x}</li>' for x in A['traits']),SHADOWS=''.join(f'<li>{x}</li>' for x in A['shadows']),
      NODES=nodes,LINES=lines,RELS=rel,HOURS=hours,TAG=tag,TAGPILL=(f'<span class="cjk" lang="zh-Hant">{tag}</span> ' if tag else ''),MEETTAG=(tag or '和'),LINK27=f'/blog/{slug}-2027-horoscope',TAGEN=tagen.upper(),TAGCOL=tagcol,T27=t27,GOAT=svg('goat','#A33A2C','zd-goat'),
      SHOP=shop,OTHERS=others,FAQ=faq_html,FAQLD=faq_ld,FIRST=str(recent[-1]),NEXT=str(years[-1]+12),LASTYEAR=str(max(y for y in years if y<=2026)),
      LOWER=name.lower(),RECENT=', '.join(str(y) for y in years if 1970<=y<=2026))
    for k,v in rep.items(): t=t.replace('{{'+k+'}}',v)
    assert '{{' not in t, t[t.index('{{'):t.index('{{')+40]
    return t
if __name__=="__main__":
  out=sys.argv[1]
  for A in ANIMALS:
    open(f'{out}/{A["id"]}.html','w').write(page(A))
  print('built',[a['id'] for a in ANIMALS])
