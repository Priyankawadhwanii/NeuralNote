import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Share } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import { Theme } from '../theme';
import { DatabaseService, GenerationResultEntity } from '../../data/DatabaseService';
import { PdfExportService } from '../../export/PdfExportService';

export const OutputScreen = ({ route, navigation }: any) => {
    const { documentId, resultType } = route.params;
    const [results, setResults] = useState<GenerationResultEntity[]>([]);
    const [activeTab, setActiveTab] = useState(resultType || 'ELI5_SUMMARY');

    useEffect(() => {
        // Load all generations for this document to allow tabbing between them
        try {
            const generated = DatabaseService.getGenerationResultsForDocument(documentId);
            setResults(generated);
            if (!resultType && generated.length > 0) {
                setActiveTab(generated[0].type);
            }
        } catch (e) {
            console.error(e);
        }
    }, [documentId]);

    const activeResult = results.find(r => r.type === activeTab);
    const availableTypes = Array.from(new Set(results.map(r => r.type)));

    const handleExport = () => {
        if (!activeResult) return;

        const doc = DatabaseService.getDocumentById(documentId);
        const title = doc?.title || 'Document';

        import('react-native').then(({ Alert, Share }) => {
            Alert.alert(
                'Export As...',
                'Choose a format to save offline',
                [
                    {
                        text: 'PDF',
                        onPress: async () => {
                            try {
                                const uri = await PdfExportService.export(activeResult, title);
                                // PdfExportService handles the Share dialog natively
                            } catch (e) {
                                console.error('Export Failed', e);
                            }
                        }
                    },
                    {
                        text: 'JSON / Raw Data',
                        onPress: async () => {
                            try {
                                const uri = `${(FileSystem as any).documentDirectory || 'file:///data/user/0/com.neuralnote/files/'}NeuralNote_${activeResult.type}.json`;
                                await FileSystem.writeAsStringAsync(uri, JSON.stringify({
                                    document: title,
                                    promptType: activeResult.type,
                                    generationTime: activeResult.generation_time_ms,
                                    content: activeResult.content
                                }, null, 2));
                                await Share.share({ url: uri });
                            } catch (e) {
                                console.error('JSON Export Failed', e);
                            }
                        }
                    },
                    { text: 'Cancel', style: 'cancel' }
                ]
            );
        });
    };

    if (results.length === 0) {
        return (
            <View style={styles.center}>
                <Ionicons name="document-text-outline" size={64} color={Theme.colors.surfaceVariant} />
                <Text style={[Theme.typography.body, { marginTop: 16, color: Theme.colors.textSecondary }]}>
                    No outputs generated yet.
                </Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Scrollable Tabs */}
            <View style={styles.tabContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: 16 }}>
                    {availableTypes.map(type => (
                        <TouchableOpacity
                            key={type}
                            style={[styles.tab, activeTab === type && styles.tabActive]}
                            onPress={() => setActiveTab(type)}
                        >
                            <Text style={[styles.tabText, activeTab === type && styles.tabTextActive]}>
                                {type.replace('_', ' ')}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* Content Area */}
            {activeResult ? (
                <ScrollView style={styles.contentScroll} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
                    <Text style={styles.generatedText}>{activeResult.content}</Text>
                    <Text style={styles.metaText}>
                        Generated in {(activeResult.generation_time_ms / 1000).toFixed(1)}s • Llama 3.2 3B
                    </Text>
                </ScrollView>
            ) : (
                <View style={styles.center}><Text style={Theme.typography.body}>Select a tab</Text></View>
            )}

            {/* Actions */}
            <View style={styles.bottomBar}>
                {activeTab === 'PODCAST_SCRIPT' && (
                    <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: Theme.colors.secondary }]}
                        onPress={() => navigation.navigate('AudioPlayer', { documentId })}
                    >
                        <Ionicons name="headset" size={20} color="#000" />
                        <Text style={[Theme.typography.body, { color: '#000', marginLeft: 8, fontWeight: 'bold' }]}>
                            Listen
                        </Text>
                    </TouchableOpacity>
                )}

                <TouchableOpacity style={styles.actionBtn} onPress={handleExport}>
                    <Ionicons name="share-outline" size={20} color="#FFF" />
                    <Text style={[Theme.typography.body, { color: '#FFF', marginLeft: 8 }]}>Export</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Theme.colors.background },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    tabContainer: {
        borderBottomWidth: 1,
        borderBottomColor: Theme.colors.surfaceVariant,
        backgroundColor: Theme.colors.surface,
    },
    tab: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        marginRight: 8,
        backgroundColor: Theme.colors.background,
        borderWidth: 1,
        borderColor: Theme.colors.surfaceVariant,
    },
    tabActive: {
        backgroundColor: Theme.colors.primary,
        borderColor: Theme.colors.primaryLight,
    },
    tabText: {
        ...Theme.typography.caption,
        fontWeight: 'bold',
    },
    tabTextActive: {
        color: '#FFF',
    },
    contentScroll: {
        flex: 1,
    },
    generatedText: {
        ...Theme.typography.body,
        lineHeight: 28,
    },
    metaText: {
        ...Theme.typography.caption,
        marginTop: 24,
        textAlign: 'right',
    },
    bottomBar: {
        position: 'absolute',
        bottom: 0, left: 0, right: 0,
        flexDirection: 'row',
        padding: 16,
        paddingBottom: 32, // safe area padding approx
        backgroundColor: Theme.colors.surface,
        borderTopWidth: 1,
        borderTopColor: Theme.colors.surfaceVariant,
        justifyContent: 'space-around'
    },
    actionBtn: {
        flex: 1,
        flexDirection: 'row',
        height: 48,
        marginHorizontal: 8,
        backgroundColor: Theme.colors.primary,
        borderRadius: Theme.radius.sm,
        justifyContent: 'center',
        alignItems: 'center',
    }
});
