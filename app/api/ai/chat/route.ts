import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db';
import { GoogleGenerativeAI } from '@google/generative-ai';

// 1. Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// Each message is sent to Gemini twice, so cap its size.
const MAX_MESSAGE_LENGTH = 1000;

export async function POST(request: Request) {
  try {
    // 2. Check Authentication: signed-in users only, so outsiders can't run
    //    up the Gemini bill through this endpoint.
    const cookieStore = await cookies();
    const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
    if (!sessionData) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const user = JSON.parse(sessionData);

    const { message } = await request.json();
    if (typeof message !== 'string' || !message.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json({ error: `Message is too long (max ${MAX_MESSAGE_LENGTH} characters)` }, { status: 400 });
    }

    // Use standard model (gemini-1.5-flash is current standard for speed)
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    
    // --- STEP 1: CLASSIFY INTENT ---
    const classificationPrompt = `
      You are an AI librarian at Troy University. Analyze the user's message and identify the intent.
      
      User message: "${message}"
      
      Intents:
      1. SEARCH_BOOKS: User looks for books, authors, genres.
      2. CHECK_LOANS: User asks about their borrowed books, due dates, or status.
      3. LIBRARY_POLICY: User asks about rules (borrow limit, pickup deadline, loan duration, renewal).
      4. GREETING: User says hello/hi.
      5. UNKNOWN: Anything else.
      
      Return ONLY a JSON object (no markdown) like:
      {
        "intent": "SEARCH_BOOKS" | "CHECK_LOANS" | "LIBRARY_POLICY" | "GREETING" | "UNKNOWN",
        "keywords": "extracted keywords (only for SEARCH_BOOKS)"
      }
    `;

    const classificationResult = await model.generateContent(classificationPrompt);
    const responseText = classificationResult.response.text();
    const cleanedText = responseText.replace(/```json|```/g, '').trim();
    
    let intentData = { intent: "UNKNOWN", keywords: "" };
    try {
      intentData = JSON.parse(cleanedText);
    } catch (e) {
      console.error("JSON Parse Error:", e);
    }

    console.log("User Intent:", intentData.intent); 

    // --- STEP 2: PREPARE DATA & INSTRUCTIONS ---
    let dbData = null;
    let systemInstruction = "";

    switch (intentData.intent) {
      case 'SEARCH_BOOKS':
        const keyword = intentData.keywords || '';
        const bookRes = await pool.query(
          `SELECT title, author, category, available_copies FROM books 
           WHERE title ILIKE $1 OR author ILIKE $1 OR category ILIKE $1 LIMIT 4`,
          [`%${keyword}%`]
        );
        dbData = bookRes.rows;
        systemInstruction = `User is searching for books related to "${keyword}". 
                             Database results: ${JSON.stringify(dbData)}. 
                             If results are found, list them with title, author, and availability.
                             If no results, apologize and suggest broader keywords.`;
        break;

      case 'CHECK_LOANS':
        if (!user) {
          return NextResponse.json({ reply: "Please log in to view your borrowed books." });
        }
        const loanRes = await pool.query(
          `SELECT b.title, l.due_date, l.status FROM loans l 
           JOIN books b ON l.book_id = b.id 
           WHERE l.user_id = $1 AND l.status = 'BORROWED'`,
          [user.id]
        );
        dbData = loanRes.rows;
        systemInstruction = `User ${user.name} wants to check active loans. 
                             Loan Data: ${JSON.stringify(dbData)}. 
                             List the book titles and their due dates nicely.`;
        break;

      case 'LIBRARY_POLICY':
        // --- INJECT YOUR POLICY RULES HERE ---
        systemInstruction = `User asks about library policies. Answer strictly based on these rules:
                             1. **Borrow Limit:** Maximum 2 books per user at a time.
                             2. **Pickup Deadline:** You must pick up the book within 1 day of online registration.
                             3. **Loan Duration:** Maximum loan period is 21 days.
                             4. **Renewal:** You can renew a book maximum 1 time per loan.
                             
                             Answer concisely in English. If the user asks something outside these rules, answer generally based on standard library practices.`;
        break;

      case 'GREETING':
        systemInstruction = `User says hello. Greet them warmly as 'Troy Library Assistant'.
                             User's name is ${user ? user.name : 'Student'}.
                             Offer help with: Finding books, Checking loans, or Library rules.`;
        break;

      default:
        systemInstruction = `User said something unclear. 
                             Politely explain you can help with: Searching catalog, Checking active loans, or Explaining library policies.`;
    }

    // --- STEP 3: GENERATE FINAL RESPONSE ---
    const finalPrompt = `
      Context: ${systemInstruction}
      
      User Message: "${message}"
      
      Generate a helpful, friendly response in English. 
      Use bullet points for lists. Do not use Markdown tables.
    `;

    const finalResult = await model.generateContent(finalPrompt);
    const reply = finalResult.response.text();

    return NextResponse.json({ reply });

  } catch (error) {
    console.error('Gemini Error:', error);
    return NextResponse.json({ reply: "System is busy. Please try again later." });
  }
}