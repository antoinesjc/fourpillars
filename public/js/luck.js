// Account page, members: "My luck pillars" (大運, the ten-year eras) and the relationship deep
// dive shown under a compare result on My people. Data from /api/account/me (d.luck) and
// /api/account/compare (result.deep). Free accounts get a short preview and the way to join.

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const EL = { wood: 'Wood', fire: 'Fire', earth: 'Earth', metal: 'Metal', water: 'Water' };
const EL_CHAR = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };
const EL_HEX = { wood: '#5E8A5C', fire: '#A33A2C', earth: '#5C3D24', metal: '#BFC2C4', water: '#3B5B7A' };
const FAMILY = { self: 'SELF', output: 'CREATIVITY', wealth: 'WEALTH', power: 'CAREER', resource: 'LEARNING' };
const TONE = ['', 'demanding', 'mixed', 'supportive', 'very supportive'];
const sq = (n, of = 4) => `<span class="lp-sq" aria-label="${n} of ${of}">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(of - n)}</span>`;
const yy = (y) => `’${String(y).slice(2)}`;

// --- luck pillars --------------------------------------------------------------------------

export function renderLuck(d, onSex) {
  const box = $('ac-luck');
  if (!box) return;
  if (!d.chart) { box.hidden = true; return; }
  const member = d.membership.member;
  const head = `<div class="ac-head"><h2>My luck pillars <span class="lp-cjk">大運</span></h2><span class="rd-small">Your life in ten-year eras${member ? '' : ' · <span class="lp-tag">MEMBERS</span>'}</span></div>`;
  const L = d.luck;
  if (!L) {
    // No sex at birth yet: one question, asked once.
    box.innerHTML = `${head}<div class="lp-ask"><p style="margin:0">One question, and your ten-year timeline appears.</p>
<p class="rd-small" style="margin:0"><b>Why we ask:</b> in BaZi, luck pillars are counted from your month pillar, forward or backward. The direction comes from two things: whether your birth year is yin or yang, and your sex at birth. It changes the order of your decades and nothing else. It is not used anywhere else, and works the same for any relationship you compare.</p>
<div class="lp-ask-row"><span class="rd-label">I WAS BORN</span><button type="button" class="ac-btn is-light" data-sex="m">MALE</button><button type="button" class="ac-btn is-light" data-sex="f">FEMALE</button></div>
<p class="rd-small" style="margin:0">Only you see it. Change it any time.</p></div>`;
    box.querySelectorAll('[data-sex]').forEach((b) => b.addEventListener('click', () => onSex?.(b.dataset.sex)));
    box.hidden = false;
    return;
  }
  const strip = L.decades.map((x) => `<div class="lp-dec${x.now ? ' is-now' : ''}${member ? '' : ' is-locked'}">
${x.now ? '<span class="lp-now">NOW</span>' : ''}
<span class="lp-age">age ${x.age}</span>
<span class="cjk">${x.stem}<br>${x.branch}</span>
<span class="lp-yrs">${x.from}–${yy(x.to)}</span>
${member ? `<span class="lp-fam">${FAMILY[x.family]}</span>${sq(x.tone)}` : ''}
</div>`).join('');
  const C = L.current;
  if (!member) {
    box.innerHTML = `${head}<div class="lp-strip">${strip}</div>
${C ? `<p style="margin:0">You are in your <b>${esc(C.pillar)}</b> decade, ${C.from} to ${C.to}: <b>${esc(C.title.toLowerCase())}</b>.</p>` : ''}
<div class="ac-locked"><p style="margin:0">Members see what each era brings: its theme, how well it suits your chart, the big moves (career, home, relationships) and the ten years inside your current decade, year by year.</p><a href="#membership" class="ac-btn is-light" style="align-self:flex-start">UNLOCK MY LUCK PILLARS</a></div>`;
    box.hidden = false;
    return;
  }
  const mv = (x) => (x.moves.length ? `<ul class="lp-moves">${x.moves.map((m) => `<li class="is-${m.kind}">${esc(m.text)}</li>`).join('')}</ul>` : '');
  const N = L.next;
  const years = L.years.map((y) => `<div class="lp-yr${y.now ? ' is-now' : ''}${y.clash ? ' is-clash' : ''}"><b>${y.year}</b><span class="cjk">${y.pillar}</span>${sq(y.tone)}<span class="lp-yt">${esc(y.theme)}</span></div>`).join('');
  box.innerHTML = `${head}
<div class="lp-strip">${strip}</div>
<div class="lp-two">
${C ? `<div class="lp-card is-now"><p class="rd-label">NOW · ${C.from}–${C.to} · AGE ${C.age}–${C.age + 9}</p>
<div class="lp-title"><span class="cjk">${C.pillar}</span><div><b>${esc(C.title)}</b><span class="rd-small">${esc(C.elements)}</span></div></div>
<p>${esc(C.text)}</p>
<p class="lp-tone">${sq(C.tone)} A ${TONE[C.tone]} decade for your chart: ${esc(EL[L.favourable.primary])} ${EL_CHAR[L.favourable.primary]} is what you need${C.tone >= 3 ? ', and this era brings it' : ', and this era brings little of it'}.</p>${mv(C)}</div>` : ''}
${N ? `<div class="lp-card"><p class="rd-label">NEXT · ${N.from}–${N.to} · AGE ${N.age}–${N.age + 9}</p>
<div class="lp-title"><span class="cjk">${N.pillar}</span><div><b>${esc(N.title)}</b><span class="rd-small">${esc(N.elements)}</span></div></div>
<p>${esc(N.text)}</p><p class="lp-tone">${sq(N.tone)} ${TONE[N.tone]}</p>${mv(N)}</div>` : ''}
</div>
${years ? `<p class="rd-label" style="margin:4px 0 0">THE TEN YEARS OF THIS DECADE</p><div class="lp-years">${years}</div>
<p class="rd-small" style="margin:0">Each year (from Chinese New Year) has its own pillar too. <span class="lp-key is-clash"></span> marks a year that clashes with your chart: a year of change.</p>` : ''}
<details class="cp-fold"><summary>Every era in detail</summary><div class="lp-all">${L.decades.map((x) => `<div class="lp-row${x.now ? ' is-now' : ''}"><span class="cjk">${x.stem}<br>${x.branch}</span><div><b>${x.from}–${x.to} · age ${x.age} · ${esc(x.title)}</b> ${sq(x.tone)}<p>${esc(x.text)}</p>${mv(x)}</div></div>`).join('')}</div></details>
<details class="cp-fold"><summary>How luck pillars work</summary><p class="rd-small">${esc(L.startNote)} Each pillar rules about ten years. Its stem sets the theme (read against your Day Master, like the Ten Gods in your chart), and its elements decide how much the era helps you: your favourable element is ${esc(EL[L.favourable.primary])}, backed by ${esc(EL[L.favourable.secondary])}. Born ${L.sex === 'f' ? 'female' : 'male'} · <button type="button" class="ac-link" data-sex="${L.sex === 'f' ? 'm' : 'f'}">change</button></p></details>`;
  box.querySelectorAll('[data-sex]').forEach((b) => b.addEventListener('click', () => onSex?.(b.dataset.sex)));
  box.hidden = false;
}

