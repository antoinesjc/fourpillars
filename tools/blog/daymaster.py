"""Generate the ten Day Master guides (tools/blog/articles/<x>-day-master.html).

    python3 tools/blog/daymaster.py && python3 tools/blog/build.py

Personality lines (strengths, watch, thrives) match src/content.js, the free
reading, so the blog and the reading say the same thing. Hero art comes from
dm_art.py via the {{DMART:x}} placeholder.
"""
import json
import pathlib

OUT = pathlib.Path(__file__).resolve().parent / "articles"
CLOUDS = ('<div class="bl-sky" aria-hidden="true"><i class="bl-c" style="--y:2%;--w:192px;--t:95s;--d:-10s"></i><i class="bl-c" style="--y:4%;--w:128px;--t:95s;--d:-58s"></i>'
          '<i class="bl-c" style="--y:36%;--w:96px;--t:70s;--d:-30s"></i><i class="bl-c" style="--y:40%;--w:160px;--t:70s;--d:-65s"></i>'
          '<i class="bl-c" style="--y:70%;--w:224px;--t:120s;--d:-80s"></i><i class="bl-c" style="--y:74%;--w:128px;--t:120s;--d:-20s"></i></div>')
ORDER = '甲乙丙丁戊己庚辛壬癸'
ELEMENT = {'wood': ('木', '#5E8A5C'), 'fire': ('火', '#A33A2C'), 'earth': ('土', '#5C3D24'), 'metal': ('金', '#22211F'), 'water': ('水', '#3B5B7A')}
GEN = ['wood', 'fire', 'earth', 'metal', 'water']          # each produces the next
SEASON_ICON = ['mo-bamboo', 'mo-fan', 'mo-coin', 'mo-lantern']
SEASON = [('春', 'SPRING · FEB TO MAY'), ('夏', 'SUMMER · MAY TO AUG'), ('秋', 'AUTUMN · AUG TO NOV'), ('冬', 'WINTER · NOV TO FEB')]
TEN_GOD_EN = {'比肩': 'Friend', '劫財': 'Rob Wealth', '食神': 'Eating God', '傷官': 'Hurting Officer', '偏財': 'Indirect Wealth',
              '正財': 'Direct Wealth', '七殺': 'Seven Killings', '正官': 'Direct Officer', '偏印': 'Indirect Resource', '正印': 'Direct Resource'}


def c(t):
    return f'<span class="cjk" lang="zh-Hant">{t}</span>'


# What each element is to a Day Master of a given element: (title, text) by role.
ROLES = {
 'wood': {'resource': ('The rain', 'Water feeds the roots: mothers, teachers, learning, rest and support. Too much and the plant floats away.'),
          'friends': ('The forest', 'Other plants: siblings, friends, rivals. Company and strength, and competition for the same light.'),
          'output': ('The blossom', 'What the plant gives off: talent, voice, creativity, children. Wood burns to make fire, so it costs energy.'),
          'wealth': ('The soil', "What the roots grip and hold: money, property, and for men in classical texts, the partner."),
          'power': ('The axe', 'What cuts and shapes the plant: bosses, rules, pressure, status, and for women in classical texts, the partner. The right cut turns a tree into a pillar.')},
 'fire': {'resource': ('The firewood', 'Wood keeps the flame alive: mothers, mentors, learning and rest. Without fuel, fire gutters out.'),
          'friends': ('Other flames', 'Siblings, friends, rivals. More fire means more warmth, and a fight over the same fuel.'),
          'output': ('The ashes', 'Fire turns to earth: what you make, say and teach, and for women in classical texts, children. Generous, and tiring.'),
          'wealth': ('The forge', 'Fire melts metal into shape: money, deals, the things you can work on, and for men in classical texts, the partner.'),
          'power': ('The water', 'What puts a fire in its place: bosses, rules, deadlines, status, and for women in classical texts, the partner.')},
 'earth': {'resource': ('The warm sun', 'Fire makes earth: mothers, mentors, study, warmth and rest. Cold earth grows nothing.'),
           'friends': ('The hills', 'Other earth: siblings, friends, rivals. Solid company, and a crowd that can block the view.'),
           'output': ('The ore', 'Earth gives birth to metal: skills, results, speech, and for women in classical texts, children.'),
           'wealth': ('The river', "Earth holds and channels water: money, property, and for men in classical texts, the partner."),
           'power': ('The roots', 'Wood breaks up the ground: bosses, rules, pressure, status, and for women in classical texts, the partner. The right roots keep soil from washing away.')},
 'metal': {'resource': ('The mine', 'Earth gives birth to metal: mothers, mentors, learning and protection. Too much and the ore stays buried.'),
           'friends': ('Other blades', 'Siblings, friends, rivals. Strength in numbers, and a clash of edges.'),
           'output': ('The polish', 'Metal makes water: ideas, words, wit, and for women in classical texts, children. Water washes the blade and shows its shine.'),
           'wealth': ('The timber', 'What the blade cuts and shapes: money, property, and for men in classical texts, the partner.'),
           'power': ('The forge', 'Fire melts and tempers metal: bosses, rules, pressure, status, and for women in classical texts, the partner. The forge turns ore into a tool.')},
 'water': {'resource': ('The spring', 'Metal is the rock that water springs from: mothers, mentors, learning and rest.'),
           'friends': ('The sea', 'Other water: siblings, friends, rivals. Rivers join and grow, and sometimes flood.'),
           'output': ('The green', 'Water feeds wood: ideas, talent, words, and for women in classical texts, children.'),
           'wealth': ('The steam', 'Water puts out and tames fire: money, deals, and for men in classical texts, the partner.'),
           'power': ('The banks', 'Earth dams and directs water: bosses, rules, pressure, status, and for women in classical texts, the partner. Banks turn a flood into a river.')},
}

