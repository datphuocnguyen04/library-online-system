import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function POST(request: Request) {
  try {
    const { imageBase64 } = await request.json();

    if (!imageBase64) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 });
    }
 
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  
    const base64Data = imageBase64.split(',')[1];
    
    const prompt = "Identify the book title from this image. Return ONLY the book title name in one line. If it's not a book, say 'Not a book'.";
    
    const imagePart = {
      inlineData: {
        data: base64Data,
        mimeType: "image/jpeg",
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