// Clears a demo account's activity (see lib/demo.ts). Used by /api/auth/demo
// inside its transaction. No Next.js imports, so it can be tested on its own.

/** Anything with pg's query(text, params) -> { rows } (a pg PoolClient, for example). */
export type Queryable = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  query: (text: string, params?: unknown[]) => Promise<{ rows: any[] }>;
};

/**
 * Removes everything the demo account did, and undoes its effect on real data:
 * borrowed copies go back on the shelf, and people queued behind its
 * reservations move up (same steps as /api/cron/expire-priority).
 */
export async function resetDemoActivity(client: Queryable, userId: string) {
  // 1. Put borrowed copies back.
  await client.query(
    `UPDATE books b
     SET available_copies = b.available_copies + l.copies
     FROM (SELECT book_id, COUNT(*)::int AS copies
           FROM loans WHERE user_id = $1 AND status = 'BORROWED'
           GROUP BY book_id) l
     WHERE b.id = l.book_id`,
    [userId],
  );

  // 2. Leave each reservation queue, moving the people behind up.
  const reservations = await client.query(
    `SELECT r.book_id, r.position, b.title
     FROM reserves r JOIN books b ON b.id = r.book_id
     WHERE r.user_id = $1 AND r.status = 'RESERVED' AND r.position IS NOT NULL
     ORDER BY r.position DESC`,
    [userId],
  );
  for (const r of reservations.rows) {
    await client.query(
      `UPDATE reserves SET position = position - 1
       WHERE book_id = $1 AND status = 'RESERVED' AND position > $2 AND user_id <> $3`,
      [r.book_id, r.position, userId],
    );
    if (r.position === 1) {
      // The demo account was first in line: the next person gets the 24-hour priority.
      const next = await client.query(
        `UPDATE reserves SET priority_expires_at = NOW() + INTERVAL '24 hours'
         WHERE book_id = $1 AND status = 'RESERVED' AND position = 1 AND user_id <> $2
           AND priority_expires_at IS NULL
         RETURNING user_id`,
        [r.book_id, userId],
      );
      if (next.rows[0]) {
        await client.query(
          `INSERT INTO notifications (user_id, title, message, type, is_read)
           VALUES ($1, $2, $3, 'PRIORITY_GRANTED', false)`,
          [
            next.rows[0].user_id,
            '🎉 You Now Have Priority!',
            `Great news! You now have 24 HOURS exclusive priority to borrow "${r.title}". Visit the library now!`,
          ],
        );
      }
    }
  }

  // 3. Delete the demo account's own records (reports first: they point at loans).
  await client.query('DELETE FROM issue_reports WHERE user_id = $1', [userId]);
  await client.query('DELETE FROM notifications WHERE user_id = $1', [userId]);
  await client.query('DELETE FROM reserves WHERE user_id = $1', [userId]);
  await client.query('DELETE FROM loans WHERE user_id = $1', [userId]);
}

/** Two returned loans, so History isn't empty. Returned loans don't touch stock. */
export async function addSampleHistory(client: Queryable, userId: string) {
  await client.query(
    `INSERT INTO loans (user_id, book_id, borrow_date, start_date, due_date, return_date, status)
     SELECT $1, id,
            NOW() - (n::int * INTERVAL '20 days') - INTERVAL '14 days',
            NOW() - (n::int * INTERVAL '20 days') - INTERVAL '14 days',
            NOW() - (n::int * INTERVAL '20 days'),
            NOW() - (n::int * INTERVAL '20 days') - INTERVAL '3 days',
            'RETURNED'
     FROM (SELECT id, ROW_NUMBER() OVER () AS n FROM (SELECT id FROM books ORDER BY random() LIMIT 2) pick) picked`,
    [userId],
  );
}
