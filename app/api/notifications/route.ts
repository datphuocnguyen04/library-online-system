// /pages/api/student/notifications.ts
import { NextApiRequest, NextApiResponse } from 'next';
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const userId = req.query.userId as string;
    if (!userId) return res.status(400).json({ error: 'Missing userId' });

    if (req.method === 'GET') {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  const formatDate = (d: Date) =>
    d.getFullYear() + "-" +
    String(d.getMonth() + 1).padStart(2, "0") + "-" +
    String(d.getDate()).padStart(2, "0");

  const tomorrowStr = formatDate(tomorrow);
  
  const result = await pool.query(
    `SELECT l.id as loan_id, b.title, l.due_date
     FROM loans l
     JOIN books b ON l.book_id = b.id
     WHERE l.user_id = $1
       AND l.status = 'BORROWED'
       AND DATE(l.due_date) = $2`,
    [userId, tomorrowStr]
  );

  const notifications = result.rows.map((loan) => ({
    id: loan.loan_id,
    title: 'Book Due Tomorrow',
    message: `The book "${loan.title}" is due tomorrow.`,
    type: 'DUE_SOON',
    reference_id: loan.loan_id,
    is_read: false,
    created_at: new Date().toISOString(),
  }));

  return res.status(200).json(notifications);


    } else if (req.method === 'PUT') {
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: 'Missing id' });
      // Với tính năng nhỏ, client mark là đủ
      res.status(200).json({ success: true });
    } else {
      res.setHeader('Allow', ['GET', 'PUT']);
      res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}