SEASONS = {
 'wood': [('in full sap', 'Strong and fast-growing. It wants Metal to prune it into shape and Fire to give its strength an outlet.'),
          ('thirsty', 'Leafy and generous, but drying out. Water is its first need: rest, study, people who refill it.'),
          ('meets the axe', 'Metal season. Pressure and discipline shape it; Water softens the blade and turns pressure into skill.'),
          ('frozen', 'Dormant and deep-rooted. It needs Fire, the winter sun 丙, to warm the roots and wake it up.')],
 'fire': [('well fed', 'Wood is everywhere, so the fire burns easily. It wants Earth to give its heat a use, and a little Water to keep it steady.'),
          ('at full blaze', 'The peak of the year. Too much heat burns out: Water to cool it and Earth to ground it come first.'),
          ('fading', 'Metal season drains the flame. It needs Wood, fuel, and good people around it to keep burning.'),
          ('in the dark', 'The weakest season for fire, and the most needed. Wood to feed it and other fire for company.')],
 'earth': [('being broken', 'Wood season breaks the ground. It needs Fire to warm it and other Earth to hold firm.'),
           ('dry and hot', 'Parched by summer fire. Water comes first, so it can grow something instead of cracking.'),
           ('giving its harvest', 'Metal season draws earth\'s strength into results. It needs Fire to refill it.'),
           ('frozen', 'Cold, wet ground grows nothing. It needs Fire, the winter sun 丙, before anything else.')],
 'metal': [('still in the ore', 'Weak in wood season. It needs Earth to protect it and other Metal to stand with.'),
           ('in the furnace', 'Summer fire melts metal. Wet Earth and Water cool it and keep it whole.'),
           ('at its sharpest', 'Its own season: strong and hard. It needs Fire to forge it or Water to wash it and show its shine.'),
           ('cold steel', 'Cold and quiet. Fire to warm it comes first, then Earth to keep it from sinking.')],
 'water': [('running out', 'Wood season drinks the water. It needs Metal, its source, to keep it flowing.'),
           ('evaporating', 'Summer heat dries it up. Metal and more Water keep the river alive.'),
           ('at the source', 'Metal season feeds it well. It is strong; Wood to channel it and Earth for banks help.'),
           ('at full flood', 'Its own season, and frozen. Fire to thaw it and Earth to give it banks.')],
}

