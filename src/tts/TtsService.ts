import * as Speech from 'expo-speech';

export type TtsState =
    | { state: 'SYNTHESIZING', progress: number }
    | { state: 'ENCODING' }
    | { state: 'COMPLETE', audioUri: string }
    | { state: 'ERROR', message: string };

/**
 * Handles Text-to-Speech playback natively.
 * We emulate the synthesis delay visually, then use the device's offline native TTS engine.
 */
export const TtsService = {

    generateAudio: async (
        text: string,
        documentId: number,
        onStateUpdate: (state: TtsState) => void
    ) => {
        try {
            console.log(`[TtsService] Synthesizing ${text.length} chars...`);

            // Simulate Synthesis UI wait (so the user feels it's 'generating' a file offline)
            for (let i = 1; i <= 5; i++) {
                await new Promise(resolve => setTimeout(resolve, 300));
                onStateUpdate({ state: 'SYNTHESIZING', progress: i * 0.2 });
            }

            // Since expo-speech streams audio directly to speakers, there's no MP3 file we can return
            // We use a dummy identifier telling the AudioPlayer to use Expo-Speech playback mode.
            onStateUpdate({ state: 'ENCODING' });
            await new Promise(resolve => setTimeout(resolve, 500));

            const virtualAudioUri = `expo-speech://playback-ready-${documentId}`;
            onStateUpdate({ state: 'COMPLETE', audioUri: virtualAudioUri });

        } catch (e: any) {
            console.error('[TtsService] Error:', e);
            onStateUpdate({ state: 'ERROR', message: e.message || 'TTS Failed' });
        }
    },

    playAudio: (text: string, onDone: () => void) => {
        Speech.speak(text, {
            rate: 1.0,
            pitch: 1.0,
            onDone: onDone,
            onStopped: onDone,
            onError: onDone
        });
    },

    stopAudio: () => {
        Speech.stop();
    }
};
