import sys,json,datetime,csv; sys.path.insert(0,'/mnt/project-files/social/series-3/source')
from lib import *
SITE='https://fourpillarsastro.com'
MO={'lantern':(36,32),'knot':(40,34),'coin':(28,30),'liondance':(32,38),'fan':(32,24),'teapot':(32,26)}
def mo(n,s,frame=0):
    w,h=MO[n]; return f'<div class="mo" style="width:{w*s}px;height:{h*s}px;background:url(src/{n}.png) -{frame*w*s}px 0/auto {h*s}px"></div>'
def cloud(s,pos,op=.9): return f'<img class="cl" src="src/cloud-light.png" style="width:{32*s}px;{pos};opacity:{op}">'
def img(src,w=None,box=True,extra=''): return f'<img class="{"box" if box else "nb"}" src="{src}" style="{f"width:{w}px;" if w else ""}{extra}">'
ZH=dict(rat='鼠',ox='牛',tiger='虎',rabbit='兔',dragon='龍',snake='蛇',horse='馬',goat='羊',monkey='猴',rooster='雞',dog='狗',pig='豬')
PCSS='''
.pin{width:1000px;height:1500px;position:relative;overflow:hidden;padding:64px 72px 0;display:flex;flex-direction:column;background:#F2EEE6;color:#22211F;font-family:VT323,monospace}
.pin header{font-size:24px}
.pin .lab{font-size:24px;margin-top:44px}
.pin h1{font-size:92px;line-height:1.04;margin-top:18px}
.pin h1.sm{font-size:78px}
.pin h1 em{color:#A33A2C;font-style:normal}
.pin .vis{flex:1;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:30px;position:relative;min-height:0}
.pin .sub{font-size:50px;line-height:1.08;color:#3D3A36;margin-bottom:44px}
.pin .bar{margin:0 -72px;background:#22211F;color:#F2EEE6;padding:40px 72px 48px;display:flex;justify-content:space-between;align-items:center}
.pin .bar .u{font-family:'Pixelify Sans';font-size:44px;white-space:nowrap}
.pin .bar .b{font-family:Silkscreen;font-size:24px;letter-spacing:.03em;white-space:nowrap;background:#F2EEE6;color:#22211F;padding:18px 22px;box-shadow:8px 8px 0 #A33A2C}
.pin.dark{background:#22211F;color:#F2EEE6}.pin.dark .lab{color:#BDB6AB}.pin.dark h1 em{color:#E06A55}.pin.dark .sub{color:#D6D0C6}
.pin.dark .bar{background:#F2EEE6;color:#22211F}.pin.dark .bar .b{background:#22211F;color:#F2EEE6}
.pin.red{background:#A33A2C;color:#F2EEE6}.pin.red .lab{color:#F0C9BF}.pin.red h1 em{color:#22211F}.pin.red .sub{color:#F7E3DC}
.pin.red .bar .b{box-shadow:8px 8px 0 #F2EEE6}
.mo{image-rendering:pixelated;flex:none}
.cl{image-rendering:pixelated;position:absolute}
img.box{border:4px solid #22211F;box-shadow:12px 12px 0 #22211F;display:block;max-height:100%;object-fit:cover}
.dark img.box{border-color:#F2EEE6;box-shadow:12px 12px 0 #A33A2C}
img.nb{display:block;image-rendering:pixelated}
.tag{font-family:Silkscreen;font-size:26px;letter-spacing:.08em;background:#A33A2C;color:#F2EEE6;padding:12px 18px}
.dark .tag{background:#F2EEE6;color:#22211F}.red .tag{background:#22211F}
.big{font-family:'DotGothic16';line-height:1}
.cal{display:flex;gap:22px;flex-wrap:wrap;justify-content:center}.cal div{border:4px solid currentColor;background:rgba(250,248,243,.06);padding:14px 20px;text-align:center;box-shadow:8px 8px 0 #22211F;min-width:240px}
.cal b{display:block;font-family:Silkscreen;font-size:20px;font-weight:400;opacity:.8}.cal span{font-family:'Tiny5';font-size:50px}.cal i{display:block;font-style:normal;font-size:30px}
.score{font-family:Tiny5;font-size:150px;line-height:1}.score small{font-size:60px}
.list{display:flex;flex-direction:column;gap:18px;width:100%}.list div{font-size:46px;line-height:1.05;display:flex;gap:22px}.list b{font-family:DotGothic16;font-weight:400;color:#A33A2C;min-width:60px}
.dark .list b{color:#E06A55}.red .list b{color:#22211F}.list div{font-size:52px}
.seal{position:absolute;right:0;top:0;background:#A33A2C;color:#F2EEE6;font-family:DotGothic16;font-size:40px;writing-mode:vertical-rl;padding:14px 8px;box-shadow:6px 6px 0 #22211F}
'''
def pin(theme,label,h1,vis,sub,btn,h1s=False):
    return f'''<section class="pin {theme}"><div class="dots"></div>
<header><span class="logo">{LOGO}<span>FOUR PILLARS</span></span><span>四柱</span></header>
<div class="lab">{label}</div><h1 class="{'sm' if h1s else ''}">{num(h1)}</h1>
<div class="vis">{vis}</div><div class="sub">{sub}</div>
<div class="bar"><span class="u">fourpillarsastro.com</span><span class="b">{btn} ▸</span></div></section>'''
P=[]  # dicts: key,cat,board,link,title,desc,html
def add(key,cat,board,link,title,desc,html): P.append(dict(key=key,cat=cat,board=board,link=SITE+link,title=title,desc=desc,html=html))
B_H='2027 Chinese Horoscope';B_C='Chinese Zodiac Compatibility';B_S='Chinese Zodiac Signs';B_D='BaZi Day Masters';B_N='Chinese New Year 2027';B_M='Chinese Zodiac Gifts & Merch'
# ---- 12 sign horoscopes x2
H=[('rat','a year of small frictions','害太歲','1960, 1972, 1984, 1996, 2008, 2020','The Goat year brushes against the Rat (害太歲): small frictions, tactful moves.'),
('ox','a clash year with Tai Sui','丑未沖','1961, 1973, 1985, 1997, 2009, 2021','The Goat sits opposite the Ox: a clash with Tai Sui. Slow down and plan.'),
('tiger','an easy, steady year','','1962, 1974, 1986, 1998, 2010, 2022','No clash with Tai Sui: a steady Fire Goat year to build on.'),
('rabbit','a year of affinity','三合','1963, 1975, 1987, 1999, 2011, 2023','The Rabbit, Goat and Pig form a triangle of affinity (三合): help comes easily.'),
('dragon','an easy, steady year','','1964, 1976, 1988, 2000, 2012, 2024','No clash with Tai Sui: a calm Fire Goat year to plan your next move.'),
('snake','an easy, steady year','','1965, 1977, 1989, 2001, 2013, 2025','No clash with Tai Sui: a quiet, workable Fire Goat year.'),
('horse','the Goat is your secret friend','六合','1966, 1978, 1990, 2002, 2014, 2026','The Horse and Goat are secret friends (六合): one of the best years of the cycle.'),
('goat','your own year','本命年','1967, 1979, 1991, 2003, 2015, 2027','2027 is your 本命年: wear red, go gently, and read what tradition advises.'),
('monkey','an easy, steady year','','1956, 1968, 1980, 1992, 2004, 2016','No clash with Tai Sui: a steady Fire Goat year for the Monkey.'),
('rooster','an easy, steady year','','1957, 1969, 1981, 1993, 2005, 2017','No clash with Tai Sui: a steady Fire Goat year for the Rooster.'),
('dog','a year that tests the rules','刑太歲','1958, 1970, 1982, 1994, 2006, 2018','The Goat year punishes the Dog (刑太歲): follow the rules, skip the shortcuts.'),
('pig','a year of affinity','三合','1959, 1971, 1983, 1995, 2007, 2019','The Pig, Rabbit and Goat form a triangle of affinity (三合): an open, friendly year.')]
for a,th,zh,yrs,line in H:
    A=a.capitalize(); link=f'/blog/{a}-2027-horoscope'; y=yrs.split(', ')
    tz=f'<div class="tag">{zh}</div>' if zh else ''
    add(f'h-{a}-a','horoscope',B_H,link,f'{A} horoscope 2027: {th}'+(f' ({zh})' if zh else ''),
        f'Chinese horoscope 2027 for the {A}: born in {yrs}? {line} Work, love, money and health in the Year of the Fire Goat, month by month, and what tradition says to do. #{A}Horoscope #ChineseHoroscope2027 #ChineseZodiac #YearOfTheGoat',
        pin('',f'2027 HOROSCOPE · {A.upper()} {ZH[a]}',f'{A} horoscope 2027: <em>{th}</em>',
            f'{cloud(6,"left:0;top:30px")}{cloud(4,"right:10px;bottom:60px")}{sp(a,26)}{tz}',
            f'Born in {", ".join(y[:-1])} or {y[-1]}? Work, love, money and health, month by month.','READ YOUR YEAR'))
    add(f'h-{a}-b','horoscope',B_H,link,f'Born in {y[2]} or {y[3]}? Your {A} horoscope for 2027',
        f'Every {A} year: {yrs}. {line} Read the full 2027 {A} forecast for the Fire Goat year, with love, career, money and health, month by month. #ChineseZodiac #{A} #2027Horoscope #ChineseAstrology',
        pin('dark',f'CHINESE ZODIAC · {A.upper()} · 2027',f'Born in {y[2]} or {y[3]}? Your <em>{A}</em> year ahead',
            f'<div class="row" style="gap:60px"><div class="big" style="font-size:260px;color:#E06A55">{ZH[a]}</div>{sp(a,20,PAPER)}</div>',
            line,'READ THE FORECAST'))
