import { NextResponse } from 'next/server';
import { routeAIRequest } from '@/lib/services/ai-router';

export const runtime = 'nodejs';

export async function POST(req: Request) {
    try {
        const body = await req.json();

        // Ensure mode is present
        if (!body.mode) {
            return new NextResponse('Missing mode in request body', { status: 400 });
        }

        const result = await routeAIRequest({ ...body, signal: req.signal });

        // Handle streaming response from Astra
        if (result instanceof ReadableStream) {
            return new Response(result);
        }

        // Return standard JSON for other engines
        return NextResponse.json(result);

    } catch (err: any) {
        if (err.name === 'AbortError' || (err.cause && err.cause.name === 'AbortError')) {
            console.log('[API] Chat request aborted by client');
            return new Response(null, { status: 499, statusText: 'Client Closed Request' });
        }
        console.error('API Error:', err);
        return new NextResponse(err.message || String(err), { status: 500 });
    }
}
