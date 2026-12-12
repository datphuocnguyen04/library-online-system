import { NextResponse } from 'next/server';
import pool from '@/lib/db';

/**
 * CRON API: Process Expired Priorities
 * 
 * This endpoint should be called periodically (e.g., every hour) via:
 * - Vercel Cron Jobs
 * - External cron service (e.g., cron-job.org)
 * - Or manually for testing
 * 
 * What it does:
 * 1. Find reservations where priority has expired
 * 2. Cancel those expired reservations
 * 3. Grant priority to the next person in queue
 * 4. Notify affected users
 */
export async function POST(request: Request) {
    // Optional: Add secret key validation for security
    const { searchParams } = new URL(request.url);
    const cronSecret = searchParams.get('secret');

    // You can set CRON_SECRET in your environment variables
    if (process.env.CRON_SECRET && cronSecret !== process.env.CRON_SECRET) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // 1. Find all expired priority reservations
        const expiredReservations = await client.query(`
      SELECT r.id, r.user_id, r.book_id, r.position, b.title, u.name as user_name
      FROM reserves r
      JOIN books b ON r.book_id = b.id
      JOIN users u ON r.user_id = u.id
      WHERE r.status = 'RESERVED' 
        AND r.priority_expires_at IS NOT NULL 
        AND r.priority_expires_at < NOW()
    `);

        if (expiredReservations.rows.length === 0) {
            await client.query('COMMIT');
            return NextResponse.json({
                message: 'No expired priorities found',
                processed: 0
            });
        }

        const processedBooks: string[] = [];
        const notificationValues: any[] = [];
        const notificationPlaceholders: string[] = [];
        let placeholderIndex = 1;

        for (const expired of expiredReservations.rows) {
            // 2. Mark the expired reservation as EXPIRED
            await client.query(`
        UPDATE reserves 
        SET status = 'EXPIRED', priority_expires_at = NULL
        WHERE id = $1
      `, [expired.id]);

            // 3. Notify the expired user
            notificationPlaceholders.push(`($${placeholderIndex++}, $${placeholderIndex++}, $${placeholderIndex++}, $${placeholderIndex++}, false)`);
            notificationValues.push(
                expired.user_id,
                '⏰ Priority Expired',
                `Your 24-hour priority to borrow "${expired.title}" has expired. Your reservation has been cancelled.`,
                'PRIORITY_EXPIRED'
            );

            // 4. Decrement positions for remaining reservations
            await client.query(`
        UPDATE reserves 
        SET position = position - 1 
        WHERE book_id = $1 AND status = 'RESERVED' AND position > $2
      `, [expired.book_id, expired.position]);

            // 5. Grant priority to new position 1 user (if exists)
            const newFirstInQueue = await client.query(`
        SELECT r.id, r.user_id, b.title, u.name as user_name
        FROM reserves r
        JOIN books b ON r.book_id = b.id
        JOIN users u ON r.user_id = u.id
        WHERE r.book_id = $1 AND r.status = 'RESERVED' AND r.position = 1
      `, [expired.book_id]);

            if (newFirstInQueue.rows.length > 0) {
                const newPriorityHolder = newFirstInQueue.rows[0];

                // Grant 24-hour priority
                await client.query(`
          UPDATE reserves 
          SET priority_expires_at = NOW() + INTERVAL '24 hours'
          WHERE id = $1
        `, [newPriorityHolder.id]);

                // Notify new priority holder
                notificationPlaceholders.push(`($${placeholderIndex++}, $${placeholderIndex++}, $${placeholderIndex++}, $${placeholderIndex++}, false)`);
                notificationValues.push(
                    newPriorityHolder.user_id,
                    '🎉 You Now Have Priority!',
                    `Great news! You now have 24 HOURS exclusive priority to borrow "${newPriorityHolder.title}". Visit the library now!`,
                    'PRIORITY_GRANTED'
                );
            }

            processedBooks.push(expired.title);
        }

        // 6. Batch insert all notifications
        if (notificationPlaceholders.length > 0) {
            await client.query(`
        INSERT INTO notifications (user_id, title, message, type, is_read)
        VALUES ${notificationPlaceholders.join(', ')}
      `, notificationValues);
        }

        await client.query('COMMIT');

        return NextResponse.json({
            message: 'Expired priorities processed successfully',
            processed: expiredReservations.rows.length,
            books: processedBooks
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Cron Expire Priority Error:', error);
        return NextResponse.json({ error: 'Processing failed' }, { status: 500 });
    } finally {
        client.release();
    }
}

// Also support GET for easy browser testing
export async function GET(request: Request) {
    return POST(request);
}
