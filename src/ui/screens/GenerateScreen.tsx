import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../theme';
import { PromptTemplates, PromptType } from '../../ai/PromptBuilder';
import { GenerateContentUseCase, GenerationState } from '../../ai/GenerateContentUseCase';

const TEMPLATES: { type: PromptType; icon: keyof typeof Ionicons.glyphMap; desc: string }[] = [
    { type: 'ELI5_SUMMARY', icon: 'body-outline', desc: 'Simple & fun' },
    { type: 'BULLET_SUMMARY', icon: 'list-outline', desc: 'Key points' },
    { type: 'EXECUTIVE_SUMMARY', icon: 'briefcase-outline', desc: '300-word brief' },
    { type: 'QUIZ', icon: 'help-circle-outline', desc: '5 MCQs' },
    { type: 'FLASHCARDS', icon: 'card-outline', desc: '10 Q&A cards' },
    { type: 'MINDMAP', icon: 'git-network-outline', desc: 'Hierarchical JSON' },
    { type: 'FLOWCHART', icon: 'git-commit-outline', desc: 'Mermaid layout' },
    { type: 'PODCAST_SCRIPT', icon: 'mic-outline', desc: 'Read out loud' },
];

export const GenerateScreen = ({ route, navigation }: any) => {
    const { documentId } = route.params;
    const [selectedType, setSelectedType] = useState<PromptType>('ELI5_SUMMARY');
    const [temperature, setTemperature] = useState<number>(0.7);

    // Generation State
    const [genState, setGenState] = useState<GenerationState | null>(null);

    const handleGenerate = () => {
        GenerateContentUseCase.execute(
            documentId,
            selectedType,
            { temperature },
            (state) => {
                setGenState(state);
                if (state.state === 'COMPLETE') {
                    navigation.replace('OutputTabs', {
                        documentId,
                        resultType: selectedType
                    });
                }
            }
        );
    };

    const renderStatus = () => {
        if (!genState || genState.state === 'COMPLETE') return null;

        if (genState.state === 'ERROR') {
            return (
                <View style={styles.errorBanner}>
                    <Ionicons name="warning" size={20} color={Theme.colors.error} />
                    <Text style={styles.errorText}>{genState.message}</Text>
                </View>
            );
        }

        return (
            <View style={styles.statusBox}>
                <ActivityIndicator size="small" color={Theme.colors.primary} />
                <Text style={[Theme.typography.body, { marginLeft: 12 }]}>
                    {genState.state === 'SEARCHING' && 'Retrieving knowledge base chunks...'}
                    {genState.state === 'BUILDING_PROMPT' && 'Constructing AI prompt...'}
                    {genState.state === 'STREAMING' && 'Generating...'}
                </Text>
            </View>
        );
    };

    const isGenerating = genState && ['SEARCHING', 'BUILDING_PROMPT', 'STREAMING'].includes(genState.state);

    return (
        <View style={styles.container}>
            <ScrollView contentContainerStyle={styles.scroll}>
                <Text style={[Theme.typography.h3, { marginBottom: 16 }]}>Output Layout</Text>

                <View style={styles.grid}>
                    {TEMPLATES.map((item) => {
                        const isSelected = selectedType === item.type;
                        const label = PromptTemplates[item.type].label;

                        return (
                            <TouchableOpacity
                                key={item.type}
                                style={[styles.card, isSelected && styles.cardSelected]}
                                onPress={() => setSelectedType(item.type)}
                                disabled={isGenerating as boolean}
                            >
                                <Ionicons
                                    name={item.icon}
                                    size={28}
                                    color={isSelected ? '#FFF' : Theme.colors.primary}
                                />
                                <Text style={[styles.cardTitle, isSelected && { color: '#FFF' }]}>{label}</Text>
                                <Text style={[styles.cardDesc, isSelected && { color: 'rgba(255,255,255,0.7)' }]}>
                                    {item.desc}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* Temperature selection - simplified for EXPO UI */}
                <View style={styles.tempBox}>
                    <Text style={[Theme.typography.body, { fontWeight: 'bold' }]}>Creativity (Temperature: {temperature})</Text>
                    <View style={styles.tempRow}>
                        {[0.2, 0.5, 0.7, 1.0].map(val => (
                            <TouchableOpacity
                                key={val}
                                style={[styles.tempPill, temperature === val && styles.tempPillSelected]}
                                onPress={() => setTemperature(val)}
                                disabled={isGenerating as boolean}
                            >
                                <Text style={{ color: temperature === val ? '#FFF' : Theme.colors.textSecondary }}>{val}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* Preview streaming area */}
                {genState?.state === 'STREAMING' && (
                    <View style={styles.previewBox}>
                        <Text style={[Theme.typography.caption, { color: Theme.colors.primary, marginBottom: 8 }]}>
                            Livestream Preview...
                        </Text>
                        <Text style={{ color: '#D0D0E0', fontFamily: 'monospace' }}>
                            {(genState as any).accumulated.slice(-200)}
                        </Text>
                    </View>
                )}

            </ScrollView>

            {renderStatus()}

            <View style={styles.footer}>
                <TouchableOpacity
                    style={[styles.generateBtn, isGenerating && { opacity: 0.7 }]}
                    onPress={handleGenerate}
                    disabled={isGenerating as boolean}
                >
                    <Ionicons name="flash" size={20} color="#FFF" style={{ marginRight: 8 }} />
                    <Text style={[Theme.typography.h3, { color: '#FFF' }]}>
                        {isGenerating ? 'Processing...' : 'Generate Now'}
                    </Text>
                </TouchableOpacity>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Theme.colors.background,
    },
    scroll: {
        padding: Theme.spacing.md,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    card: {
        width: '48%',
        backgroundColor: Theme.colors.surface,
        borderRadius: Theme.radius.lg,
        padding: Theme.spacing.md,
        marginBottom: Theme.spacing.md,
        borderWidth: 2,
        borderColor: 'transparent',
    },
    cardSelected: {
        backgroundColor: Theme.colors.primary,
        borderColor: Theme.colors.primaryLight,
    },
    cardTitle: {
        ...Theme.typography.body,
        fontWeight: 'bold',
        marginTop: 8,
    },
    cardDesc: {
        ...Theme.typography.caption,
        marginTop: 4,
    },
    tempBox: {
        marginTop: Theme.spacing.md,
        padding: Theme.spacing.md,
        backgroundColor: Theme.colors.surface,
        borderRadius: Theme.radius.lg,
    },
    tempRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 12,
    },
    tempPill: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: Theme.radius.pill,
        backgroundColor: Theme.colors.surfaceVariant,
    },
    tempPillSelected: {
        backgroundColor: Theme.colors.primary,
    },
    previewBox: {
        marginTop: 16,
        padding: 16,
        backgroundColor: Theme.colors.surfaceVariant,
        borderRadius: 8,
    },
    statusBox: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderTopWidth: 1,
        borderColor: Theme.colors.surfaceVariant,
    },
    errorBanner: {
        flexDirection: 'row',
        backgroundColor: 'rgba(207, 102, 121, 0.1)',
        padding: 16,
        borderTopWidth: 1,
        borderColor: Theme.colors.error,
    },
    errorText: {
        marginLeft: 8,
        color: Theme.colors.error,
        flex: 1,
    },
    footer: {
        padding: 16,
    },
    generateBtn: {
        flexDirection: 'row',
        height: 56,
        backgroundColor: Theme.colors.primary,
        borderRadius: Theme.radius.lg,
        justifyContent: 'center',
        alignItems: 'center',
    }
});
