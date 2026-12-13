// app/api/student/reports/[id]/route.ts
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import pool from '@/lib/db';
import { SESSION_COOKIE, verifySession } from '@/lib/session';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const cookieStore = await cookies();
        const user = await verifySession<{ id: string; role?: string }>(cookieStore.get(SESSION_COOKIE)?.value);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        const isAdmin = (user.role || '').trim().toLowerCase() === 'admin';

        const { id } = await params;
        // Students may only read their own reports; admins may read any.
        const res = await pool.query(`
            SELECT
                r.reason, r.status, r.admin_response,
                b.title as book_title
            FROM issue_reports r
            JOIN loans l ON r.loan_id = l.id
            JOIN books b ON l.book_id = b.id
            WHERE r.id = $1 AND ($2::boolean OR r.user_id = $3::uuid)
        `, [id, isAdmin, user.id]);

        if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
        return NextResponse.json(res.rows[0]);
    } catch (e) {
        return NextResponse.json({ error: 'Server error' }, { status: 500 });
    }
}
