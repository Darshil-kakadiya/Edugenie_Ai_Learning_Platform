import { NextRequest, NextResponse } from 'next/server';
import { generatePartnerResponse } from '@/lib/engines/ai-partner-engine';

export const runtime = 'nodejs';

/**
 * Dedicated route for the AI Partner (Companion/Friend) system.
 * This separates the supportive/emotional logic from the core Astra Mentor logic.
 */
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { message, history, memory, context } = body;

        if (!message) {
            return new NextResponse('Missing message in request body', { status: 400 });
        }

        // Call the specialized partner engine
        const result = await generatePartnerResponse({
            message,
            history: history || [],
            memory: memory || {},
            context: context || {},
            signal: req.signal
        });

        // Return the full JSON result including metadata (emotions, bond suggestions, etc.)
        return NextResponse.json(result);

    } catch (err: any) {
        if (err.name === 'AbortError' || (err.cause && err.cause.name === 'AbortError')) {
            return new Response(null, { status: 499, statusText: 'Client Closed Request' });
        }
        console.error('[AI Partner API] Error:', err);
        return new NextResponse(err.message || String(err), { status: 500 });
    }
}