# ---- 10 Day Masters x2
D=[('yang-wood','甲','Jia','Yang Wood','the tall tree','steady, principled and quietly ambitious','#5E8A5C'),
('yin-wood','乙','Yi','Yin Wood','the climbing vine','adaptable, graceful and resourceful','#5E8A5C'),
('yang-fire','丙','Bing','Yang Fire','the sun','warm, generous and visible','#A33A2C'),
('yin-fire','丁','Ding','Yin Fire','the candle flame','perceptive, thoughtful and quietly inspiring','#A33A2C'),
('yang-earth','戊','Wu','Yang Earth','the mountain','reliable, solid and slow to be moved','#5C3D24'),
('yin-earth','己','Ji','Yin Earth','the garden field','nurturing, practical and full of potential','#5C3D24'),
('yang-metal','庚','Geng','Yang Metal','the sword','decisive, direct and strong-willed','#6E6A64'),
('yin-metal','辛','Xin','Yin Metal','the jewel','precise, elegant and sensitive to quality','#6E6A64'),
('yang-water','壬','Ren','Yang Water','the great river','curious, resourceful and restless','#3B5B7A'),
('yin-water','癸','Gui','Yin Water','the rain','intuitive, gentle and quietly persuasive','#3B5B7A')]
for i,(s,c,py,name,img_,traits,col) in enumerate(D):
    link=f'/blog/{s}-day-master'
    add(f'd-{s}-a','daymaster',B_D,link,f'{name} Day Master ({c}): {img_} in BaZi',
        f'Born on a {c} ({py}) day? Your BaZi Day Master is {name}, {img_}: {traits}. Personality, strengths, love, career, your season of birth and what the 2027 Fire Goat year brings. #BaZi #DayMaster #FourPillarsOfDestiny #ChineseAstrology #FiveElements',
        pin('',f'BAZI DAY MASTER · {c} {name.upper()}',f'{name} Day Master: <em>{img_}</em>',
            img(f'src/dm{i}.png',780),f'{traits[0].upper()+traits[1:]}. Personality, love, career and 2027.','READ YOUR TYPE',h1s=len(name+img_)>22))
    add(f'd-{s}-b','daymaster',B_D,link,f'Born on a {c} day? Your Day Master is {name}',
        f'In BaZi (Four Pillars astrology) your Day Master is the element of the day you were born. {c} {py} is {name}, {img_}: {traits}. Find your own Day Master free with a birth chart, then read what it means. #BaZi #DayMaster #ChineseAstrology #Personality',
        pin('dark','WHAT IS YOUR DAY MASTER? · 日主',f'Born on a {c} day? You are <em>{img_}</em>',
            f'<div class="big" style="font-size:420px;color:{col if col!="#6E6A64" else "#BDB6AB"};text-shadow:14px 14px 0 #000">{c}</div><div class="tag">{py.upper()} · {name.upper()}</div>',
            f'{traits[0].upper()+traits[1:]}. Read the full {name} guide.','READ THE GUIDE'))
