import { NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const rawQuery = searchParams.get('q') || '';
    const category = searchParams.get('cat') || 'All';

    const q = rawQuery
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s]/g, '')
      .trim();

    let sql = `
      SELECT *
      FROM books
      WHERE (
        unaccent(lower(title)) ILIKE '%' || $1 || '%'
        OR unaccent(lower(COALESCE(aliases, ''))) ILIKE '%' || $1 || '%'
        OR similarity(unaccent(lower(title)), $1) > 0.2
      )
    `;

    const params: any[] = [q];

    if (category !== 'All') {
      sql += ` AND category = $2`;
      params.push(category);
    }

    sql += ` ORDER BY created_at DESC LIMIT 30`;

    const result = await pool.query(sql, params);

    return NextResponse.json(
      result.rows.map(row => ({
        id: row.id,
        title: row.title,
        author: row.author,
        category: row.category,
        cover: row.cover,
        description: row.description,
        availableCopies: row.available_copies,
        totalCopies: row.total_copies,
      }))
    );

  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Search failed' }, { status: 500 });
  }
}