// --- relationship deep dive ------------------------------------------------------------------

const COLS = ['hour', 'day', 'month', 'year'];
const COL_X = { hour: 12.5, day: 37.5, month: 62.5, year: 87.5 };

function linkMap(r) {
  const row = (who, P, cls) => `<div class="dd-row ${cls}">${COLS.map((k) => `<div class="dd-p${k === 'day' ? ' is-day' : ''}"><span class="rd-label">${k.toUpperCase()}</span><span class="cjk">${P[k] ? `${P[k][0]}<br>${P[k][1]}` : '?<br>?'}</span></div>`).join('')}<span class="dd-who">${esc(who)}</span></div>`;
  const lines = r.links.map((l) => {
    const [x1, x2] = [COL_X[l.a], COL_X[l.b]];
    const off = l.part === 'stem' ? -1.2 : 1.2;
    return `<line x1="${x1 + off}" y1="0" x2="${x2 + off}" y2="100" class="${l.good ? 'g' : 'b'}${l.part === 'stem' ? ' s' : ''}"/>`;
  }).join('');
  return `<div class="dd-map">${row(r.a, r.pillarsA, 'is-a')}<svg class="dd-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${row(r.b, r.pillarsB, 'is-b')}</div>
<div class="dd-legend"><span><i class="g"></i>harmony (合)</span><span><i class="b"></i>clash or friction (沖 刑 害)</span><span><i class="s"></i>dashed: between stems</span></div>`;
}

function elBars(r) {
  const tot = (c) => Object.values(c).reduce((a, b) => a + b, 0);
  const [ta, tb] = [tot(r.elementsA), tot(r.elementsB)];
  return Object.keys(EL).map((e) => `<div class="dd-el"><span class="dd-elname"><i style="background:${EL_HEX[e]}"></i>${EL_CHAR[e]} ${EL[e]}</span>
<span class="dd-bar is-a"><b style="width:${(r.elementsA[e] / ta) * 100}%"></b></span><span class="dd-n">${r.elementsA[e]}</span>
<span class="dd-bar is-b"><b style="width:${(r.elementsB[e] / tb) * 100}%"></b></span><span class="dd-n">${r.elementsB[e]}</span>
<span class="dd-need">${[r.favA === e ? `${esc(r.a)} needs` : '', r.favB === e ? `${esc(r.b)} needs` : ''].filter(Boolean).join(' · ')}</span></div>`).join('');
}