# ---- compatibility
CP=[('horse','goat',98,'natural match','secret friends · 六合'),('dragon','rooster',95,'natural match','secret friends · 六合'),('rat','ox',94,'natural match','secret friends · 六合'),
('tiger','pig',89,'natural match','secret friends · 六合'),('rabbit','dog',86,'natural match','secret friends · 六合'),('rat','dragon',81,'good match','triangle of affinity · 三合'),
('rat','horse',26,'challenging','clash · 沖'),('ox','goat',25,'challenging','clash · 沖'),('tiger','monkey',25,'challenging','clash · 沖'),
('rabbit','rooster',26,'challenging','clash · 沖'),('dragon','dog',33,'challenging','clash · 沖'),('snake','pig',26,'challenging','clash · 沖')]
for k,(a,b,sc,v,rel) in enumerate(CP):
    A,Bn=a.capitalize(),b.capitalize(); good=sc>60
    th='dark' if k%2 else ''
    col=PAPER if th else INK
    add(f'c-{a}-{b}','compat',B_C,f'/compatibility/{a}-{b}',f'{A} and {Bn} compatibility: {sc}/100, {v}',
        f'{A} and {Bn} in Chinese zodiac compatibility: {sc}/100, {v}. A {rel.split(" · ")[0]} pair ({rel.split(" · ")[1]}). What it means for love, friendship and work, and how to make it work. Check any two signs free. #ChineseZodiacCompatibility #{A} #{Bn} #ZodiacLove',
        pin(th,'CHINESE ZODIAC COMPATIBILITY · 合婚',f'{A} + {Bn}: <em>{v}</em>' if good else f'{A} + {Bn}: a <em>{v}</em> match?',
            f'<div class="row" style="gap:44px">{sp(a,15,col)}<div class="score">{sc}<small>/100</small></div>{sp(b,15,col)}</div><div class="tag">{rel.upper()}</div>',
            'Love, friendship and work, and how to make it work. Check any two signs free.','CHECK YOUR MATCH'))
