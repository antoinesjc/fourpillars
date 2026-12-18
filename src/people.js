// "My people" on the account page: charts saved for family and friends (typed in by the account
// holder), and invites that link two accounts so each sees the other's four pillars.
//
// Consent rules for invites:
//   - one email per invite, never a reminder; at most INVITES_PER_MONTH invites per account per 30 days
//   - the invitee's chart shows on the inviter's board only after they accept, and then the
//     inviter shows on theirs; linked people see pillars only, never birth date, time or place
//   - either side can remove the link at any time; invites expire after 30 days
// A board holds at most BOARD_MAX people (typed-in + linked + invites waiting).

import { computeChart, ChartInputError } from './bazi.js';
import { resolvePlace } from './places.js';
import { compareCharts } from './compat.js';
import { deepDive } from './compat-deep.js';
import { designCode } from './design/layout.js';
import { sendEmail, shell, kicker, h1, p, button, section, esc, MUTED } from './email.js';

export const BOARD_MAX = 20;
export const INVITES_PER_MONTH = 3;
const INVITE_DAYS = 30;
export const RELATIONS = ['partner', 'husband', 'wife', 'son', 'daughter', 'mother', 'father', 'sister', 'brother', 'grandparent', 'grandchild', 'friend', 'colleague', 'family', 'other'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});
const sexOf = (v) => (v === 'm' || v === 'f' ? v : null);
const relation = (r) => (RELATIONS.includes(String(r || '').toLowerCase()) ? String(r).toLowerCase() : 'friend');
const cleanName = (s) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40);
const hex = (bytes) => [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
async function sha256(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const chartFrom = (r) => (r?.birth_date ? computeChart({
  date: r.birth_date, time: r.birth_time, timeZone: r.birth_tz, longitude: r.birth_lon ?? null, trueSolarTime: Boolean(r.true_solar),
}) : null);

// What the board shows for one chart: the pillars, never the birth details.
function summary(chart) {
  if (!chart) return null;
  const pl = chart.pillars;
  return {
    pillars: { hour: pl.hour?.ganZhi || null, day: pl.day.ganZhi, month: pl.month.ganZhi, year: pl.year.ganZhi },
    dayMaster: { stem: chart.dayMaster.stem, polarity: chart.dayMaster.polarity, element: chart.dayMaster.element },
    animal: chart.animal,
    code: designCode(pl), // the design code the merch is made from (gifts)
  };
}

async function linkRows(env, accId) {
  const { results } = await env.DB.prepare(
    `SELECT l.*, a.name AS inviter_name, b.name AS invitee_name,
            b.sex AS b_sex, a.sex AS a_sex, b.birth_date AS b_date, b.birth_time AS b_time, b.birth_tz AS b_tz, b.birth_lon AS b_lon, b.true_solar AS b_solar,
            a.birth_date AS a_date, a.birth_time AS a_time, a.birth_tz AS a_tz, a.birth_lon AS a_lon, a.true_solar AS a_solar
     FROM links l JOIN accounts a ON a.id = l.inviter_id LEFT JOIN accounts b ON b.id = l.invitee_id
     WHERE (l.inviter_id = ? AND (l.status = 'accepted' OR (l.status = 'pending' AND l.expires_at > datetime('now'))))
        OR (l.invitee_id = ? AND l.status = 'accepted')
     ORDER BY l.id`,
  ).bind(accId, accId).all();
  return results;
}

/** The board: me, typed-in people, linked accounts and invites still waiting. With charts for comparing. */
export async function board(env, acc, myChart) {
  const out = [{ id: 'me', kind: 'me', name: acc.name || 'Me', relation: 'me', chart: myChart, sex: sexOf(acc.sex) }];
  const { results: people } = await env.DB.prepare('SELECT * FROM people WHERE account_id = ? ORDER BY id').bind(acc.id).all();
  for (const r of people) {
    let chart = null;
    try { chart = chartFrom(r); } catch { /* bad old data: shown without a chart */ }
    out.push({
      id: `p${r.id}`, kind: 'person', name: r.name, relation: r.relation || 'friend', chart, sex: sexOf(r.sex),
      birth: { date: r.birth_date, time: r.birth_time, place: r.birth_place, tz: r.birth_tz },
    });
  }
  for (const l of await linkRows(env, acc.id)) {
    const mine = l.inviter_id === acc.id;
    if (l.status === 'pending') {
      out.push({ id: `l${l.id}`, kind: 'pending', name: l.name || l.email.replace(/@.*/, ''), relation: l.relation || 'friend', email: l.email, chart: null });
      continue;
    }
    const other = mine
      ? { name: l.name || l.invitee_name, sex: l.b_sex, date: l.b_date, time: l.b_time, tz: l.b_tz, lon: l.b_lon, solar: l.b_solar, rel: l.relation }
      : { name: l.inviter_name, sex: l.a_sex, date: l.a_date, time: l.a_time, tz: l.a_tz, lon: l.a_lon, solar: l.a_solar, rel: l.back_relation };
    let chart = null;
    try { chart = chartFrom({ birth_date: other.date, birth_time: other.time, birth_tz: other.tz, birth_lon: other.lon, true_solar: other.solar }); } catch { /* ignore */ }
    out.push({ id: `l${l.id}`, kind: 'linked', name: other.name || 'Friend', relation: other.rel || 'friend', chart, sex: sexOf(other.sex) });
  }
  return out;
}

/** The board as sent to the page (charts reduced to pillars; birth details only for typed-in people). */
export const publicBoard = (list) => list.map(({ chart, sex, ...rest }) => ({ ...rest, ...(rest.kind === 'person' ? { sex } : {}), chart: summary(chart) }));

/** Invites waiting for this account (sent to its email), shown as accept cards on the account page. */
export async function incomingInvites(env, acc) {
  const { results } = await env.DB.prepare(
    `SELECT l.id, l.relation, a.name AS from_name FROM links l JOIN accounts a ON a.id = l.inviter_id
     WHERE l.email = ? AND l.status = 'pending' AND l.expires_at > datetime('now') AND l.inviter_id != ? ORDER BY l.id DESC LIMIT 10`,
  ).bind(acc.email, acc.id).all();
  return results.map((r) => ({ id: r.id, from: r.from_name || 'Someone', relation: r.relation }));
}

async function boardCount(env, accId) {
  const a = await env.DB.prepare('SELECT COUNT(*) AS n FROM people WHERE account_id = ?').bind(accId).first();
  const b = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM links WHERE (inviter_id = ? AND (status = 'accepted' OR (status = 'pending' AND expires_at > datetime('now'))))
       OR (invitee_id = ? AND status = 'accepted')`,
  ).bind(accId, accId).first();
  return a.n + b.n;
}

async function birthOf(env, body) {
  const date = String(body.date || '').trim();
  if (!date) throw new ChartInputError('Add their birth date.');
  let tz = body.tz ? String(body.tz) : null;
  let lon = null;
  let place = body.place ? String(body.place).slice(0, 120) : null;
  if (place) {
    const city = await resolvePlace(env, place);
    if (!city) throw new ChartInputError(`We could not find "${place.slice(0, 60)}". Try the nearest larger town.`);
    [place, tz, lon] = [city.label, city.timeZone, city.longitude];
  }
  const chart = computeChart({ date, time: body.time ? String(body.time) : null, timeZone: tz, longitude: lon });
  return { birth_date: date, birth_time: chart.input.time, birth_place: place, birth_tz: tz, birth_lon: lon };
}

export function inviteEmail({ site, from, url }) {
  const who = esc(from);
  const rows = section(`${kicker('AN INVITE')}
${h1(`${who} wants to compare charts with you.`, 32)}
${p(`${who} keeps the Four Pillars charts of the people close to them on fourpillarsastro.com, and would like to add yours. Your chart is free: your four pillars, your Day Master and your lucky elements.`)}
${p(`If you accept, ${who} sees your four pillars (never your birth date, time or place) and you see theirs. Either of you can remove it at any time.`)}
${button(url, 'SEE THE INVITE →')}
${p(`Not interested? Just ignore this email. We won't send another one, and the invite expires in ${INVITE_DAYS} days.`, `font-size:14px;color:${MUTED}`)}`);
  const footer = `You got this because ${who} typed your email address on Four Pillars. Reply if you think that's a mistake.<br><a href="${site}" style="color:${MUTED}">fourpillarsastro.com</a>`;
  const subject = `${from} invited you to compare charts`;
  return {
    subject,
    html: shell({ site, unsub: site, preheader: `Accept to see each other's four pillars. Free, and you can remove it any time.`, title: subject, rows, footer }),
    text: `${from} wants to compare Four Pillars charts with you.\n\nIf you accept, ${from} sees your four pillars (never your birth date, time or place) and you see theirs. Either of you can remove it at any time.\n\nSee the invite: ${url}\n\nNot interested? Ignore this email. We won't send another one, and the invite expires in ${INVITE_DAYS} days.`,
  };
}

/** Delete everything "My people" holds for an account (called when the account is deleted). */
export function deleteStatements(env, accId) {
  return [
    env.DB.prepare('DELETE FROM people WHERE account_id = ?').bind(accId),
    env.DB.prepare('DELETE FROM links WHERE inviter_id = ? OR invitee_id = ?').bind(accId, accId),
  ];
}

/** /api/account/people*, /compare and /invite* routes. Returns null when the path is not ours. */
export async function peopleRoutes(path, m, request, env, acc, url, ctx, chartOf, member = false) {
  const body = m === 'POST' ? await request.json().catch(() => ({})) : null;
  const site = env.SITE_URL.replace(/\/$/, '');

  if (path === '/people' && m === 'POST') {
    const name = cleanName(body.name);
    if (!name) return json({ error: 'Add their name.' }, 400);
    if (await boardCount(env, acc.id) >= BOARD_MAX) return json({ error: `You can keep up to ${BOARD_MAX} people. Remove someone to add another.` }, 400);
    let b;
    try { b = await birthOf(env, body); } catch (e) { if (e instanceof ChartInputError) return json({ error: e.message }, 400); throw e; }
    await env.DB.prepare(`INSERT INTO people (account_id, name, relation, birth_date, birth_time, birth_place, birth_tz, birth_lon, sex) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(acc.id, name, relation(body.relation), b.birth_date, b.birth_time, b.birth_place, b.birth_tz, b.birth_lon, sexOf(body.sex)).run();
    return json({ ok: true });
  }
  if (path === '/people/update' && m === 'POST') {
    const id = Number(String(body.id || '').replace(/^p/, ''));
    const row = await env.DB.prepare('SELECT id FROM people WHERE id = ? AND account_id = ?').bind(id, acc.id).first();
    if (!row) return json({ error: 'Not found.' }, 404);
    const name = cleanName(body.name);
    if (!name) return json({ error: 'Add their name.' }, 400);
    let b;
    try { b = await birthOf(env, body); } catch (e) { if (e instanceof ChartInputError) return json({ error: e.message }, 400); throw e; }
    await env.DB.prepare(`UPDATE people SET name = ?, relation = ?, birth_date = ?, birth_time = ?, birth_place = ?, birth_tz = ?, birth_lon = ?, sex = ? WHERE id = ?`)
      .bind(name, relation(body.relation), b.birth_date, b.birth_time, b.birth_place, b.birth_tz, b.birth_lon, sexOf(body.sex), id).run();
    return json({ ok: true });
  }
  if (path === '/people/remove' && m === 'POST') {
    const id = String(body.id || '');
    if (id.startsWith('p')) {
      await env.DB.prepare('DELETE FROM people WHERE id = ? AND account_id = ?').bind(Number(id.slice(1)), acc.id).run();
    } else if (id.startsWith('l')) {
      // Either side can end a link; the inviter can also cancel an invite that is still waiting.
      await env.DB.prepare(
        `UPDATE links SET status = CASE status WHEN 'pending' THEN 'cancelled' ELSE 'removed' END
         WHERE id = ? AND ((inviter_id = ? AND status IN ('pending', 'accepted')) OR (invitee_id = ? AND status = 'accepted'))`,
      ).bind(Number(id.slice(1)), acc.id, acc.id).run();
    }
    return json({ ok: true });
  }
  if (path === '/compare' && m === 'GET') {
    const list = await board(env, acc, chartOf(acc));
    const a = list.find((x) => x.id === url.searchParams.get('a'));
    const b = list.find((x) => x.id === url.searchParams.get('b'));
    if (!a || !b) return json({ error: 'Pick two people.' }, 400);
    if (a.id === b.id) return json({ error: 'Pick two different people.' }, 400);
    if (!a.chart || !b.chart) return json({ error: `${(a.chart ? b : a).name} has no chart yet.` }, 400);
    const label = (x) => (x.kind === 'me' ? (acc.name || 'You') : x.name);
    const result = compareCharts({ name: label(a), chart: a.chart }, { name: label(b), chart: b.chart });
    // Members: the deep dive. Sex at birth only sets each person's luck direction (timing section).
    if (member) {
      result.deep = deepDive({ name: label(a), chart: a.chart, sex: a.sex }, { name: label(b), chart: b.chart, sex: b.sex });
      result.deep.timingMissing = [a, b].filter((x) => !x.sex).map((x) => ({ id: x.id, name: label(x), kind: x.kind }));
    }
    return json({ result });
  }
  if (path === '/invite' && m === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email) || email.length > 254) return json({ error: 'Please enter a valid email address.' }, 400);
    if (email === acc.email.toLowerCase()) return json({ error: 'That is your own email.' }, 400);
    const from = cleanName(body.from) || acc.name;
    if (!from) return json({ error: 'Add your first name so they know who the invite is from.' }, 400);
    const sent = await env.DB.prepare("SELECT COUNT(*) AS n FROM links WHERE inviter_id = ? AND created_at > datetime('now', '-30 days')").bind(acc.id).first();
    if (sent.n >= INVITES_PER_MONTH) return json({ error: `You can send ${INVITES_PER_MONTH} invites a month. You can still add people by typing their birth details.` }, 429);
    if (await boardCount(env, acc.id) >= BOARD_MAX) return json({ error: `You can keep up to ${BOARD_MAX} people. Remove someone to invite another.` }, 400);
    const dup = await env.DB.prepare(
      `SELECT l.id FROM links l LEFT JOIN accounts b ON b.email = ?
       WHERE (l.inviter_id = ? AND l.email = ? AND (l.status = 'accepted' OR (l.status = 'pending' AND l.expires_at > datetime('now'))))
          OR (b.id IS NOT NULL AND l.status = 'accepted' AND ((l.inviter_id = ? AND l.invitee_id = b.id) OR (l.inviter_id = b.id AND l.invitee_id = ?)))`,
    ).bind(email, acc.id, email, acc.id, acc.id).first();
    if (dup) return json({ error: 'You have already invited or linked this person.' }, 400);
    if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return json({ error: 'Invites open very soon. Please try again later.' }, 503);
    if (!acc.name && from) await env.DB.prepare('UPDATE accounts SET name = ? WHERE id = ?').bind(from, acc.id).run();
    const token = hex(24);
    await env.DB.prepare(`INSERT INTO links (inviter_id, email, name, relation, token_hash, expires_at) VALUES (?, ?, ?, ?, ?, datetime('now', '+${INVITE_DAYS} days'))`)
      .bind(acc.id, email, cleanName(body.name) || null, relation(body.relation), await sha256(token)).run();
    await sendEmail(env, { to: email, ...inviteEmail({ site, from, url: `${site}/account?invite=${token}` }) });
    return json({ ok: true, left: INVITES_PER_MONTH - sent.n - 1 });
  }
  if ((path === '/invite/accept' || path === '/invite/decline') && m === 'POST') {
    const token = String(body.token || '');
    const link = /^[a-f0-9]{48}$/.test(token)
      ? await env.DB.prepare("SELECT * FROM links WHERE token_hash = ? AND status = 'pending' AND expires_at > datetime('now')").bind(await sha256(token)).first()
      : await env.DB.prepare("SELECT * FROM links WHERE id = ? AND email = ? AND status = 'pending' AND expires_at > datetime('now')").bind(Number(body.id), acc.email).first();
    if (!link) return json({ error: 'This invite has expired or was already answered.' }, 400);
    if (link.inviter_id === acc.id) return json({ error: 'This is an invite you sent.' }, 400);
    if (path === '/invite/decline') {
      await env.DB.prepare("UPDATE links SET status = 'declined' WHERE id = ?").bind(link.id).run();
      return json({ ok: true });
    }
    const already = await env.DB.prepare(
      "SELECT id FROM links WHERE status = 'accepted' AND ((inviter_id = ? AND invitee_id = ?) OR (inviter_id = ? AND invitee_id = ?))",
    ).bind(link.inviter_id, acc.id, acc.id, link.inviter_id).first();
    if (already) {
      await env.DB.prepare("UPDATE links SET status = 'cancelled' WHERE id = ?").bind(link.id).run();
      return json({ ok: true });
    }
    if (await boardCount(env, acc.id) >= BOARD_MAX) return json({ error: `Your board already has ${BOARD_MAX} people. Remove someone first.` }, 400);
    await env.DB.prepare("UPDATE links SET status = 'accepted', invitee_id = ?, back_relation = ?, accepted_at = datetime('now') WHERE id = ?")
      .bind(acc.id, relation(body.relation), link.id).run();
    return json({ ok: true });
  }
  return null;
}

/** GET /api/account/invite?token=... (no sign-in needed): who it is from, for the invite screen. */
export async function invitePreview(url, env) {
  const token = url.searchParams.get('token') || '';
  if (!/^[a-f0-9]{48}$/.test(token)) return json({ valid: false });
  const r = await env.DB.prepare(
    `SELECT l.relation, a.name FROM links l JOIN accounts a ON a.id = l.inviter_id
     WHERE l.token_hash = ? AND l.status = 'pending' AND l.expires_at > datetime('now')`,
  ).bind(await sha256(token)).first();
  return json(r ? { valid: true, from: r.name || 'Someone', relation: r.relation } : { valid: false });
}
