import { generateTutorResponse } from '../engines/tutor-engine';
import { generateAstraResponse } from '../engines/astra-engine';
import { generatePartnerResponse } from '../engines/ai-partner-engine';

export type AIMode = 'tutor' | 'astra' | 'partner';

export interface AIRequest {
    mode: AIMode;
    message: string;
    history: any[];
    language?: string;
    mood?: string;
    memory?: any;
    context?: any;
    stream?: boolean;
    continue?: boolean;
    signal?: AbortSignal;
}

export async function routeAIRequest(req: AIRequest) {
    console.log(`[AI Router] Routing request for mode: ${req.mode}`);

    switch (req.mode) {
        case 'tutor':
            return await generateTutorResponse({
                message: req.message,
                language: req.language || 'English',
                history: req.history,
                mood: req.mood,
                continueRequest: req.continue,
                signal: req.signal
            });

        case 'astra':
            return await generateAstraResponse({
                message: req.message,
                history: req.history,
                memory: req.memory,
                context: req.context,
                stream: req.stream
            });

        case 'partner':
            return await generatePartnerResponse({
                message: req.message,
                history: req.history,
                memory: req.memory,
                context: req.context,
                signal: req.signal
            });

        default:
            throw new Error(`Invalid AI mode: ${req.mode}`);
    }
}