add('c-calc-b','compat',B_C,'/compatibility','Chinese zodiac compatibility chart: all 78 pairs scored',
    'Which Chinese zodiac signs are compatible? Our chart scores all 78 pairs: secret friends (六合), triangles of affinity (三合), clashes (沖) and harms (害). Pick your sign and theirs for the full reading. #ChineseZodiacCompatibility #ChineseZodiac #ZodiacChart #LoveMatch',
    pin('red','ALL 78 PAIRS · 合婚','Who is your <em>best match</em> in the Chinese zodiac?',f'<div class="g12">{"".join(f"<div>{sp(n,8,PAPER)}</div>" for n in ZH)}</div><div class="tag">SECRET FRIENDS · TRIANGLES · CLASHES</div>',
        'Pick your sign and theirs: a score and a reading for every pair.','FIND YOUR MATCH'))
# ---- CNY (all before 13 Jan)
CNY='/blog/chinese-new-year-2027'
add('n-calendar','cny',B_N,CNY,'Chinese New Year 2027 calendar: every date from Laba to the Lantern Festival',
    'Chinese New Year 2027 is a season, not a day: Laba on 15 January, Little New Year on 30 January, New Year\'s Eve on 5 February, New Year\'s Day on Saturday 6 February, the God of Wealth on 10 February and the Lantern Festival on 20 February. #ChineseNewYear2027 #LunarNewYear #SpringFestival #YearOfTheGoat',
    pin('red','CHINESE NEW YEAR 2027 · 春節','The <em>Chinese New Year</em> 2027 calendar',
        '<div class="cal"><div><b>LABA 臘八</b><span>15 JAN</span></div><div><b>LITTLE NEW YEAR</b><span>30 JAN</span></div><div><b>NEW YEAR\'S EVE</b><span>5 FEB</span></div><div><b>NEW YEAR 春節</b><span>6 FEB</span></div><div><b>GOD OF WEALTH</b><span>10 FEB</span></div><div><b>LANTERNS 元宵</b><span>20 FEB</span></div></div>',
        'Three weeks of preparation, then fifteen days of celebration.','SEE EVERY DATE'))
