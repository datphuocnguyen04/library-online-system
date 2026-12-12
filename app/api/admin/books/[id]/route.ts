import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import pool from "@/lib/db";

async function checkAdmin() {
  const cookieStore = await cookies();
  const sessionData = cookieStore.get("session_user")?.value;
  if (!sessionData) return null;
  return JSON.parse(sessionData).role === "admin";
}

type Props = {
  params: Promise<{ id: string }>;
};

export async function PUT(request: Request, { params }: Props) {
  if (!(await checkAdmin()))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { id } = await params;
    const { title, author, category, cover, description, totalCopies } =
      await request.json();

    // Lấy thông tin hiện tại
    const oldBookRes = await pool.query(
      "SELECT total_copies, available_copies FROM books WHERE id = $1",
      [id]
    );

    if (oldBookRes.rows.length === 0)
      return NextResponse.json({ error: "Book not found" }, { status: 404 });

    const oldTotal = oldBookRes.rows[0].total_copies;
    const oldAvailable = oldBookRes.rows[0].available_copies;

    const currentBorrowed = oldTotal - oldAvailable;

    // Validate: Không cho giảm số lượng < số lượng đang mượn
    if (totalCopies < currentBorrowed) {
      return NextResponse.json(
        {
          error: "Không thể giảm số lượng! Hiện có ${currentBorrowed} cuốn đang được mượn.",
          borrowed: currentBorrowed,
        },
        { status: 400 }
      );
    }

    // Tính lại availableCopies
    const newAvailable = totalCopies - currentBorrowed;

    const sql = `
      UPDATE books
      SET title=$1, author=$2, category=$3, cover=$4, description=$5,
          total_copies=$6, available_copies=$7
      WHERE id=$8
    `;

    await pool.query(sql, [
      title,
      author,
      category,
      cover,
      description,
      totalCopies,
      newAvailable,
      id,
    ]);

    return NextResponse.json({ message: "Cập nhật thành công!" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Lỗi cập nhật" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: Props) {
  if (!(await checkAdmin()))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { id } = await params;

    const checkLoan = await pool.query(
      "SELECT * FROM loans WHERE book_id = $1 AND status = 'BORROWED'",
      [id]
    );

    if (checkLoan.rows.length)
      return NextResponse.json(
        { error: "Không thể xóa! Sách này đang được mượn." },
        { status: 400 }
      );

    await pool.query("DELETE FROM loans WHERE book_id=$1", [id]);
    await pool.query("DELETE FROM books WHERE id=$1", [id]);

    return NextResponse.json({ message: "Đã xóa sách." });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi khi xóa sách" }, { status: 500 });
  }
}