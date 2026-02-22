import { ChunkEntity } from '../data/DatabaseService';

/**
 * Splits extracted text into overlapping chunks.
 * Strategy: Size (512 tokens ~ 2000 chars) with 20% overlap.
 * Tries to break exactly at sentence boundaries (periods, newlines).
 */
export const ChunkingEngine = {
    CHUNK_MAX_CHARS: 2000,
    OVERLAP_CHARS: 400,

    chunkAsync: async (
        text: string,
        documentId: number,
        onProgress?: (progress: number) => void
    ): Promise<Omit<ChunkEntity, 'id'>[]> => {
        console.log(`[ChunkingEngine] Async chunking doc ${documentId} (${text.length} chars)`);

        if (!text || text.trim().length === 0) {
            return [];
        }

        const sentences = text
            .split(/(?<=[.?!\\n])\\s+/)
            .filter(s => s.trim().length > 0);

        const chunks: Omit<ChunkEntity, 'id'>[] = [];
        let currentChunk = '';
        let rollingWindow: string[] = [];

        for (let i = 0; i < sentences.length; i++) {
            const sentence = sentences[i];

            // Yield the main thread every 50 sentences to prevent UI lockup 
            // and allow Lottie/Progress animations to run smoothly
            if (i % 50 === 0) {
                await new Promise(resolve => setTimeout(resolve, 0));
                if (onProgress) onProgress(i / sentences.length);
            }

            // If a single sentence is bigger than MAX_CHARS, force split
            if (sentence.length > ChunkingEngine.CHUNK_MAX_CHARS) {
                let remaining = sentence;
                while (remaining.length > 0) {
                    const part = remaining.substring(0, ChunkingEngine.CHUNK_MAX_CHARS);
                    chunks.push({ document_id: documentId, content: part.trim(), chunk_index: chunks.length });
                    remaining = remaining.substring(ChunkingEngine.CHUNK_MAX_CHARS);
                }
                continue;
            }

            if (currentChunk.length + sentence.length > ChunkingEngine.CHUNK_MAX_CHARS) {
                chunks.push({
                    document_id: documentId,
                    content: currentChunk.trim(),
                    chunk_index: chunks.length
                });

                let overlapText = '';
                for (let j = rollingWindow.length - 1; j >= 0; j--) {
                    if (overlapText.length + rollingWindow[j].length > ChunkingEngine.OVERLAP_CHARS) break;
                    overlapText = rollingWindow[j] + ' ' + overlapText;
                }

                currentChunk = overlapText + sentence + ' ';
                rollingWindow = [];
            } else {
                currentChunk += sentence + ' ';
            }
            rollingWindow.push(sentence);
        }

        if (currentChunk.trim().length > 0) {
            chunks.push({
                document_id: documentId,
                content: currentChunk.trim(),
                chunk_index: chunks.length
            });
        }

        if (onProgress) onProgress(1.0);
        console.log(`[ChunkingEngine] Created ${chunks.length} chunks asynchronously`);
        return chunks;
    }
};