add('n-do-avoid','cny',B_N,CNY,'Chinese New Year taboos: what to do and avoid on New Year\'s Day 2027',
    'Chinese New Year taboos for 6 February 2027: wear red, give red envelopes, eat dumplings and fish. Avoid sweeping, washing your hair, knives and scissors, and lending money. Most taboos are wordplay and lift on the fifth day. #ChineseNewYear #LunarNewYear2027 #ChineseTraditions #GoodLuck',
    pin('','NEW YEAR\'S DAY · 6 FEB 2027 · 宜忌','What to do and <em>avoid</em> on Chinese New Year',
        '<div class="list"><div><b>宜</b>Wear red, and something new</div><div><b>宜</b>Give red envelopes</div><div><b>宜</b>Eat dumplings, fish and nian gao</div><div><b>忌</b>Sweeping or taking out rubbish</div><div><b>忌</b>Washing your hair</div><div><b>忌</b>Knives, scissors and lending money</div></div>',
        'Most taboos are wordplay, and they lift on the fifth day.','READ ALL THE RULES',h1s=True))
add('n-hongbao','cny',B_N,CNY,'Red envelope rules for Chinese New Year 2027 (hongbao etiquette)',
    'Red envelope (hongbao, lai see) etiquette for Lunar New Year 2027: even amounts only, 8 for prosperity and never 4, new clean notes, both hands to give and receive, and never open it in front of the giver. Who gives to whom, explained. #RedEnvelope #Hongbao #ChineseNewYear #LunarNewYear2027',
    pin('red','HONGBAO · LAI SEE · 紅包','Red envelope <em>rules</em> for Chinese New Year',
        '<div class="list"><div><b>8</b>Even amounts only. 8 sounds like prosperity</div><div><b>4</b>Never 4: it sounds like death</div><div><b>新</b>New, clean notes</div><div><b>雙</b>Give and receive with both hands</div><div><b>藏</b>Don\'t open it in front of the giver</div></div>',
        'Who gives, who receives, and how much.','READ THE ETIQUETTE',h1s=True))
add('n-taisui','cny',B_N,CNY,'Tai Sui 2027: the 4 Chinese zodiac signs to take care in the Fire Goat year',
    'In 2027 the Goat (值太歲, your own year), Ox (沖太歲, clash), Dog (刑太歲, punishment) and Rat (害太歲, harm) sit in a tense relation with Tai Sui, General Miao Bing (繆丙). What tradition says to do in the first lunar month. #TaiSui #ChineseZodiac2027 #YearOfTheGoat #ChineseHoroscope',
    pin('dark','TAI SUI 2027 · 太歲 · 繆丙','4 signs that meet <em>Tai Sui</em> in 2027',
        f'<div class="row" style="gap:40px">{"".join(f"<div class=colv style=gap:14px>{sp(n,10,PAPER)}<div class=tag>{t}</div></div>" for n,t in [("goat","值"),("ox","沖"),("dog","刑"),("rat","害")])}</div>',
        'Goat, Ox, Dog and Rat: what tradition says to do in the first lunar month.','ARE YOU ONE?'))
add('n-blind','cny',B_N,CNY,'Why 2027 is a "blind year" with no Lichun (and why BaZi doesn\'t mind)',
    'The lunar year 丁未 runs from 6 February 2027 to 25 January 2028, and Lichun (the start of spring) falls outside it, on 4 February in both years. Folk tradition calls this a blind or spring-less year (盲年). Here is what it means, and why BaZi charts are not affected. #ChineseNewYear2027 #ChineseAstrology #BaZi #LunarCalendar',
    pin('','盲年 · 無春年','Why 2027 is a <em>"blind year"</em>',
        f'{cloud(7,"left:10px;top:20px")}<div class="row" style="gap:50px">{mo("lantern",6)}{sp("goat",18,RED)}{mo("lantern",6)}</div><div class="cal"><div><b>LUNAR YEAR 丁未</b><span>6 FEB 2027</span><i>to 25 Jan 2028</i></div><div><b>LICHUN 立春</b><span>4 FEB</span><i>both years</i></div></div>',
        'No start of spring inside the lunar year. What it means, and what it doesn\'t.','READ WHY'))
