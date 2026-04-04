/**
 * Utility for interacting with local LLM instances (Ollama).
 */
export class LocalLLMService {
    private static OLLAMA_URL = 'http://localhost:11434/api/generate';

    /**
     * Checks if the local Ollama server is accessible.
     */
    static async isAvailable(): Promise<boolean> {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 2000); // 2s check
            
            const response = await fetch('http://localhost:11434/api/tags', { 
                signal: controller.signal 
            });
            clearTimeout(timeoutId);
            return response.ok;
        } catch (e) {
            return false;
        }
    }

    /**
     * Generates a response using the local model.
     */
    static async generate(prompt: string, model: string = 'tinyllama'): Promise<string> {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout for generation

            const response = await fetch(this.OLLAMA_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: controller.signal,
                body: JSON.stringify({
                    model: model,
                    prompt: prompt,
                    stream: false,
                    options: {
                        temperature: 0.7,
                        num_predict: 2048
                    }
                })
            });
            clearTimeout(timeoutId);

            if (!response.ok) {
                throw new Error(`Ollama error: ${response.statusText}`);
            }

            const data = await response.json();
            return data.response;
        } catch (error: any) {
            console.error('[LocalLLMService] Error:', error.message);
            throw error;
        }
    }

    /**
     * Helper to get available local models.
     */
    static async getModels(): Promise<string[]> {
        try {
            const response = await fetch('http://localhost:11434/api/tags');
            const data = await response.json();
            return data.models.map((m: any) => m.name);
        } catch (e) {
            return [];
        }
    }
}
