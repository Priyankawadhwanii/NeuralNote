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

        console.log(`[LlamaCppEngine] Generating with temp: ${params.temperature}`);

        // Simulate streaming LLM response for development/UI testing
        let simulatedResponse = "This is a simulated AI response. In production, this text is streamed token-by-token from the JNI bound llama.cpp engine natively running the 3B quantization.";

        // Basic keyword matching since promptType isn't passed directly here without breaking API
        if (prompt.includes('flashcards') || prompt.includes('Flashcards')) {
            simulatedResponse = `[
  { "question": "What is NeuralNote?", "answer": "An offline AI learning companion." },
  { "question": "Does it need internet?", "answer": "No, it runs 100% offline using on-device models." },
  { "question": "What format is the flashcard export?", "answer": "It exports as structured JSON." }
]`;
        } else if (prompt.includes('Mermaid') || prompt.includes('flowchart')) {
            simulatedResponse = `graph TD;
    A[Import Document] --> B[Extract Text & Chunk];
    B --> C[Vector Store];
    C --> D[Semantic Search];
    D --> E[LLM Inference];
    E --> F[Generate Output];`;
        } else if (prompt.includes('hierarchy') || prompt.includes('JSON hierarchy') || prompt.includes('Mindmap')) {
            simulatedResponse = `{
  "name": "NeuralNote Architecture",
  "children": [
    { "name": "Document Parser", "children": [{ "name": "PDF" }, { "name": "DOCX" }] },
    { "name": "AI Pipeline", "children": [{ "name": "Chunking" }, { "name": "Llama 3.2 3B" }] },
    { "name": "Output Services", "children": [{ "name": "Piper TTS" }, { "name": "Export Engine" }] }
  ]
}`;
        } else if (prompt.includes('multiple-choice') || prompt.includes('Quiz')) {
            // Returning a generic quiz structure the UI might look for
            simulatedResponse = `1. What is the core feature of NeuralNote?
A) Cloud Sync
B) Social Sharing
C) 100% Offline AI Processing
D) In-app Purchases
Correct Answer: C

2. Which local LLM is targeted for inference?
A) GPT-4
B) Llama 3.2 3B Quantized
C) Claude 3
D) Gemini Nano
Correct Answer: B`;
        } else if (prompt.includes('podcast script') || prompt.includes('podcast')) {
            simulatedResponse = `Host: Welcome back to the show, everyone! Today, we're talking about a fascinating new app called NeuralNote.
Host: Imagine having a completely offline AI study companion that reads your massive PDFs and turns them into flashcards, quizzes, and even... podcasts like this one, literally on your phone!
Host: No cloud. No telemetry. Total privacy. Pretty wild stuff. Let's dive in.`;
        } else if (prompt.includes('executive summary') || prompt.includes('bullet points')) {
            simulatedResponse = `- **Complete Privacy**: 100% offline inference using Llama 3.2 on-device.
- **Multimodal Generation**: Exports JSON flashcards, mind maps, and MP3 podcast scripts.
- **Modern Architecture**: Uses Clean Architecture, MVVM, and local SQLite FTS5 for lightning fast retrieval.`;
        }

        const words = simulatedResponse.split(' ');
        let result = '';

        for (let i = 0; i < words.length; i++) {
            await new Promise(resolve => setTimeout(resolve, 50)); // simulate latency
            // Avoid adding space before newlines or brackets if it's JSON/Markdown formatting, 
            // but for simplicity in simulation, just joining back with spaces unless newline
            const token = i === 0 ? words[i] : (words[i].includes('\\n') ? words[i] : ' ' + words[i]);
            result += token;
            onToken(token, (i + 1) / words.length);
        }

        return result.trim();
    },

    release: async () => {
        console.log('[LlamaCppEngine] Releasing model from memory');
        LlamaCppEngine.isInitialized = false;
    }
};