add('n-fire-goat','cny',B_N,'/2027-fire-goat','2027 Year of the Fire Goat (丁未): dates, meaning and your sign',
    '2027 is the Year of the Fire Goat, 丁未 (Yin Fire over the Goat). It begins at Lichun on 4 February 2027 and Lunar New Year is 6 February. What the year means and how the Goat meets each of the 12 signs. #YearOfTheGoat #2027 #ChineseNewYear #ChineseZodiac',
    pin('dark','2027 · 丁未 · YIN FIRE GOAT','What the <em>Fire Goat</em> year means',
        f'<div class="row" style="gap:40px"><div class="big" style="font-size:230px;color:#E06A55">丁</div>{sp("goat",22,PAPER)}<div class="big" style="font-size:230px">未</div></div>',
        'From 4 February 2027: the meaning of the year and how it meets your sign.','READ THE YEAR'))
add('n-lion','cny',B_N,CNY,'Chinese New Year 2027 traditions: getting ready before 5 February',
    'Getting ready for Chinese New Year 2027: clean the whole house before the Eve (掃塵), get your haircut, hang red couplets and an upside-down 福, serve a whole fish at the reunion dinner (年年有餘) and stay up past midnight (守歲). #ChineseNewYear #LunarNewYear #ChineseTraditions #SpringFestival',
    pin('red','BEFORE MIDNIGHT · 5 FEB 2027 · 除夕','How to get ready for <em>Chinese New Year</em>',
        f'<div class="row" style="gap:50px;align-items:flex-end">{mo("liondance",9)}<div class="big" style="font-size:240px;transform:rotate(180deg)">福</div></div>',
        'Clean, cut your hair, hang the 福 upside down, and keep some fish.','READ THE TRADITIONS'))
# ---- explainers
add('e-bazi-a','explainer',B_D,'/what-is-bazi','What is BaZi? The Four Pillars of Destiny, explained simply',
    'BaZi (八字, eight characters) is Chinese Four Pillars astrology: your birth year, month, day and hour, each written as a heavenly stem and an earthly branch. Learn the Day Master, the five elements, yin and yang and luck pillars in plain English. #BaZi #FourPillarsOfDestiny #ChineseAstrology #FiveElements',
    pin('','八字 · BAZI 101','What is <em>BaZi</em>? Your eight characters, explained',
        pillars([('HOUR','庚','午',''),('DAY','甲','子','day'),('MONTH','壬','寅',''),('YEAR','丁','未','')],110),
        'Year, month, day and hour: four pillars, eight characters, one chart.','LEARN BAZI'))
add('e-bazi-b','explainer',B_D,'/what-is-bazi','Your Chinese zodiac animal is only 1 of your 8 characters',
    'Most people know their Chinese zodiac animal, but in BaZi it is just one of eight characters. The day you were born gives your Day Master, the heart of the chart. Here is how the Four Pillars of Destiny work. #BaZi #ChineseZodiac #ChineseAstrology #FourPillars',
    pin('dark','BEYOND YOUR ZODIAC SIGN · 八字','Your animal is just <em>1 of 8</em> characters',
        f'<div class="row" style="gap:30px">{"".join(f"<div class=big style=font-size:150px;color:{c}>{ch}</div>" for ch,c in [("丁","#BDB6AB"),("未","#E06A55"),("壬","#BDB6AB"),("寅","#BDB6AB")])}</div><div class="row" style="gap:30px">{"".join(f"<div class=big style=font-size:150px;color:#BDB6AB>{ch}</div>" for ch in "甲子庚午")}</div>',
        'The year animal is one character. Meet the other seven.','READ THE GUIDE'))
add('e-elements','explainer',B_D,'/what-is-bazi','The five elements in Chinese astrology: wood, fire, earth, metal, water',
    'The five elements (五行, wu xing) are phases of movement: wood grows, fire flourishes, earth grounds, metal refines and water stores. In BaZi your chart is a balance of all five. Learn how they feed and control each other. #FiveElements #WuXing #ChineseAstrology #BaZi',
    pin('','五行 · WU XING','The <em>five elements</em> of Chinese astrology',
        cycle(['wood','fire','earth','metal','water'],120),'Wood, fire, earth, metal and water: how they feed and control each other.','LEARN THE CYCLE'))