DM = {
 '甲': dict(slug='yang-wood', name='Yang Wood', el='wood', img='the tall tree', py='jiǎ', pin='Jia', noun='tree',
   art='A tall pixel pine tree, 甲 Yang Wood, growing up out of the mountains',
   short='You grow straight toward the light: <strong>steady, principled and quietly ambitious</strong>, the one other people lean on. You thrive with room to grow and a clear direction, and you struggle when you have to bend or start over.',
   nature='The classics call 甲 the towering tree that "reaches to heaven" (甲木參天). It is the first of the ten stems, and like the first green of spring it pushes up and out. A tree doesn\'t run, it doesn\'t bend easily, and it gives shade to everything below it.',
   love='Loyal, protective and slow to commit, then committed for good. The classic match is <strong>Yin Earth</strong>: 甲己合, the tree rooted in fertile soil. Water Day Masters nourish you; Fire ones bring out your playful side.',
   work_zh='棟樑', work='A tree becomes a <em>pillar</em> (棟樑之材). You do best in work that grows over years and needs a backbone: <strong>teaching, medicine, law, architecture, founding and leading</strong>, environmental work. You lead from the front and prefer to be trusted, not managed.',
   y27='For the tree, the candle is the <strong>Hurting Officer</strong> (傷官): talent, a sharp voice, and an urge to break rules. The Goat is soil with a wood root inside it, so it is <strong>wealth you can hold</strong>.',
   y27b='Read it as a year to make and show things, and to ask for money for them. Keep your temper with bosses: the Hurting Officer cuts against authority.',
   y27tags=('HURTING OFFICER', 'expression · talent · rebellion', 'WEALTH + ROOT', 'money · property · stability'),
   careers='Work that grows over years: teaching, medicine, law, architecture, founding and leading organisations, environmental work and anything where people rely on your integrity.',
   need="It depends on the season you were born in and the rest of your chart. A tree born in summer usually needs Water; one born in winter needs Fire, the sun; one born in autumn faces Metal, the axe, and benefits from Water to soften it.",
   good27="2027 is 丁未. For Yang Wood the 丁 candle is the Hurting Officer (傷官), the star of expression, talent and rule-breaking, and 未 is warm earth holding a wood root. A creative, outspoken year with real money in it, if you keep your temper with bosses."),
 '乙': dict(slug='yin-wood', name='Yin Wood', el='wood', img='the climbing vine', py='yǐ', pin='Yi', noun='vine',
   art='A pixel flowering vine climbing a bamboo stake, 乙 Yin Wood, growing out of the mountains',
   short='You find a way: <strong>adaptable, graceful and resourceful</strong>, you reach your goals by weaving around obstacles instead of pushing them over. You thrive with good people and beauty around you, and you struggle when you have no one to lean on.',
   nature='The classics say 乙 Wood "is soft, yet it can cut through the goat and pierce the ox" (乙木雖柔，刲羊解牛): the vine looks gentle but gets everywhere. Flowers, grass and climbing plants all belong to 乙. It wins by bending, not breaking.',
   love='Warm, attentive and good at reading a partner. The classic match is <strong>Yang Metal</strong>: 乙庚合, the vine wound around the blade, soft and strong together. Water Day Masters nourish you; Earth ones give you somewhere to grow.',
   work_zh='花藤', work='A vine climbs best with a trellis. You shine in work built on people and taste: <strong>design, the arts, beauty and fashion, counselling, sales, networking and diplomacy</strong>. You grow fastest inside a good team or partnership.',
   y27='For the vine, the candle is the <strong>Eating God</strong> (食神): enjoyment, talent shown with ease, good food and good company. The Goat is earth holding a 乙 root, your own wood, so it is <strong>wealth with a home in it</strong>.',
   y27b='Read it as a gentle, creative year: make things, share them, enjoy them. The Goat also stores your own wood, so the year feels like home ground.',
   y27tags=('EATING GOD', 'ease · talent · enjoyment', 'WEALTH + ROOT', 'money · home · belonging'),
   careers='Work built on people and taste: design, the arts, beauty, fashion, counselling, sales, networking, diplomacy, and any job where relationships open doors.',
   need='A vine in summer needs Water; in autumn it meets Metal and needs Water and Fire to manage it; in winter it needs the sun, Fire. In spring it is strong and wants Fire to flower.',
   good27='2027 is 丁未. For Yin Wood the 丁 candle is the Eating God (食神), the star of enjoyment and easy talent, and 未 holds your own 乙 root. A warm, creative year that feels like home.'),
 '丙': dict(slug='yang-fire', name='Yang Fire', el='fire', img='the sun', py='bǐng', pin='Bing', noun='sun',
   art='A red pixel sun, 丙 Yang Fire, rising behind the mountains with long fading rays',
   short='You light up the room without trying: <strong>warm, generous and visible</strong>, you shine on everyone more or less equally. You thrive with an audience and a cause, and you struggle when you are left in the shade.',
   nature='The classics call 丙 Fire "fierce, scorning frost and snow" (丙火猛烈，欺霜侮雪). It is the sun itself: it rises every day, warms everything it touches and does not choose favourites. Nothing about 丙 is hidden.',
   love='Open-hearted and generous, sometimes too generous with your attention. The classic match is <strong>Yin Metal</strong>: 丙辛合, sunlight on a jewel, each making the other shine. Wood Day Masters feed you; Earth ones help you rest.',
   work_zh='光明', work='The sun works in public. You do best where you can be seen and lift others: <strong>teaching, performing, media, politics, leadership, sales and hospitality</strong>. You need a stage, not a back office.',
   y27='For the sun, the candle is <strong>Rob Wealth</strong> (劫財): other fires, competitors and friends who want a share. The Goat is earth, your <strong>Hurting Officer</strong> (傷官): bold expression and a voice that can upset rules.',
   y27b='Read it as a social, competitive year: team up rather than fight over the same light, and watch spending on friends. It is a strong year to speak and create, a weaker one to obey.',
   y27tags=('ROB WEALTH', 'rivals · friends · sharing', 'HURTING OFFICER', 'voice · creativity · rebellion'),
   careers='Work done in public: teaching, performing, media, politics, leadership, sales, hospitality and anything that needs warmth and visibility.',
   need='Fire born in summer is already blazing and needs Water and Earth; in autumn and winter it needs Wood to feed it. In spring it is well fed and wants Earth to give its heat a use.',
   good27='2027 is 丁未. For Yang Fire the 丁 candle is Rob Wealth (劫財), more fire competing for the same fuel, and 未 is the Hurting Officer (傷官), the star of bold expression. A loud, sociable year: partner up and mind your money.'),
 '丁': dict(slug='yin-fire', name='Yin Fire', el='fire', img='the candle flame', py='dīng', pin='Ding', noun='flame',
   art='A red pixel candle, 丁 Yin Fire, with a glowing flickering flame, rising from the mountains',
   short='You are the lamp in a dark room: <strong>perceptive, thoughtful and quietly inspiring</strong> to the few who sit close. You thrive with calm and meaningful company, and you struggle when the wind keeps changing.',
   nature='The classics say 丁 Fire is "soft and gentle, bright inside" (丁火柔中，內性昭融). It is the candle, the lamp, the star at night: small, steady, and seen most clearly when everything else is dark.',
   love='Devoted, intuitive and private. The classic match is <strong>Yang Water</strong>: 丁壬合, a lantern reflected on the river. Wood Day Masters keep you burning; Earth ones give your warmth a home.',
   work_zh='燈火', work='A lamp guides one person at a time. You do best in focused, meaningful work: <strong>research, writing, psychology, coaching, medicine, design and spiritual work</strong>. Depth suits you better than a crowd.',
   y27='2027 is your own stem: the candle is the <strong>Friend</strong> (比肩), more light like yours, confidence and allies. The Goat is earth, your <strong>Eating God</strong> (食神): talent that flows easily and a taste for good things.',
   y27b='Read it as a year that feels like yours: stronger, more sure of yourself, ready to share your work. Watch for rivals who look a lot like you.',
   y27tags=('FRIEND', 'confidence · allies · self', 'EATING GOD', 'talent · ease · enjoyment'),
   careers='Focused, meaningful work: research, writing, psychology, coaching, medicine, design, teaching small groups and spiritual or healing work.',
   need='A candle in winter needs Wood and other Fire; in summer it is strong and wants Earth and some Water; in autumn it needs Wood, its fuel. In spring it burns easily and wants Earth to use its warmth.',
   good27='2027 is 丁未, your own stem. The candle is the Friend (比肩), more strength and confidence, and 未 is the Eating God (食神), easy talent and enjoyment. A self-assured, creative year.'),
 '戊': dict(slug='yang-earth', name='Yang Earth', el='earth', img='the mountain', py='wù', pin='Wu', noun='mountain',
   art='A pixel ink mountain with a pavilion and a pine, 戊 Yang Earth, rising from the mountains below',
   short='You are the still point: <strong>reliable, solid and slow to be moved</strong>, and people feel safe in your shadow. You thrive on stable ground and chosen responsibility, and you struggle when change is forced on you.',
   nature='The classics call 戊 Earth "solid and heavy, both centred and upright" (戊土固重，既中且正). It is the mountain and the city wall: it does not move, it holds things together, and everything else is measured against it.',
   love='Loyal, steady and protective, slow to show feelings. The classic match is <strong>Yin Water</strong>: 戊癸合, mist resting on the mountain. Fire Day Masters warm you; Metal ones bring out what you are hiding.',
   work_zh='城牆', work='A mountain is a landmark people rely on. You do best where stability matters: <strong>management, property, banking, law, government, engineering and farming</strong>. You are the one who keeps the structure standing.',
   y27='For the mountain, the candle is the <strong>Direct Resource</strong> (正印): support, learning, mentors, a warm home. The Goat is earth like you, <strong>Rob Wealth</strong> (劫財): friends, partners and competitors.',
   y27b='Read it as a supported year: study, get help, look after your health. Be careful lending money or signing joint deals: Rob Wealth shares the pot.',
   y27tags=('DIRECT RESOURCE', 'support · study · protection', 'ROB WEALTH', 'partners · rivals · shared money'),
   careers='Work where stability matters: management, property, banking, law, government, engineering, construction and farming.',
   need='A mountain born in winter or spring needs Fire to warm it; in summer it is dry and needs Water; in autumn its strength drains into Metal and it needs Fire to refill it.',
   good27='2027 is 丁未. For Yang Earth the 丁 candle is the Direct Resource (正印), support and learning, and 未 is Rob Wealth (劫財), allies and rivals. A supported, sociable year; be careful with shared money.'),
 '己': dict(slug='yin-earth', name='Yin Earth', el='earth', img='the garden field', py='jǐ', pin='Ji', noun='field',
   art='A floating pixel rice terrace with green rice plants, 己 Yin Earth, above the mountains',
   short='You are fertile ground: <strong>nurturing, practical and full of potential</strong>, and things grow when you tend them. You thrive with something to cultivate, and you struggle when you carry everyone else\'s worries.',
   nature='The classics call 己 Earth "low and moist, centred and upright, able to store" (己土卑濕，中正蓄藏). It is the field and the garden bed: not grand like the mountain, but it is where the food comes from.',
   love='Caring, patient and attentive to small things. The classic match is <strong>Yang Wood</strong>: 甲己合, the tree rooted in the field. Fire Day Masters warm you; Metal ones bring your skills out.',
   work_zh='田園', work='A field turns care into harvest. You do best in patient, practical work: <strong>teaching, nursing, HR, agriculture, food, accounting, crafts and counselling</strong>. You are the one who notices what needs tending.',
   y27='For the field, the candle is the <strong>Indirect Resource</strong> (偏印): unusual learning, intuition, a mind that goes its own way. The Goat is Yin Earth like your own stem, the <strong>Friend</strong> (比肩): confidence and allies.',
   y27b='Read it as a year to study something unusual and trust your instincts. You feel stronger and more like yourself; just don\'t shut out advice.',
   y27tags=('INDIRECT RESOURCE', 'intuition · study · solitude', 'FRIEND', 'confidence · allies · self'),
   careers='Patient, practical work: teaching, nursing, HR, agriculture, food, accounting, crafts, counselling and anything where care becomes results.',
   need='A field born in winter needs Fire, the sun, before anything; in summer it is parched and needs Water; in spring it is broken by Wood and needs Fire and Earth. In autumn its strength drains into Metal.',
   good27='2027 is 丁未. For Yin Earth the 丁 candle is the Indirect Resource (偏印), intuition and unusual learning, and 未 is the Friend (比肩), strength and confidence. A self-assured, studious year.'),
 '庚': dict(slug='yang-metal', name='Yang Metal', el='metal', img='the sword', py='gēng', pin='Geng', noun='sword',
   art='A floating pixel sword with a red tassel, 庚 Yang Metal, angled above the mountains',
   short='You cut through: <strong>decisive, direct and strong-willed</strong>, at your best when life tests you. You thrive with a worthy challenge and fair rules, and you struggle when you have to soften every word.',
   nature='The classics say 庚 Metal "carries a killing edge, the strongest of all" (庚金帶煞，剛健為最). It is raw ore, the axe and the sword: hard, honest and unfinished until fire forges it.',
   love='Loyal and protective, blunt with feelings. The classic match is <strong>Yin Wood</strong>: 乙庚合, the vine wound around the blade. Earth Day Masters support you; Fire ones forge you into your best shape.',
   work_zh='刀劍', work='A blade needs a job worth cutting. You do best where decisions are hard and quick: <strong>surgery, law, the military and police, engineering, sport, finance and turnarounds</strong>. You lead in a crisis.',
   y27='For the sword, the candle is the <strong>Direct Officer</strong> (正官): fair authority, recognition, promotion and rules. The Goat is earth, your <strong>Direct Resource</strong> (正印): support and protection.',
   y27b='Read it as a year of being forged: more responsibility, more recognition, and real support behind you. Play by the rules and it can be a step up.',
   y27tags=('DIRECT OFFICER', 'status · rules · promotion', 'DIRECT RESOURCE', 'support · study · protection'),
   careers='Work that needs quick, hard decisions: surgery, law, the military and police, engineering, sport, finance and company turnarounds.',
   need='Metal born in autumn is sharp and needs Fire to forge it; in summer it is melting and needs Water and wet Earth; in winter it needs Fire for warmth; in spring Earth to support it.',
   good27='2027 is 丁未. For Yang Metal the 丁 candle is the Direct Officer (正官), recognition and responsibility, and 未 is the Direct Resource (正印), support. A year of promotion and structure.'),
 '辛': dict(slug='yin-metal', name='Yin Metal', el='metal', img='the jewel', py='xīn', pin='Xin', noun='jewel',
   art='A floating pixel ruby crystal, 辛 Yin Metal, sparkling above the mountains',
   short='You are refined: <strong>precise, elegant and sensitive to quality</strong>, you notice what others miss. You thrive with beautiful work and recognition, and you struggle under rough handling.',
   nature='The classics call 辛 Metal "soft and fine, warm and clear" (辛金軟弱，溫潤而清). It is the jewel, the needle and the fine blade: already finished, and best kept clean and shown in good light.',
   love='Romantic and selective, sensitive to how you are treated. The classic match is <strong>Yang Fire</strong>: 丙辛合, sunlight on a jewel. Earth Day Masters protect you; Water ones wash you and show your shine.',
   work_zh='珠寶', work='A jewel is valued for detail. You do best in work that rewards precision and taste: <strong>design, jewellery and fashion, finance, analysis, medicine, editing and the arts</strong>. You polish what others rush.',
   y27='For the jewel, the candle is <strong>Seven Killings</strong> (七殺): pressure, challenges, ambition and power. The Goat is earth, your <strong>Indirect Resource</strong> (偏印): intuition and unusual help.',
   y27b='Read it as a testing year: pressure that can make you sharper and more ambitious. Lean on your instincts and keep your health and boundaries in good order.',
   y27tags=('SEVEN KILLINGS', 'pressure · ambition · power', 'INDIRECT RESOURCE', 'intuition · help · study'),
   careers='Work that rewards detail and taste: design, jewellery, fashion, finance, analysis, medicine, editing, research and the arts.',
   need='A jewel likes Water to wash it and show its shine, and Earth that does not bury it. In summer it needs Water and wet Earth; in winter some Fire for warmth; in autumn Water to polish it.',
   good27='2027 is 丁未. For Yin Metal the 丁 candle is Seven Killings (七殺), pressure and ambition, and 未 is the Indirect Resource (偏印), intuition. A demanding year that can sharpen you.'),
 '壬': dict(slug='yang-water', name='Yang Water', el='water', img='the great river', py='rén', pin='Ren', noun='river',
   art='A floating pixel island with a river pouring off its edge, 壬 Yang Water, falling behind the mountains',
   short='You move and you carry: <strong>curious, resourceful and restless</strong>, with a mind that never quite stops flowing. You thrive with space to roam, and you struggle when someone tries to dam you in.',
   nature='The classics say 壬 Water "connects to the rivers and runs to the sea" (壬水通河，能洩金氣). It is the great river and the ocean: powerful, always moving, carving its way through whatever is in front of it.',
   love='Adventurous, generous and hard to pin down. The classic match is <strong>Yin Fire</strong>: 丁壬合, a lantern reflected on the river. Metal Day Masters feed you; Earth ones give you banks.',
   work_zh='江河', work='A river carries cargo and connects places. You do best in work that moves: <strong>trade, travel, logistics, media, technology, research and consulting</strong>. You need variety and a big map.',
   y27='For the river, the candle is <strong>Direct Wealth</strong> (正財): steady income, practical money and, in classical texts for men, the partner. The Goat is earth, your <strong>Direct Officer</strong> (正官): structure and recognition.',
   y27b='Read it as a year to earn steadily and accept some banks around you. Money and status both come through doing things properly.',
   y27tags=('DIRECT WEALTH', 'income · stability · partner', 'DIRECT OFFICER', 'status · rules · recognition'),
   careers='Work that moves: trade, travel, logistics, media, technology, research, consulting and anything international.',
   need='A river in winter is in full flood and needs Fire and Earth; in summer it dries up and needs Metal and Water; in spring Wood drains it and Metal refills it. In autumn it is well fed and wants Wood or Earth to direct it.',
   good27='2027 is 丁未. For Yang Water the 丁 candle is Direct Wealth (正財), steady money, and 未 is the Direct Officer (正官), status. A practical year for income and position.'),
 '癸': dict(slug='yin-water', name='Yin Water', el='water', img='the rain', py='guǐ', pin='Gui', noun='rain',
   art='A dark pixel cloud, 癸 Yin Water, with rain falling onto the mountains',
   short='You seep in: <strong>intuitive, gentle and quietly persuasive</strong>, you change things slowly from the inside. You thrive with quiet time and people who listen, and you struggle when you soak up everyone\'s moods.',
   nature='The classics call 癸 Water "the weakest, reaching the ford of heaven" (癸水至弱，達於天津). It is rain, dew and mist: small drops that still feed every field and wear away stone.',
   love='Tender, imaginative and deeply loyal. The classic match is <strong>Yang Earth</strong>: 戊癸合, mist resting on the mountain. Metal Day Masters refill you; Wood ones give your care somewhere to go.',
   work_zh='雨露', work='Rain feeds everything without fuss. You do best in quiet, insightful work: <strong>psychology, research, writing, art, healing, strategy and behind-the-scenes advising</strong>. Your influence is slow and deep.',
   y27='For the rain, the candle is <strong>Indirect Wealth</strong> (偏財): opportunities, side income and windfalls. The Goat is earth, <strong>Seven Killings</strong> (七殺): pressure, challenges and powerful people.',
   y27b='Read it as a year of chances with pressure attached: openings appear, but so do demands. Protect your energy and pick your battles.',
   y27tags=('INDIRECT WEALTH', 'opportunity · side income · luck', 'SEVEN KILLINGS', 'pressure · challenge · power'),
   careers='Quiet, insightful work: psychology, research, writing, art, healing, strategy and advising from behind the scenes.',
   need='Rain in summer evaporates and needs Metal and Water; in spring Wood drinks it and Metal refills it; in winter it freezes and needs Fire. In autumn it is well fed and wants Wood to give it purpose.',
   good27='2027 is 丁未. For Yin Water the 丁 candle is Indirect Wealth (偏財), opportunity, and 未 is Seven Killings (七殺), pressure. A year of openings and demands; guard your energy.'),
}
CONTENT = {
 '甲': (['Integrity that does not bend for convenience', 'Long-range vision and patience', 'A natural protector of people and projects'], ['Stubbornness when a softer path would work', 'Carrying more than your share', 'Finding it hard to start over once rooted'], 'Room to grow, a clear direction, and work that will still matter in ten years.'),
 '乙': (['Flexibility and social intelligence', 'A gift for networks and connection', 'Quiet persistence that outlasts force'], ['Bending so far you lose your own shape', 'Depending on the right "trellis" to feel secure', 'Worry that hides behind charm'], 'Good people around you, beauty in your space, and freedom to take the winding route.'),
 '丙': (['Optimism that lifts others', 'Openness, honesty and big-heartedness', 'Natural presence on a stage or in a team'], ['Burning out by giving all day', 'Impatience with slow or quiet people', 'Promising more than one day can hold'], 'An audience, a cause, and enough rest to rise again tomorrow.'),
 '丁': (['Insight and emotional intelligence', 'Devotion to people and ideas you love', 'The ability to guide others one by one'], ['Flickering moods when the wind changes', 'Overthinking in the small hours', 'Giving your warmth to people who do not tend it'], 'Calm surroundings, meaningful conversations, and something worth keeping alight.'),
 '戊': (['Dependability and calm under pressure', 'Loyalty and a long memory for kindness', 'The capacity to hold a group together'], ['Resisting change long after it is due', 'Keeping feelings behind a stone face', 'Inertia when you are unsure'], 'Stable ground, trusted people, and responsibilities you chose yourself.'),
 '己': (['Care and patience with people and craft', 'Practical, detail-minded intelligence', 'Adaptability that keeps the peace'], ['Absorbing everyone else’s worries', 'Overthinking small details', 'Saying yes when you need to rest'], 'Something to cultivate, appreciation for the quiet work, and a home that feels like yours.'),
 '庚': (['Courage and a sense of justice', 'Clear decisions in a crisis', 'Loyalty to people who earn it'], ['Bluntness that wounds more than you mean', 'Seeing every problem as a fight', 'Refusing help until it is too late'], 'A worthy challenge, fair rules, and people who can take honesty.'),
 '辛': (['Taste, polish and high standards', 'Sharp perception and wit', 'Resilience: gems are made under pressure'], ['Perfectionism and sensitivity to criticism', 'Needing to be seen and valued', 'Hiding hurt behind composure'], 'Beautiful work, recognition for your detail, and people who handle you with care.'),
 '壬': (['Intelligence and quick adaptability', 'A love of ideas, travel and freedom', 'The power to carry others along'], ['Restlessness that skips the deep work', 'Overwhelming people without noticing', 'Promising freedom and then needing it back'], 'Space to roam, new things to learn, and a few banks that give you shape.'),
 '癸': (['Deep intuition and imagination', 'Empathy that reads a room', 'Patience that wears away stone'], ['Absorbing other people’s moods', 'Retreating into your own inner world', 'Self-doubt dressed as modesty'], 'Quiet time, creative outlets, and people who listen as well as you do.'),
}
MATCH = {'甲': ('己', 'Yin Earth'), '乙': ('庚', 'Yang Metal'), '丙': ('辛', 'Yin Metal'), '丁': ('壬', 'Yang Water'), '戊': ('癸', 'Yin Water'),
         '己': ('甲', 'Yang Wood'), '庚': ('乙', 'Yin Wood'), '辛': ('丙', 'Yang Fire'), '壬': ('丁', 'Yin Fire'), '癸': ('戊', 'Yang Earth')}


