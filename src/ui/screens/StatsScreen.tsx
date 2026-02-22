import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../theme';
import { useAppStore } from '../../store/useAppStore';
import { DatabaseService } from '../../data/DatabaseService';

export const StatsScreen = () => {
    const { documents } = useAppStore();

    const stats = useMemo(() => {
        let totalWords = 0;
        let totalGens = 0;

        // In a prod app we'd have a DB query for counts, but this works for local state limits
        for (const doc of documents) {
            totalWords += doc.word_count;
            try {
                const gens = DatabaseService.getGenerationResultsForDocument(doc.id);
                totalGens += gens.length;
            } catch (e) { }
        }

        return {
            documentsProcessed: documents.length,
            wordsAnalyzed: totalWords,
            aiGenerations: totalGens,
            hoursSaved: (totalWords / 200 / 60).toFixed(1) // Assuming 200 WPM reading speed
        };
    }, [documents]);

    const StatCard = ({ icon, title, value, color }: any) => (
        <View style={styles.statCard}>
            <View style={[styles.iconBox, { backgroundColor: color + '20' }]}>
                <Ionicons name={icon} size={28} color={color} />
            </View>
            <View style={styles.statContent}>
                <Text style={Theme.typography.h2}>{value}</Text>
                <Text style={Theme.typography.caption}>{title}</Text>
            </View>
        </View>
    );

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>

            <View style={styles.header}>
                <Ionicons name="analytics" size={64} color={Theme.colors.primary} />
                <Text style={[Theme.typography.h1, { marginTop: 16 }]}>Learning Stats</Text>
                <Text style={[Theme.typography.body, { color: Theme.colors.textSecondary, marginTop: 8, textAlign: 'center' }]}>
                    Your offline AI assimilation progress and time saved.
                </Text>
            </View>

            <View style={styles.grid}>
                <StatCard
                    icon="document-text"
                    title="Documents Parsed"
                    value={stats.documentsProcessed}
                    color="#00E5FF"
                />
                <StatCard
                    icon="text"
                    title="Words Assimmilated"
                    value={stats.wordsAnalyzed.toLocaleString()}
                    color="#00E676"
                />
                <StatCard
                    icon="flash"
                    title="AI Generations"
                    value={stats.aiGenerations}
                    color="#FFEA00"
                />
                <StatCard
                    icon="time"
                    title="Est. Hours Saved"
                    value={stats.hoursSaved}
                    color="#FF3D00"
                />
            </View>

            <View style={styles.privacyBox}>
                <Ionicons name="shield-checkmark" size={24} color={Theme.colors.success} />
                <Text style={[Theme.typography.caption, { marginLeft: 12, flex: 1 }]}>
                    100% of these metrics are computed offline. No telemetry data leaves your device.
                </Text>
            </View>

        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Theme.colors.background },
    content: { padding: 24, paddingBottom: 64 },
    header: { alignItems: 'center', marginBottom: 40, marginTop: 24 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
    statCard: {
        width: '48%',
        backgroundColor: Theme.colors.surface,
        padding: 20,
        borderRadius: Theme.radius.lg,
        marginBottom: 16,
        elevation: 4,
        shadowColor: '#000', shadowOpacity: 0.1, shadowOffset: { width: 0, height: 4 }, shadowRadius: 8
    },
    iconBox: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
    statContent: {},
    privacyBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 230, 118, 0.1)',
        padding: 16,
        borderRadius: Theme.radius.md,
        marginTop: 24,
        borderWidth: 1,
        borderColor: 'rgba(0, 230, 118, 0.3)'
    }
});
