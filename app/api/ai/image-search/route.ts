import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, SESSION_COOKIE } from '@/lib/session';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// Same 2 MB limit the upload screens use, enforced here too.
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_BASE64_LENGTH = Math.ceil(MAX_IMAGE_BYTES / 3) * 4;
// Image types Gemini accepts.
const DATA_URL = /^data:(image\/(?:jpeg|png|webp|heic|heif));base64,([A-Za-z0-9+/]+={0,2})$/;

export async function POST(request: Request) {
  try {
    // Signed-in users only (students and admins both use this), so outsiders
    // can't run up the Gemini bill through this endpoint.
    const cookieStore = await cookies();
    const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
    if (!sessionData) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { imageBase64 } = await request.json();

    if (typeof imageBase64 !== 'string' || !imageBase64) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 });
    }

    const match = DATA_URL.exec(imageBase64);
    if (!match) {
      return NextResponse.json({ error: 'Please upload a JPEG, PNG, WebP or HEIC image' }, { status: 400 });
    }
    const [, mimeType, base64Data] = match;
    if (base64Data.length > MAX_BASE64_LENGTH) {
      return NextResponse.json({ error: 'Image is too large (max 2MB)' }, { status: 413 });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = "Identify the book title from this image. Return ONLY the book title name in one line. If it's not a book, say 'Not a book'.";
    
    const imagePart = {
      inlineData: {
        data: base64Data,
        mimeType,
      },
    };

    const result = await model.generateContent([prompt, imagePart]);
    const response = await result.response;
    const text = response.text().trim();

    if (text.includes('Not a book')) {
        return NextResponse.json({ error: 'Could not identify a book cover.' }, { status: 400 });
    }

    return NextResponse.json({ result: text });

  } catch (error) {
    console.error('Vision AI Error:', error);
    return NextResponse.json({ error: 'AI Error' }, { status: 500 });
  }
}