add('e-zodiac-b','explainer',B_S,'/zodiac','The 12 Chinese zodiac animals in order, with their years',
    'The 12 Chinese zodiac animals in order: Rat, Ox, Tiger, Rabbit, Dragon, Snake, Horse, Goat, Monkey, Rooster, Dog and Pig. Find your animal by birth date (from Lichun, around 4 February), with each sign\'s years, element, personality and best matches. #ChineseZodiac #ZodiacAnimals #ChineseAstrology #ChineseZodiacSigns',
    pin('dark','十二生肖 · THE 12 ANIMALS','The 12 Chinese zodiac animals, <em>in order</em>',f'<div class="g12">{"".join(f"<div>{sp(n,8,PAPER)}</div>" for n in ZH)}</div>',
        'Years, element, personality and best matches for every sign.','FIND YOUR ANIMAL'))
add('e-zodiac-c','explainer',B_S,'/zodiac','Born in January? Your Chinese zodiac sign might surprise you',
    'Your Chinese zodiac animal changes at Lichun (around 4 February), not on 1 January and not always on Lunar New Year. Born between 1 January and early February? You probably belong to the previous year\'s animal. Check yours by date. #ChineseZodiac #ChineseZodiacSigns #Lichun #ChineseAstrology',
    pin('red','立春 · LICHUN · 4 FEB','Born in <em>January</em>? Check your animal again',
        f'<div class="row" style="gap:50px">{sp("horse",16,PAPER)}<div class="big" style="font-size:120px">→</div>{sp("goat",16,PAPER)}</div><div class="tag">THE ANIMAL CHANGES AT LICHUN</div>',
        'The zodiac year starts around 4 February, not on 1 January.','CHECK BY DATE'))
add('e-chart-b','explainer',B_D,'/','Free BaZi calculator: your Four Pillars birth chart in seconds',
    'A free BaZi calculator: enter your birth date, time and place to see your Four Pillars chart, your Day Master, your Chinese zodiac animal and your five-element balance, with a reading in plain English. No sign-up needed. #BaZiCalculator #BaZi #FreeBirthChart #ChineseAstrology',
    pin('dark','FREE BAZI CALCULATOR · 八字','Your <em>BaZi</em> chart, free, in seconds',
        f'<div class="row" style="gap:40px">{ic("wood",110)}{ic("fire",110)}{ic("earth",110,PAPER)}{ic("metal",110,PAPER)}{ic("water",110,PAPER)}</div><div class="tag">DAY MASTER · ANIMAL · ELEMENT BALANCE</div>',
        'Enter your birth date and time. Get your Four Pillars and a plain-English reading.','GET YOUR CHART'))
add('e-dm-hub','explainer',B_D,'/blog','The 10 Day Masters of BaZi: which one are you?',
    'The 10 BaZi Day Masters: the tall tree, the climbing vine, the sun, the candle flame, the mountain, the garden field, the sword, the jewel, the great river and the rain. Find yours with a free chart, then read your guide. #BaZi #DayMaster #ChineseAstrology #PersonalityTypes',
    pin('','十天干 · THE 10 DAY MASTERS','Which of the <em>10 Day Masters</em> are you?',
        f'<div class="row" style="gap:22px;flex-wrap:wrap;width:100%">{"".join(f"<div class=big style=font-size:120px;color:{c}>{ch}</div>" for _,ch,_,_,_,_,c in D)}</div><div class="list" style="font-size:40px">'+'</div>',
        'Tree, vine, sun, candle, mountain, field, sword, jewel, river or rain.','FIND YOURS'))
