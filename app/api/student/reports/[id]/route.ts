// app/api/student/reports/[id]/route.ts
import { NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const res = await pool.query(`
            SELECT 
                r.reason, r.status, r.admin_response,
                b.title as book_title
            FROM issue_reports r
            JOIN loans l ON r.loan_id = l.id
            JOIN books b ON l.book_id = b.id
            WHERE r.id = $1
        `, [id]);
        
        if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
        return NextResponse.json(res.rows[0]);
    } catch (e) {
        return NextResponse.json({ error: 'Server error' }, { status: 500 });
    }
}