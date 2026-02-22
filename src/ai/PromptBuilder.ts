export type PromptType =
    | 'ELI5_SUMMARY'
    | 'BULLET_SUMMARY'
    | 'EXECUTIVE_SUMMARY'
    | 'QUIZ'
    | 'FLASHCARDS'
    | 'MINDMAP'
    | 'FLOWCHART'
    | 'PODCAST_SCRIPT';

export const PromptTemplates: Record<PromptType, { label: string, system: string, userTemplate: string }> = {
    ELI5_SUMMARY: {
        label: "ELI5 Summary",
        system: "You are a teacher explaining things to a 5-year-old child. Use very simple language and fun analogies.",
        userTemplate: "Explain this text so a 5-year-old would understand it:\n\n{CONTEXT}"
    },
    BULLET_SUMMARY: {
        label: "Bullet Points",
        system: "You are a concise assistant. Extract the most important points into an unordered list.",
        userTemplate: "Summarize the key takeaways from this text as bullet points:\n\n{CONTEXT}"
    },
    EXECUTIVE_SUMMARY: {
        label: "Executive Brief",
        system: "You are a professional assistant writing for a busy executive.",
        userTemplate: "Write a professional executive summary of the following text in under 300 words:\n\n{CONTEXT}"
    },
    QUIZ: {
        label: "Quiz (5 MCQs)",
        system: "You are an educator. Generate multiple-choice questions to test comprehension.",
        userTemplate: "Generate exactly 5 multiple-choice questions based on this text. Format as Question, A/B/C/D options, and Correct Answer.\n\n{CONTEXT}"
    },
    FLASHCARDS: {
        label: "Flashcards",
        system: "You are a study buddy creating spaced-repetition flashcards.",
        userTemplate: "Create 10 flashcards (Q&A format) from the most important definitions and concepts in this text:\n\n{CONTEXT}"
    },
    MINDMAP: {
        label: "Mindmap (JSON)",
        system: "You are an analytical assistant organizing data hierarchically.",
        userTemplate: "Extract the core concepts from this text into a JSON hierarchy (root -> children -> children). Print only the JSON.\n\n{CONTEXT}"
    },
    FLOWCHART: {
        label: "Flowchart (Mermaid)",
        system: "You analyze processes and output raw Mermaid.js graph TD code.",
        userTemplate: "Convert the workflow or chronological events in this text into a Mermaid graph TD. Print only the Mermaid code.\n\n{CONTEXT}"
    },
    PODCAST_SCRIPT: {
        label: "Podcast Script",
        system: "You are writing an engaging single-host podcast script. Write conversationally, use filler words naturally.",
        userTemplate: "Turn this text into a short, engaging 2-minute podcast script read by a single host. Do not include sound effect stage directions.\n\n{CONTEXT}"
    }
};

export const PromptBuilder = {
    build: (type: PromptType, context: string): string => {
        const template = PromptTemplates[type];
        const userPrompt = template.userTemplate.replace('{CONTEXT}', context);

        // Llama-3 instruction format wrapper
        return `<|begin_of_text|><|start_header_id|>system<|end_header_id|>\n\n${template.system}<|eot_id|><|start_header_id|>user<|end_header_id|>\n\n${userPrompt}<|eot_id|><|start_header_id|>assistant<|end_header_id|>\n\n`;
    }
};
