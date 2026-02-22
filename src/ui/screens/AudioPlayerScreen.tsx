import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../theme';
import { DatabaseService } from '../../data/DatabaseService';
import { TtsService, TtsState } from '../../tts/TtsService';

export const AudioPlayerScreen = ({ route }: any) => {
    const { documentId } = route.params;
    const [ttsState, setTtsState] = useState<TtsState | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [podcastText, setPodcastText] = useState('');

    useEffect(() => {
        generateVoice();
        return () => {
            TtsService.stopAudio();
        };
    }, []);

    const generateVoice = () => {
        try {
            const results = DatabaseService.getGenerationResultsForDocument(documentId);
            const podcast = results.find(r => r.type === 'PODCAST_SCRIPT');

            if (!podcast) {
                setTtsState({ state: 'ERROR', message: 'No podcast script found.' });
                return;
            }

            setPodcastText(podcast.content);

            TtsService.generateAudio(podcast.content, documentId, (state) => {
                setTtsState(state);
            });
        } catch (e: any) {
            setTtsState({ state: 'ERROR', message: e.message });
        }
    };

    const togglePlayback = () => {
        if (isPlaying) {
            TtsService.stopAudio();
            setIsPlaying(false);
        } else {
            setIsPlaying(true);
            TtsService.playAudio(podcastText, () => setIsPlaying(false));
        }
    };

    const renderContent = () => {
        if (!ttsState) return null;

        if (ttsState.state === 'ERROR') {
            return (
                <View style={styles.center}>
                    <Ionicons name="warning" size={48} color={Theme.colors.error} />
                    <Text style={[Theme.typography.body, { color: Theme.colors.error, marginTop: 16 }]}>
                        {ttsState.message}
                    </Text>
                </View>
            );
        }

        if (ttsState.state !== 'COMPLETE') {
            return (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={Theme.colors.secondary} />
                    <Text style={[Theme.typography.h3, { marginTop: 24 }]}>
                        {ttsState.state === 'SYNTHESIZING' ? 'Synthesizing Audio...' : 'Preparing Playback Engine...'}
                    </Text>
                    {ttsState.state === 'SYNTHESIZING' && (
                        <View style={styles.progressBar}>
                            <View style={[styles.progressFill, { width: `${ttsState.progress * 100}%` } as any]} />
                        </View>
                    )}
                </View>
            );
        }

        return (
            <View style={styles.playerContainer}>
                <View style={styles.albumArt}>
                    <Ionicons name="mic" size={80} color={Theme.colors.primaryLight} />
                </View>
                <Text style={[Theme.typography.h2, { marginTop: 32 }]}>AI Podcast</Text>
                <Text style={[Theme.typography.body, { color: Theme.colors.textSecondary, marginTop: 8 }]}>
                    100% Offline Synthesized
                </Text>

                <View style={styles.controls}>
                    <TouchableOpacity style={styles.btnSecondary}>
                        <Ionicons name="play-back" size={24} color="#FFF" />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.btnPrimary}
                        onPress={togglePlayback}
                    >
                        <Ionicons name={isPlaying ? "pause" : "play"} size={36} color="#FFF" />
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.btnSecondary}>
                        <Ionicons name="play-forward" size={24} color="#FFF" />
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            {renderContent()}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Theme.colors.background },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
    progressBar: {
        width: '100%',
        height: 8,
        backgroundColor: Theme.colors.surfaceVariant,
        borderRadius: 4,
        marginTop: 24,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: Theme.colors.secondary,
    },
    playerContainer: {
        flex: 1,
        alignItems: 'center',
        paddingTop: 64,
    },
    albumArt: {
        width: 240, height: 240,
        borderRadius: 20,
        backgroundColor: Theme.colors.surfaceVariant,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 10,
        shadowColor: '#000',
        shadowOpacity: 0.5,
        shadowOffset: { width: 0, height: 10 },
        shadowRadius: 20,
    },
    controls: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 48,
    },
    btnPrimary: {
        width: 80, height: 80,
        borderRadius: 40,
        backgroundColor: Theme.colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginHorizontal: 32,
    },
    btnSecondary: {
        width: 48, height: 48,
        borderRadius: 24,
        backgroundColor: Theme.colors.surfaceVariant,
        justifyContent: 'center',
        alignItems: 'center',
    }
});
