import { DatabaseService } from '../data/DatabaseService';
import { PromptBuilder, PromptType } from './PromptBuilder';
import { InferenceParams, LlamaCppEngine } from './LlamaCppEngine';

export type GenerationState =
    | { state: 'SEARCHING' }
    | { state: 'BUILDING_PROMPT' }
    | { state: 'STREAMING', token: string, accumulated: string, progress: number }
    | { state: 'COMPLETE', resultId: number }
    | { state: 'ERROR', message: string };

export const GenerateContentUseCase = {

    execute: async (
        documentId: number,
        promptType: PromptType,
        params: InferenceParams,
        onStateUpdate: (state: GenerationState) => void
    ) => {
        try {
            const startTime = Date.now();

            // 1. Vector Search
            onStateUpdate({ state: 'SEARCHING' });
            // In a real RAG we use the question, but for summaries we just pull the top chunks
            // We'll use the prompt type label as a generic semantic query
            let chunks = DatabaseService.searchChunksFts(documentId, promptType, 8);

            // Fallback: Since promptType ('FLASHCARDS', 'QUIZ', etc) is a poor contextual search query,
            // if FTS returns 0 hits, fallback to grabbing the first sequential content chunks of the document.
            if (!chunks || chunks.length === 0) {
                chunks = DatabaseService.searchChunksFts(documentId, '', 8);
            }

            if (!chunks || chunks.length === 0) {
                throw new Error('No document context found. Has it been indexed?');
            }

            // 2. Build Prompt
            onStateUpdate({ state: 'BUILDING_PROMPT' });
            const contextText = chunks.map(c => c.content).join('\\n\\n...\\n\\n');
            const finalPrompt = PromptBuilder.build(promptType, contextText);

            // 3. Inference
            if (!LlamaCppEngine.isInitialized) {
                // Mock init for Dev
                await LlamaCppEngine.init('mock-model.gguf');
            }

            let accumulatedText = '';
            const generated = await LlamaCppEngine.generateStream(finalPrompt, params, (token, progress) => {
                accumulatedText += token;
                onStateUpdate({ state: 'STREAMING', token, accumulated: accumulatedText, progress });
            });

            if (!generated || generated.trim() === '') {
                throw new Error('LLM returned an empty response.');
            }

            // 4. Persistence
            const resultId = DatabaseService.insertGenerationResult({
                document_id: documentId,
                type: promptType,
                model_version: 'llama-3.2-3b-q4_k_m',
                temperature: params.temperature || 0.7,
                content: generated,
                generation_time_ms: Date.now() - startTime,
                created_at_ms: Date.now()
                // audio_path is null initially
            });

            onStateUpdate({ state: 'COMPLETE', resultId });

        } catch (e: any) {
            console.error('[GenerateContentUseCase] Error:', e);
            onStateUpdate({ state: 'ERROR', message: e.message || 'Generation failed' });
        }
    }
};
