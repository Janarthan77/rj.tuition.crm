import { NextResponse } from 'next/server';
import { requirePlan } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    let decoded;
    try { 
      decoded = await requirePlan(request, ['Pro Plan', 'Enterprise Plan']); 
    } catch (e: any) { 
      if (e instanceof NextResponse) return e;
      return NextResponse.json({ error: 'Unauthorized or insufficient plan tier' }, { status: 403 }); 
    }

    const body = await request.json();
    const { question } = body;

    if (!question) {
      return NextResponse.json({ error: 'Question is required' }, { status: 400 });
    }

    // In a real application, you would connect to OpenAI API here:
    /*
    import OpenAI from 'openai';
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    
    const completion = await openai.chat.completions.create({
      messages: [
        { role: 'system', content: 'You are an AI Study Assistant for Indian tuition students. Explain concepts simply in a mix of Tamil and English.' },
        { role: 'user', content: question }
      ],
      model: 'gpt-4o-mini',
    });
    const answer = completion.choices[0].message.content;
    */

    // For MVP phase mock:
    console.log(`[AI MOCK] Received question: ${question}`);
    let answer = '';
    
    if (question.toLowerCase().includes('lcm')) {
      answer = 'Kandippa! LCM (Least Common Multiple) na rendu alladhu adhutha numbers-oda migha siriya podhu madañgu. \n\nExample:\n3 oda multiples: 3, 6, 9, 12, 15...\n4 oda multiples: 4, 8, 12, 16...\n\nIthula first rendukum podhuva varra number 12. So, LCM of 3 and 4 is 12! Purinjidha?';
    } else {
      answer = 'Super kelvi! Itha pathi naan unakku detail ah explain pandren. (This is a mock response since the OpenAI API key is not configured yet).';
    }

    return NextResponse.json({ answer });
  } catch (error) {
    console.error('Error in AI Doubt Assistant:', error);
    return NextResponse.json({ error: 'Failed to generate answer' }, { status: 500 });
  }
}