function timeline(r) {
  const T = r.timing;
  if (!T) {
    const miss = (r.timingMissing || []).filter((x) => x.kind === 'me' || x.kind === 'person');
    return miss.length ? `<div class="dd-sec"><p class="rd-label">YOUR DECADES SIDE BY SIDE</p><p class="rd-small" style="margin:0">To line up your luck decades, we need to know whether ${miss.map((x) => esc(x.kind === 'me' ? 'you were' : `${x.name} was`)).join(' and ')} born male or female: it sets the direction their decades run. ${miss.some((x) => x.kind === 'me') ? 'Answer it in My luck pillars above' : ''}${miss.some((x) => x.kind === 'me') && miss.some((x) => x.kind === 'person') ? ', and ' : ''}${miss.some((x) => x.kind === 'person') ? 'add it with "edit" on their card' : ''}.</p></div>` : '';
  }
  const now = new Date().getFullYear();
  const lo = Math.min(T.a[0].from, T.b[0].from);
  const hi = lo + 60;
  const pos = (y) => ((y - lo) / (hi - lo)) * 100;
  const lane = (name, list) => `<div class="dd-lane"><span class="dd-lname">${esc(name)}</span><div class="dd-track">${list.filter((x) => x.from < hi).map((x) => `<span class="dd-seg t${x.tone}${x.now ? ' is-now' : ''}" style="left:${pos(x.from)}%;width:${pos(Math.min(x.to + 1, hi)) - pos(x.from)}%" title="${x.from}–${x.to} ${esc(x.title)}">${x.pillar}</span>`).join('')}<i class="dd-today" style="left:${pos(now)}%"></i></div></div>`;
  const ticks = Array.from({ length: 7 }, (_, i) => lo + i * 10).map((y) => `<span style="left:${pos(y)}%">${y}</span>`).join('');
  return `<div class="dd-sec"><p class="rd-label">YOUR DECADES SIDE BY SIDE</p>
<div class="dd-time">${lane(r.a, T.a)}${lane(r.b, T.b)}<div class="dd-ticks">${ticks}</div></div>
<p class="rd-small" style="margin:0">Lighter = a more supportive decade for that person. The line is today. ${esc(T.text)}</p></div>`;
}

export function deepDiveMarkup(r, member) {
  if (!member) {
    return `<div class="dd-locked"><p class="rd-label">RELATIONSHIP DEEP DIVE · MEMBERS</p>
<p style="margin:0">The whole of both charts, not just the animals: every link between your eight characters, what you are for each other, five scores (attraction, understanding, daily life, balance, timing) and your luck decades side by side.</p>
<a href="#membership" class="ac-btn">UNLOCK THE DEEP DIVE</a></div>`;
  }
  const areas = r.areas.map((x) => `<div class="dd-area"><span class="rd-label">${x.label}</span>${sq(x.score, 5)}<p>${esc(x.text)}</p></div>`).join('');
  const role = (who, x) => `<div class="dd-role"><p class="rd-label">${esc(who)}</p><div class="lp-title"><span class="cjk">${x.tenGod}</span><b>${esc(x.title)}</b></div><p>${esc(x.text)}</p></div>`;
  const links = r.links.map((l) => `<li class="${l.good ? 'g' : 'b'}"><span class="cjk-inline">${esc(l.chars)}</span> <b>${l.cjk} ${esc(l.label)}</b> · ${esc(l.who)}. ${esc(l.text)}</li>`).join('');
  return `<div class="dd">
<div class="dd-bar-head"><span class="rd-label">RELATIONSHIP DEEP DIVE</span><span class="rd-small">Both charts, all eight characters</span></div>
<div class="dd-areas">${areas}</div>
<div class="dd-sec"><p class="rd-label">WHAT YOU ARE FOR EACH OTHER</p><div class="dd-roles">${role(`${r.b} for ${r.a}`, r.roles.ab)}${role(`${r.a} for ${r.b}`, r.roles.ba)}</div></div>
<div class="dd-sec"><p class="rd-label">CHART TO CHART · ${r.links.length} LINKS</p>${linkMap(r)}<details class="cp-fold"><summary>Every link explained</summary><ul class="dd-links">${links}</ul></details></div>
<div class="dd-sec"><p class="rd-label">THE PARTNER PALACE 夫妻宮</p><p style="margin:0">${esc(r.palace)}</p></div>
<div class="dd-sec"><p class="rd-label">ELEMENTS · <span class="dd-k is-a"></span>${esc(r.a)} <span class="dd-k is-b"></span>${esc(r.b)}</p><div class="dd-els">${elBars(r)}</div></div>
${timeline(r)}
</div>`;
}
