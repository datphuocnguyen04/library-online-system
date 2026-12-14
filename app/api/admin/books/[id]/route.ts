import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifiedSessionJson, SESSION_COOKIE } from "@/lib/session";
import pool from "@/lib/db";
import { checkCover } from "@/lib/coverImage";

async function checkAdmin() {
  const cookieStore = await cookies();
  const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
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

    const coverCheck = checkCover(cover);
    if (!coverCheck.ok)
      return NextResponse.json({ error: coverCheck.error }, { status: 400 });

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
          error: `Cannot reduce the number of copies! ${currentBorrowed} copies are currently borrowed.`,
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
      coverCheck.cover,
      description,
      totalCopies,
      newAvailable,
      id,
    ]);

    return NextResponse.json({ message: "Updated successfully!" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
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
        { error: "Cannot delete! This book is currently borrowed." },
        { status: 400 }
      );

    await pool.query("DELETE FROM loans WHERE book_id=$1", [id]);
    await pool.query("DELETE FROM books WHERE id=$1", [id]);

    return NextResponse.json({ message: "Book deleted." });
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete book" }, { status: 500 });
  }
}