# ---- merch
M=[('zodiac-tee','animal-goat/tee-black.jpg','Zodiac animal tee','Minimal pixel Chinese zodiac tee: pick your animal','Your Chinese zodiac animal as a minimal black pixel design with its character, on a heavyweight tee. All 12 animals, ivory or black. A quiet gift for Lunar New Year 2027. #ChineseZodiac #ZodiacGifts #PixelArt #LunarNewYearGift','?animal=goat'),
('twelve-tee','twelve/tee-ivory.jpg','The Twelve tee','The Twelve: all 12 Chinese zodiac animals on one tee','All twelve Chinese zodiac animals in minimal pixel art on one tee. Ivory or black. Designed by Four Pillars. #ChineseZodiac #PixelArt #ZodiacShirt #ChineseNewYearGift',''),
('twelve-print','twelve/print-paper.jpg','The Twelve print','Chinese zodiac poster: the 12 animals in pixel art','A minimal art print of the 12 Chinese zodiac animals in pixel art, on matte paper. A calm piece for a study or nursery. #ChineseZodiac #WallArt #PixelArt #ZodiacPoster',''),
('zodiac-mug','animal-dragon/mug-white.jpg','Zodiac animal mug','Chinese zodiac mug: your animal in pixels','A white mug with your Chinese zodiac animal and its character in minimal pixel art. All 12 animals. #ChineseZodiac #ZodiacMug #PixelArt #GiftIdeas','?animal=dragon'),
('zodiac-crewneck','animal-rabbit/crew-sand.jpg','Embroidered crewneck','Embroidered Chinese zodiac sweatshirt','Your Chinese zodiac animal embroidered on a soft crewneck, sand or black. All 12 animals. #ChineseZodiac #EmbroideredSweatshirt #ZodiacGifts','?animal=rabbit'),
('zodiac-cap','animal-dragon/cap-black.jpg','Embroidered cap','Embroidered Chinese zodiac cap','A small embroidered Chinese zodiac animal on a cap. Pick your sign. #ChineseZodiac #EmbroideredCap #ZodiacGifts','?animal=dragon'),
('cloud-tee','motif-cloud/tee-black.jpg','Pixel cloud tee','Auspicious cloud tee in pixel art (祥雲)','The auspicious cloud (祥雲), a classic Chinese motif, as a minimal pixel-art tee. No words. #ChineseArt #PixelArt #MinimalistTee',''),
('gate-hoodie','motif-gate/hoodie-black.jpg','Temple gate hoodie','Temple gate hoodie: a pixel paifang (牌坊)','A Chinese temple gate (牌坊, paifang) in minimal pixel art on a heavy hoodie. No words. #ChineseArt #PixelArt #Hoodie',''),
('lion-head-hoodie','motif-lionhead/hoodie-sand.jpg','Lion head hoodie','Lion dance hoodie: a pixel lion head (醒獅)','The lion-dance head (醒獅) in pixel art on a heavy hoodie, black or sand. Made for Lunar New Year. #LionDance #ChineseNewYear #PixelArt #Hoodie','?colour=sand'),
('goat-new-year-cards','animal-goat/card-red.jpg','Year of the Goat cards','Year of the Goat cards for Lunar New Year 2027','Ten pixel-goat greeting cards for Lunar New Year 2027, the Year of the Fire Goat. #LunarNewYear #ChineseNewYearCards #YearOfTheGoat #GreetingCards',''),
('zodiac-socks','animal-goat/socks-red.jpg','Red zodiac socks','Red socks for your 本命年 (zodiac year)','Tradition says to wear red in your own zodiac year (本命年). In 2027 that is the Goat. Red socks with your animal in pixels. #ChineseNewYear #YearOfTheGoat #ZodiacGifts #RedForLuck','?animal=goat'),
('twelve-stickers','twelve/sticker-white.jpg','The Twelve sticker sheet','Chinese zodiac sticker sheet: 12 pixel animals','A sticker sheet of all 12 Chinese zodiac animals in minimal pixel art. #ChineseZodiac #Stickers #PixelArt #StationeryGifts','')]
for i,(slug,im,name,title,desc,q) in enumerate(M):
    th=['','dark','red'][i%3]
    add(f'm-{slug}','merch',B_M,f'/shop/{slug}{q}',title,desc,
        pin(th,'FOUR PILLARS SHOP · 生肖',f'{name}',img(f'src/scene/{im}',740),desc.split('. ')[0].rstrip('.')+'.','SHOP NOW'))
json.dump([{k:v for k,v in p.items() if k!='html'} for p in P],open('/tmp/pins2/pins.json','w'),ensure_ascii=False,indent=1)
head=f'''<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;500;600&family=VT323&family=Silkscreen&family=DotGothic16&family=Tiny5&display=swap" rel="stylesheet"><style>{CSS}{PCSS}.pin .g12{{gap:56px 24px}}</style></head><body>'''
for p in P: open(f"/tmp/pins2/{p['key']}.html",'w').write(head+p['html']+'</body></html>')
print(len(P))
