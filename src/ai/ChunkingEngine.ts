import { ChunkEntity } from '../data/DatabaseService';

/**
 * Splits extracted text into overlapping chunks.
 * Strategy: Size (512 tokens ~ 2000 chars) with 20% overlap.
 * Tries to break exactly at sentence boundaries (periods, newlines).
 */
export const ChunkingEngine = {
    CHUNK_MAX_CHARS: 2000,
    OVERLAP_CHARS: 400,

    chunk: (text: string, documentId: number): Omit<ChunkEntity, 'id'>[] => {
        console.log(`[ChunkingEngine] Chunking doc ${documentId} (${text.length} chars)`);

        if (!text || text.trim().length === 0) {
            return [];
        }

        const sentences = text
            .split(/(?<=[.?!\\n])\\s+/)
            .filter(s => s.trim().length > 0);

        const chunks: Omit<ChunkEntity, 'id'>[] = [];
        let currentChunk = '';
        let rollingWindow: string[] = [];

        for (const sentence of sentences) {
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
                // Save current chunk
                chunks.push({
                    document_id: documentId,
                    content: currentChunk.trim(),
                    chunk_index: chunks.length
                });

                // Build overlap for next chunk
                let overlapText = '';
                for (let i = rollingWindow.length - 1; i >= 0; i--) {
                    if (overlapText.length + rollingWindow[i].length > ChunkingEngine.OVERLAP_CHARS) break;
                    overlapText = rollingWindow[i] + ' ' + overlapText;
                }

                currentChunk = overlapText + sentence + ' ';
                rollingWindow = []; // reset, the current sentence will be added next
            } else {
                currentChunk += sentence + ' ';
            }
            rollingWindow.push(sentence);
        }

        // Add trailing chunk
        if (currentChunk.trim().length > 0) {
            chunks.push({
                document_id: documentId,
                content: currentChunk.trim(),
                chunk_index: chunks.length
            });
        }

        console.log(`[ChunkingEngine] Created ${chunks.length} chunks`);
        return chunks;
    }
};
