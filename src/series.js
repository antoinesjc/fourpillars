// Sends the follow-ups of the welcome series from the hourly cron (see email.js):
// the Fire Goat guide 7 days after the welcome email, the Zodiac Collection after 14.
// Only people who received the welcome email are eligible, so imported waitlist rows
// (welcome_sent_at NULL) are never mailed from here.
import { sendSeriesEmail } from './email.js';

export const STEPS = [
  { kind: 'fireGoat', column: 'fire_goat_sent_at', after: '-7 days', prev: 'welcome_sent_at' },
  { kind: 'collection', column: 'collection_sent_at', after: '-14 days', prev: 'fire_goat_sent_at' },
];
const PER_RUN = 40; // per step; well under Resend's limits with the pause below
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

export function dueQuery(step) {
  return `SELECT id, email, unsubscribe_token FROM subscribers
    WHERE ${step.column} IS NULL AND ${step.prev} IS NOT NULL
      AND welcome_sent_at <= datetime('now', '${step.after}')
      AND unsubscribed_at IS NULL
      AND email NOT LIKE '%@resend.dev'
    ORDER BY id LIMIT ${PER_RUN}`;
}

// One-off launch email to the imported waitlist (sources 'import' and 'import-nosub').
// It uses its own column and never sets welcome_sent_at, so these people never enter the series.
// Capped per rolling 24 hours because the Resend free plan allows 100 emails a day,
// shared with the welcome series and other projects on the same account.
export const LAUNCH = { daily: 75, perRun: 20 };
export const LAUNCH_SENT_TODAY = `SELECT COUNT(*) AS n FROM subscribers WHERE launch_sent_at >= datetime('now', '-1 day')`;
export function launchQuery(limit) {
  return `SELECT id, email, unsubscribe_token FROM subscribers
    WHERE source IN ('import', 'import-nosub')
      AND launch_sent_at IS NULL AND welcome_sent_at IS NULL
      AND unsubscribed_at IS NULL
      AND email NOT LIKE '%@resend.dev'
    ORDER BY id LIMIT ${limit}`;
}

async function sendStep(env, kind, column, rows) {
  let sent = 0;
  for (const row of rows) {
    // Claim the row first so an overlapping run cannot send twice; release it if sending fails.
    const claim = await env.DB.prepare(`UPDATE subscribers SET ${column} = datetime('now') WHERE id = ? AND ${column} IS NULL`).bind(row.id).run();
    if (!claim.meta.changes) continue;
    try {
      await sendSeriesEmail(env, kind, { email: row.email, token: row.unsubscribe_token });
      sent += 1;
    } catch (e) {
      console.error(`${kind} failed for ${row.id}`, e);
      await env.DB.prepare(`UPDATE subscribers SET ${column} = NULL WHERE id = ?`).bind(row.id).run();
    }
    await pause(600);
  }
  return sent;
}

export async function runLaunch(env) {
  const today = await env.DB.prepare(LAUNCH_SENT_TODAY).first();
  const room = Math.min(LAUNCH.perRun, LAUNCH.daily - (today?.n || 0));
  if (room <= 0) return 0;
  const { results } = await env.DB.prepare(launchQuery(room)).all();
  return sendStep(env, 'launch', 'launch_sent_at', results);
}

export async function runSeries(env) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return { sent: 0 };
  let sent = 0;
  for (const step of STEPS) {
    const { results } = await env.DB.prepare(dueQuery(step)).all();
    sent += await sendStep(env, step.kind, step.column, results);
  }
  // The series goes first so day-7/day-14 emails always get their share of the daily quota.
  sent += await runLaunch(env);
  return { sent };
}
