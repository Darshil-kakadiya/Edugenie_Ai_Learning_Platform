import { NextRequest, NextResponse } from 'next/server';
import { EmbeddingService } from '@/lib/embedding-service';
import { supabase } from '@/lib/supabaseClient';

export async function POST(request: NextRequest) {
  try {
    const { pdfId, text } = await request.json();

    if (!pdfId || !text) {
      return NextResponse.json({ error: 'Missing pdfId or text' }, { status: 400 });
    }

    // Check if already processed to avoid redundant work
    const { data: pdf, error: checkError } = await supabase
      .from('pdfs')
      .select('is_processed')
      .eq('id', pdfId)
      .single();

    if (pdf?.is_processed) {
      return NextResponse.json({ message: 'PDF already processed', alreadyProcessed: true });
    }

    // Process and store embeddings
    await EmbeddingService.processAndStorePDF(pdfId, text);

    return NextResponse.json({ message: 'PDF processed successfully', alreadyProcessed: false });
  } catch (error: any) {
    console.error('Error in pdf-process API:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to process PDF' },
      { status: 500 }
    );
  }
}
