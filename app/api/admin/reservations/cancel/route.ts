import { NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function POST(req: Request) {
  try {
    const { reservationId } = await req.json();

    if (!reservationId) return NextResponse.json({ error: 'ID required' }, { status: 400 });

    // Update status thành CANCELLED
    await pool.query(
        "UPDATE reserves SET status = 'CANCELLED' WHERE id = $1",
        [reservationId]
    );

    // (Nâng cao: Nếu muốn sau khi hủy thì tự động đẩy người xếp sau lên, bạn cần logic phức tạp hơn ở đây.
    // Tạm thời chỉ hủy là đủ).

    return NextResponse.json({ message: 'Reservation cancelled' });

  } catch (error) {
    console.error('Cancel Reservation Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}