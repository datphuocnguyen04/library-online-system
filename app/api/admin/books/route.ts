import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db';
import { checkCover } from '@/lib/coverImage';

async function checkAdmin() {
  const cookieStore = await cookies();
  const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
  if (!sessionData) return null;
  const user = JSON.parse(sessionData);
  return user.role === 'admin';
}

export async function GET(request: Request) {
  if (!await checkAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';
    const sql = `
      SELECT * FROM books 
      WHERE title ILIKE $1 OR author ILIKE $1 
      ORDER BY created_at DESC
    `;
    const result = await pool.query(sql, [`%${query}%`]);

    const books = result.rows.map(row => ({
      id: row.id,
      title: row.title,
      author: row.author,
      category: row.category,
      cover: row.cover,
      description: row.description, 
      totalCopies: row.total_copies,
      availableCopies: row.available_copies
    }));

    return NextResponse.json(books);
  } catch (error) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!await checkAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const { title, author, category, cover, description, totalCopies } = body; // <--- Nhận description

    if (!title || !author || !totalCopies) {
      return NextResponse.json({ error: 'Missing required information' }, { status: 400 });
    }

    const coverCheck = checkCover(cover);
    if (!coverCheck.ok) return NextResponse.json({ error: coverCheck.error }, { status: 400 });

    const sql = `
      INSERT INTO books (title, author, category, cover, description, total_copies, available_copies)
      VALUES ($1, $2, $3, $4, $5, $6, $6) -- $5 là description, $6 là totalCopies
      RETURNING *
    `;
    
    await pool.query(sql, [title, author, category, coverCheck.cover, description || '', totalCopies]);

    return NextResponse.json({ message: 'Book added successfully!' });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to add book' }, { status: 500 });
  }
}