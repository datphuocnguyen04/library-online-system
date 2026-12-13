import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function POST(request: Request) {
  try {
    const { interests, limit = 10 } = await request.json();

    // 1. Check Authentication
    const cookieStore = await cookies();
    const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
    if (!sessionData) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const user = JSON.parse(sessionData);

    // 2. Fetch user's borrow history
    const historyRes = await pool.query(
      `SELECT b.title, b.author, b.category FROM loans l 
       JOIN books b ON l.book_id = b.id 
       WHERE l.user_id = $1 AND l.status = 'RETURNED'
       ORDER BY l.return_date DESC
       LIMIT 15`,
      [user.id]
    );
    const borrowHistory = historyRes.rows;

    // 3. Get available books (exclude already borrowed)
    const allBooksRes = await pool.query(
      `SELECT b.id, b.title, b.author, b.category, b.description, b.available_copies 
       FROM books b
       WHERE b.available_copies > 0
       AND b.id NOT IN (
         SELECT DISTINCT book_id FROM loans 
         WHERE user_id = $1 AND status = 'BORROWED'
       )
       LIMIT 30`,
      [user.id]
    );
    const availableBooks = allBooksRes.rows;

    if (availableBooks.length === 0) {
      return NextResponse.json({ 
        recommendations: [],
        message: 'No books available for recommendation at this time.' 
      });
    }

    // 4. Use Gemini to generate smart recommendations
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const recommendationPrompt = `You are an expert library recommendation engine at Troy University.

TASK: Recommend ${limit} books for the user based on their interests and reading history.

USER PROFILE:
- Name: ${user.name}
- Interests/Hobbies: ${interests || 'General reader'}

PAST READING HISTORY (Books they've enjoyed):
${borrowHistory.length > 0 
  ? borrowHistory.map((b, i) => `${i + 1}. "${b.title}" by ${b.author} (${b.category})`).join('\n')
  : 'No reading history yet'}

AVAILABLE BOOKS TO CHOOSE FROM:
${availableBooks.map((b, i) => `${i + 1}. ID: ${b.id} | "${b.title}" by ${b.author} | Category: ${b.category} | Available: ${b.available_copies} | Description: ${b.description || 'N/A'}`).join('\n')}

INSTRUCTIONS:
1. Analyze the user's interests and reading history
2. Match with the most relevant available books
3. Recommend exactly ${limit} books that best fit their profile
4. Consider both their past preferences AND new interests they mentioned

RETURN FORMAT (JSON only, no markdown):
{
  "recommendations": [
    {
      "bookId": "UUID",
      "title": "Book Title",
      "author": "Author Name",
      "category": "Category",
      "reason": "Why this book is perfect for them based on their interests and reading history",
      "availableCopies": number
    }
  ],
  "summary": "Brief 1-2 sentence explanation of the overall recommendation strategy"
}`;

    const result = await model.generateContent(recommendationPrompt);
    const responseText = result.response.text();
    const cleanedText = responseText.replace(/```json|```/g, '').trim();

    let recommendations: any = { recommendations: [], summary: '' };
    try {
      recommendations = JSON.parse(cleanedText);
    } catch (e) {
      console.error('Recommendation Parse Error:', e);
      // Fallback: return random available books
      recommendations = {
        recommendations: availableBooks.slice(0, limit).map(b => ({
          bookId: b.id,
          title: b.title,
          author: b.author,
          category: b.category,
          reason: `This book matches your interests in ${b.category}`,
          availableCopies: b.available_copies
        })),
        summary: 'Here are some popular books from our collection that might interest you.'
      };
    }

    return NextResponse.json({
      success: true,
      data: recommendations,
      userProfile: {
        name: user.name,
        interests: interests || 'General reader',
        pastBorrows: borrowHistory.length
      }
    });

  } catch (error) {
    console.error('Recommendation Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate recommendations' },
      { status: 500 }
    );
  }
}

// GET: Get personalized recommendations without custom interests
export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
    if (!sessionData) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const user = JSON.parse(sessionData);

    const { searchParams } = new URL(request.url);
    const interests = searchParams.get('interests') || '';
    const limit = parseInt(searchParams.get('limit') || '4');

    console.log('GET Recommendations - Interests:', interests, 'Limit:', limit);

    // Fetch user's borrow history
    const historyRes = await pool.query(
      `SELECT b.title, b.author, b.category FROM loans l 
       JOIN books b ON l.book_id = b.id 
       WHERE l.user_id = $1 AND l.status = 'RETURNED'
       ORDER BY l.return_date DESC
       LIMIT 15`,
      [user.id]
    );
    const borrowHistory = historyRes.rows;
    console.log('Borrow history count:', borrowHistory.length);

    // If user has history, extract categories
    let extractedInterests = interests;
    if (!extractedInterests && borrowHistory.length > 0) {
      const categories = borrowHistory.slice(0, 5).map(b => b.category);
      extractedInterests = [...new Set(categories)].join(', ');
    }

    // Get available books
    const allBooksRes = await pool.query(
      `SELECT b.id, b.title, b.author, b.category, b.description, b.available_copies 
       FROM books b
       WHERE b.available_copies > 0
       AND b.id NOT IN (
         SELECT DISTINCT book_id FROM loans 
         WHERE user_id = $1 AND status = 'BORROWED'
       )
       ORDER BY RANDOM()
       LIMIT 25`,
      [user.id]
    );
    const availableBooks = allBooksRes.rows;
    console.log('Available books count:', availableBooks.length);

    if (availableBooks.length === 0) {
      return NextResponse.json({
        recommendations: [],
        message: 'No books available for recommendation'
      });
    }

    // Generate recommendations
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `Based on these reading preferences: "${extractedInterests || 'General'}"
and past borrows: ${borrowHistory.map(b => b.category).join(', ') || 'None yet'}
    
Recommend ${limit} books from this list that would be perfect matches:
${availableBooks.map(b => `- "${b.title}" by ${b.author} (${b.category})`).join('\n')}

Return ONLY JSON (no markdown):
{ "bookIds": ["id1", "id2", ...], "reasons": ["reason1", "reason2", ...] }`;

    console.log('Sending prompt to Gemini...');
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    console.log('Gemini response:', responseText);
    const cleanedText = responseText.replace(/```json|```/g, '').trim();

    let parsedResult: { bookIds: string[]; reasons: string[] } = { bookIds: [], reasons: [] };
    try {
      parsedResult = JSON.parse(cleanedText);
    } catch (e) {
      console.error('Parse Error:', e);
      // Return random books
      const randomBooks = availableBooks.sort(() => Math.random() - 0.5).slice(0, limit);
      parsedResult.bookIds = randomBooks.map(b => b.id);
      parsedResult.reasons = randomBooks.map(b => `Recommended based on ${b.category} interest`);
    }

    // Filter and return recommended books
    const recommendations = parsedResult.bookIds
      .slice(0, limit)
      .map((id, index) => {
        const book = availableBooks.find(b => b.id === id);
        return book ? {
          bookId: book.id,
          title: book.title,
          author: book.author,
          category: book.category,
          reason: parsedResult.reasons[index] || 'Recommended for you',
          availableCopies: book.available_copies,
          description: book.description
        } : null;
      })
      .filter(Boolean);

    return NextResponse.json({
      success: true,
      recommendations,
      extractedInterests
    });

  } catch (error) {
    console.error('GET Recommendation Error:', error);
    console.error('Error Details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
    return NextResponse.json(
      { error: 'Failed to fetch recommendations', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