def cjk(text):
    """Wrap runs of CJK characters for the CJK font."""
    out, run = [], ''
    for ch in text:
        if '㐀' <= ch <= '鿿':
            run += ch
        else:
            if run:
                out.append(c(run)); run = ''
            out.append(ch)
    if run:
        out.append(c(run))
    return ''.join(out)


def roles(el):
    i = GEN.index(el)
    return [('resource', GEN[(i - 1) % 5], 'RESOURCE', '印'), ('friends', el, 'FRIENDS', '比劫'), ('output', GEN[(i + 1) % 5], 'OUTPUT', '食傷'),
            ('wealth', GEN[(i + 2) % 5], 'WEALTH', '財'), ('power', GEN[(i + 3) % 5], 'POWER', '官殺')]


def page(stem):
    d, (good, watch, thrive) = DM[stem], CONTENT[stem]
    n = ORDER.index(stem) + 1
    elz, col = ELEMENT[d['el']]
    name, noun = d['name'], d['noun']
    faq = [
        [f"What does a {name} Day Master mean?", f"It means the stem of your day pillar is {stem}, {d['pin']}, {name}. BaZi reads it as {d['img']}. Every other character in your chart is read by how it helps or tests the {noun}."],
        [f"How do I know if I am a {name} Day Master?", "Your Day Master is the heavenly stem of the day you were born, so it cycles every ten days and has nothing to do with your birth year. You need your full birth date; the free reading at fourpillarsastro.com works it out in seconds."],
        [f"Which Day Master is best for {name} in love?", f"{MATCH[stem][1]} ({MATCH[stem][0]}) is the classic match: {''.join(sorted([stem, MATCH[stem][0]], key=ORDER.index))}合 is one of the five stem combinations. The rest of the chart, and your day branch, matter too."],
        [f"What element does {name} need?", d['need']],
        [f"What careers suit a {name} Day Master?", d['careers']],
        [f"Is 2027 a good year for {name}?", d['good27']],
    ]
    meta = {
        "title": f"{name} Day Master ({stem}{elz}): personality, love, career and 2027 · Four Pillars",
        "description": f"{d['pin']} {stem}, {name}, is {d['img']} of BaZi. What a {name} Day Master means: personality, strengths, the five elements around you, your season of birth, love, work, and what the 2027 Fire Goat year brings.",
        "headline": f"The {name} Day Master ({stem}{elz}): {d['img']}",
        "og_title": f"{name} Day Master {stem}{elz}: {d['img']}",
        "og_desc": d['short'].replace('<strong>', '').replace('</strong>', '').split('. ')[0] + '.',
        "crumb": f"{name} Day Master",
        "kicker": f"日主 · {stem}",
        "card_title": f"{name} Day Master {stem}: {d['img']}",
        "date": "2026-12-14",
        "about": [f"{name} Day Master", f"{d['pin']} {name.split()[1]}", "Day Master", "BaZi", "Five elements"],
        "cta_title": {'丙': 'Are you the sun?', '癸': 'Are you the rain?'}.get(stem, f"Are you a {d['img'].split(' ', 1)[1]}?"),
        "cta_text": "Your Day Master comes from the day you were born, not the year, so you can't guess it from your animal. The free reading finds it in seconds, with your element balance and all four pillars. Free, no sign-up.",
        "faq": faq,
    }
    ten = '\n'.join(
        f'<a class="is-{DM[s]["el"]}{" is-on" if s == stem else ""}" href="/blog/{DM[s]["slug"]}-day-master"{" aria-current=\"page\"" if s == stem else ""}>'
        f'<b class="cjk" lang="zh-Hant">{s}</b><span>{DM[s]["name"].upper()}</span></a>' for s in ORDER)
    els = '\n'.join(
        f'<li class="wb-pop" style="--c:{ELEMENT[e][1]}"><span class="dm-el-zh cjk" lang="zh-Hant">{ELEMENT[e][0]}</span><div><span class="wb-label">{e.upper()} · {lab} {c(zh)}</span>'
        f'<h3>{ROLES[d["el"]][r][0]}</h3><p>{ROLES[d["el"]][r][1].replace("the plant", "the " + noun) if d["el"] == "wood" else ROLES[d["el"]][r][1]}</p></div></li>'
        for r, e, lab, zh in roles(d['el']))
    seas = '\n'.join(
        f'<li class="wb-pop"><div class="dm-sea-top"><span class="cjk" lang="zh-Hant" style="color:{col}">{SEASON[i][0]}</span><i class="mo {SEASON_ICON[i]}" style="--s:2" aria-hidden="true"></i></div>'
        f'<span class="wb-label">{SEASON[i][1]}</span><h3>The {noun} {SEASONS[d["el"]][i][0]}</h3><p>{cjk(SEASONS[d["el"]][i][1])}</p></li>' for i in range(4))
    pair = ''.join(sorted([stem, MATCH[stem][0]], key=ORDER.index))
    t1, s1, t2, s2 = d['y27tags']
    body = f'''<div class="wb-wrap">
{{{{CRUMBS}}}}

<section class="wb-hero" aria-labelledby="top">
{CLOUDS}
<div class="wb-hero-text">
<p class="wb-kicker">{c(stem + elz)} DAY MASTER · {n} OF 10</p>
<h1 id="top">{name} Day Master: {d['img']}</h1>
<div class="wb-answer">
<span class="wb-label">THE SHORT ANSWER</span>
<p>If you were born on a <strong>{c(stem)} ({d['pin']}) day</strong>, your Day Master is <strong>{name}</strong>, {d['img']}. {d['short']}</p>
</div>
<nav aria-label="On this page"><ul class="wb-toc">
<li><a href="#nature">nature</a></li><li><a href="#elements">the five elements</a></li><li><a href="#seasons">your season</a></li><li><a href="#love-work">love &amp; work</a></li><li><a href="#y2027">2027</a></li><li><a href="#faq">faq</a></li>
</ul></nav>
</div>
<div class="wb-hero-art dm-art" role="img" aria-label="{d['art']}">
<div class="dm-seal" aria-hidden="true" style="background:{col}"><span class="cjk" lang="zh-Hant">{stem}</span><small>{d['py'].upper()} · {name.upper()}</small></div>
</div>
</section>
</div>

<div class="wb-wrap dm-tree-wrap" aria-hidden="true">{{{{DMART:{stem}}}}}</div>
{{{{MOUNTAINS}}}}

<section id="nature" class="wb-dark" aria-labelledby="nature-h">
<div class="wb-wrap wb-sec">
<div class="wb-head">
<h2 id="nature-h">The nature of {c(stem)} {name.split()[1]}</h2>
<p class="wb-muted">{cjk(d['nature'])}</p>
</div>
<div class="dm-traits">
<div class="dm-trait is-go wb-pop"><span class="wb-label">STRENGTHS</span><ul>{''.join(f'<li>{x}</li>' for x in good)}</ul></div>
<div class="dm-trait is-slow wb-pop"><span class="wb-label">WATCH FOR</span><ul>{''.join(f'<li>{x}</li>' for x in watch)}</ul></div>
<div class="dm-trait wb-pop"><span class="wb-label">YOU THRIVE WITH</span><p>{thrive}</p></div>
</div>
</div>
</section>

<nav class="wb-wrap dm-ten" style="margin-top: 56px" aria-label="The ten Day Masters">
{ten}
</nav>

<section id="elements" class="wb-wrap wb-sec" aria-labelledby="el-h">
<div class="wb-head">
<h2 id="el-h">The five elements around the {noun}</h2>
<p class="wb-muted">BaZi reads every other character in your chart by what it does to your Day Master. These relations are called the Ten Gods ({c('十神')}). For {d['img']}, they are easy to picture.</p>
</div>
<div class="dm-wheel">
<div class="dm-core wb-pop" style="background:{col}"><span class="cjk" lang="zh-Hant">{stem}</span><b>YOU</b></div>
<ul class="dm-els" style="list-style: none; margin: 0; padding: 0">
{els}
</ul>
</div>
</section>

<section id="seasons" style="border-top: 3px solid #22211F; border-bottom: 3px solid #22211F; background: #E6E1D8" aria-labelledby="sea-h">
<div class="wb-wrap wb-sec">
<div class="wb-head">
<h2 id="sea-h">Your season of birth</h2>
<p class="wb-muted">The same {noun} is a different {noun} in each season. Your birth month, by solar term, is the biggest clue to what your chart needs.</p>
</div>
<ul class="dm-seasons" style="list-style: none; margin: 0; padding: 0">
{seas}
</ul>
</div>
</section>

<section id="love-work" class="wb-wrap wb-sec" aria-labelledby="lw-h">
<h2 id="lw-h">{name} in love and at work</h2>
<div class="dm-lw">
<div class="dm-lw-card wb-pop"><span class="wb-label wb-red">LOVE</span><div class="dm-pair"><span class="cjk" lang="zh-Hant">{stem}</span><i>+</i><span class="cjk" lang="zh-Hant">{MATCH[stem][0]}</span></div><p>{cjk(d['love'])}</p><p class="dm-note">Read more: <a href="/blog/{DM[MATCH[stem][0]]['slug']}-day-master">the {MATCH[stem][1]} Day Master</a> · <a href="/compatibility">check your zodiac match →</a></p></div>
<div class="dm-lw-card wb-pop"><span class="wb-label wb-red">WORK</span><div class="dm-pair"><span class="cjk" lang="zh-Hant">{d['work_zh']}</span></div><p>{cjk(d['work'])}</p></div>
</div>
</section>

<section id="y2027" class="wb-dark" aria-labelledby="y27-h">
<div class="wb-wrap wb-sec">
<div class="wb-two">
<div style="display: flex; flex-direction: column; gap: 18px">
<p class="wb-label" style="color: #E07A68">THE YEAR AHEAD · {c('丁未')}</p>
<h2 id="y27-h">{name} in 2027</h2>
<p class="wb-muted">The <a href="/2027-fire-goat" style="color: #F2EEE6">Fire Goat year</a> puts a candle ({c('丁')}) above warm summer earth ({c('未')}). {cjk(d['y27'])}</p>
<p class="wb-muted">{d['y27b']} <a href="/blog/chinese-new-year-2027" style="color: #F2EEE6">Chinese New Year 2027 dates →</a></p>
</div>
<div class="dm-y27 wb-pop"><div><span class="cjk" lang="zh-Hant" style="color:#E07A68">丁</span><b>{t1}</b><small>{s1}</small></div><div><span class="cjk" lang="zh-Hant" style="color:#C9A24A">未</span><b>{t2}</b><small>{s2}</small></div></div>
</div>
</div>
</section>

<section id="faq" class="wb-wrap wb-sec" aria-labelledby="faq-h">
<h2 id="faq-h">Questions about the {name} Day Master</h2>
<div class="wb-faq">{{{{FAQ}}}}</div>
<p class="wb-muted">Your Day Master is one character of eight. Strength, season and the rest of the chart change the picture: <a href="#reading">see your own chart</a>, or read <a href="/what-is-bazi#day-master">what a Day Master is</a>.</p>
</section>
'''
    return '<!--META\n' + json.dumps(meta, ensure_ascii=False, indent=1) + '\nMETA-->\n' + body


def main():
    for s in ORDER:
        (OUT / f"{DM[s]['slug']}-day-master.html").write_text(page(s))
    print('wrote 10 Day Master articles')


if __name__ == '__main__':
    main()
