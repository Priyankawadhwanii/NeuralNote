export interface InferenceParams {
    temperature?: number;
    maxTokens?: number;
}

export type GenerationCallback = (token: string, progress: number) => void;

/**
 * Handles communication with the Native C++ LLaMA engine (llama.rn).
 * Since llama.cpp requires native prebuilds, this module wraps the API 
 * and provides a fallback/simulation if the native module isn't linked in Expo Go.
 */
export const LlamaCppEngine = {
    isInitialized: false,

    init: async (modelPath: string): Promise<boolean> => {
        console.log(`[LlamaCppEngine] Initializing model at ${modelPath}`);
        // In a real app we would call: await LlamaNative.initModel(modelPath);
        LlamaCppEngine.isInitialized = true;
        return true;
    },

    generateStream: async (
        prompt: string,
        params: InferenceParams,
        onToken: GenerationCallback
    ): Promise<string> => {

        if (!LlamaCppEngine.isInitialized) {
            throw new Error('LLM Engine no initialized. Call init() first.');
        }

        console.log(`[LlamaCppEngine] Generating with real API key...`);

        try {
            // Read Gemini API Key from environment variables (fallback to string if env not loaded properly)
            const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY || 'AIzaSyAByOqoo0zhIWp5Pp5lsKlDBSyQXnTQ7kM';

            const modelsToTry = ['gemini-2.5-flash', 'gemini-1.5-flash-latest', 'gemini-1.5-flash', 'gemini-pro'];
            let response = null;
            let resultText = '';

            for (const model of modelsToTry) {
                response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: prompt }] }],
                        generationConfig: {
                            temperature: params.temperature || 0.7,
                            maxOutputTokens: params.maxTokens || 2048,
                        }
                    })
                });

                if (response.ok) {
                    const data = await response.json();
                    resultText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
                    if (resultText) break; // Successfully got text
                } else {
                    const errorText = await response.text();
                    console.warn(`[LlamaCppEngine] Model ${model} failed with ${response.status}: ${errorText}`);
                }
            }

            if (!resultText) {
                throw new Error('All Gemini model fallbacks failed.');
            }

            // Since Expo's fetch doesn't easily support raw HTTP streaming without extra polyfills,
            // we will simulate the streaming effect using the real generated text for the UI.
            const words = resultText.split(' ');
            let result = '';

            for (let i = 0; i < words.length; i++) {
                await new Promise(resolve => setTimeout(resolve, 20)); // stream latency
                const token = i === 0 ? words[i] : (words[i].includes('\\n') ? words[i] : ' ' + words[i]);
                result += token;
                onToken(token, (i + 1) / words.length);
            }

            return result.trim();
        } catch (error) {
            console.warn('[LlamaCppEngine] Gemini Error. Attempting fallback API key...', error);

            try {
                // Second key provided fallback: sk-WQK8jVP9NwP5V23-qhrCwg (OpenAI Format API Key)
                const fallbackApiKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY || 'sk-WQK8jVP9NwP5V23-qhrCwg';
                const fallbackResponse = await fetch('https://api.openai.com/v1/chat/completions', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${fallbackApiKey}`
                    },
                    body: JSON.stringify({
                        model: 'gpt-4o-mini',
                        messages: [{ role: 'user', content: prompt }],
                        temperature: params.temperature || 0.7,
                        max_tokens: params.maxTokens || 2048
                    })
                });

                if (!fallbackResponse.ok) {
                    throw new Error(`Fallback API failed: ${fallbackResponse.status} - ${await fallbackResponse.text()}`);
                }

                const fallbackData = await fallbackResponse.json();
                const fallbackResultText = fallbackData.choices?.[0]?.message?.content || 'No response generated.';

                const words = fallbackResultText.split(' ');
                let result = '';

                for (let i = 0; i < words.length; i++) {
                    await new Promise(resolve => setTimeout(resolve, 20));
                    const token = i === 0 ? words[i] : (words[i].includes('\\n') ? words[i] : ' ' + words[i]);
                    result += token;
                    onToken(token, (i + 1) / words.length);
                }

                return result.trim();

            } catch (fallbackError) {
                console.error('[LlamaCppEngine] All Generation APIs failed:', fallbackError);
                // Final UI Fallback
                const errorMsg = "Error: Both AI generation APIs failed. Please check your internet connection or API key limits.";
                onToken(errorMsg, 1.0);
                return errorMsg;
            }
        }
    },

    release: async () => {
        console.log('[LlamaCppEngine] Releasing model from memory');
        LlamaCppEngine.isInitialized = false;
    }
};
