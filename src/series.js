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

export async function runSeries(env) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return { sent: 0 };
  let sent = 0;
  for (const step of STEPS) {
    const { results } = await env.DB.prepare(dueQuery(step)).all();
    for (const row of results) {
      // Claim the row first so an overlapping run cannot send twice; release it if sending fails.
      const claim = await env.DB.prepare(`UPDATE subscribers SET ${step.column} = datetime('now') WHERE id = ? AND ${step.column} IS NULL`).bind(row.id).run();
      if (!claim.meta.changes) continue;
      try {
        await sendSeriesEmail(env, step.kind, { email: row.email, token: row.unsubscribe_token });
        sent += 1;
      } catch (e) {
        console.error(`series ${step.kind} failed for ${row.id}`, e);
        await env.DB.prepare(`UPDATE subscribers SET ${step.column} = NULL WHERE id = ?`).bind(row.id).run();
      }
      await pause(600);
    }
  }
  return { sent };
}
