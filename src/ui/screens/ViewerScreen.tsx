import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../../store/useAppStore';
import { Theme } from '../theme';
import { DatabaseService, DocumentEntity, ChunkEntity } from '../../data/DatabaseService';

export const ViewerScreen = ({ route, navigation }: any) => {
    const { documentId } = route.params;
    const [doc, setDoc] = useState<DocumentEntity | null>(null);
    const [chunks, setChunks] = useState<ChunkEntity[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Load document details and content (chunks)
        try {
            const document = DatabaseService.getDocumentById(documentId);
            if (document) {
                setDoc(document);
                // Load the first 100 chunks just to stream into the UI so it doesn't freeze
                // A real app would use a VirtualizedList for huge files
                const loadedChunks = DatabaseService.searchChunksFts(documentId, '', 100);
                setChunks(loadedChunks);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }, [documentId]);

    const fullText = useMemo(() => {
        return chunks.map(c => c.content).join(' ');
    }, [chunks]);

    if (loading || !doc) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={Theme.colors.primary} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={Theme.typography.h2} numberOfLines={1}>{doc.title}</Text>
                <Text style={Theme.typography.caption}>
                    {doc.word_count} words • Indexed {new Date(doc.created_at_ms).toLocaleDateString()}
                </Text>
            </View>

            {/* Content */}
            <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
                <Text style={styles.textContent}>{fullText}</Text>
                {chunks.length === 100 && (
                    <Text style={[styles.textContent, { color: Theme.colors.primary, marginTop: 16, textAlign: 'center' }]}>
                        ... truncated for preview ...
                    </Text>
                )}
            </ScrollView>

            {/* FAB - Go to generate */}
            <TouchableOpacity
                style={styles.fab}
                onPress={() => navigation.navigate('GeneratePanel', { documentId: doc.id })}
            >
                <Ionicons name="sparkles" size={24} color="#FFF" />
                <Text style={[Theme.typography.h3, { color: '#FFF', marginLeft: 8 }]}>Generate AI Content</Text>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Theme.colors.background,
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Theme.colors.background,
    },
    header: {
        padding: Theme.spacing.md,
        backgroundColor: Theme.colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: Theme.colors.surfaceVariant,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        padding: Theme.spacing.lg,
        paddingBottom: 100, // FAB clearance
    },
    textContent: {
        fontSize: 16,
        color: '#D0D0E0', // slightly dimmed text
        lineHeight: 28,
    },
    fab: {
        position: 'absolute',
        bottom: 32,
        left: 32,
        right: 32,
        height: 56,
        borderRadius: Theme.radius.lg,
        backgroundColor: Theme.colors.primary,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 4,
        shadowColor: '#000',
        shadowOpacity: 0.3,
        shadowOffset: { width: 0, height: 4 },
        shadowRadius: 6,
    }
});
