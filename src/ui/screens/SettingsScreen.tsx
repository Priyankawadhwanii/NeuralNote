import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import { Theme } from '../theme';

export const SettingsScreen = () => {
    const [dbSize, setDbSize] = useState('Calculating...');

    useEffect(() => {
        checkStorage();
    }, []);

    const checkStorage = async () => {
        try {
            const dbInfo = await FileSystem.getInfoAsync(`${(FileSystem as any).documentDirectory}SQLite/neuralnote.db`);
            if (dbInfo.exists) {
                const sizeMB = (dbInfo.size / (1024 * 1024)).toFixed(2);
                setDbSize(`${sizeMB} MB`);
            } else {
                setDbSize('N/A');
            }
        } catch (e) {
            setDbSize('Unknown');
        }
    };

    const handleClearDb = () => {
        Alert.alert(
            "Clear Vector Database?",
            "Running this will wipe all existing synced documents, chunks, and AI generations. This cannot be undone.",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Erase Everything",
                    style: "destructive",
                    onPress: () => {
                        // Ideally we'd call DatabaseService.clearAll() here
                        Alert.alert("Notice", "Wipe functionality mocked for safety in this current build.");
                    }
                }
            ]
        );
    };

    const SettingRow = ({ icon, title, subtitle, onPress, color = Theme.colors.primary }: any) => (
        <TouchableOpacity style={styles.row} onPress={onPress}>
            <View style={[styles.iconBox, { backgroundColor: color + '20' }]}>
                <Ionicons name={icon} size={24} color={color} />
            </View>
            <View style={styles.rowContent}>
                <Text style={Theme.typography.h3}>{title}</Text>
                <Text style={Theme.typography.caption}>{subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={Theme.colors.surfaceVariant} />
        </TouchableOpacity>
    );

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <Text style={Theme.typography.h1}>Settings</Text>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Local AI Models</Text>
                <SettingRow
                    icon="hardware-chip"
                    title="Llama 3.2 3B (Quantized)"
                    subtitle="Mocked for Expo Engine. Uses 2.1GB when native."
                    onPress={() => Alert.alert('Model Info', 'Native JNI bindings required for actual memory load.')}
                />
                <SettingRow
                    icon="mic"
                    title="Piper Voice Engine"
                    subtitle="Using Android/iOS built-in native TTS fallback."
                    onPress={() => Alert.alert('TTS', 'Currently using expo-speech for off-grid reading.')}
                />
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Local Storage</Text>
                <SettingRow
                    icon="server"
                    title="Vector Database Size"
                    subtitle={`Currently holding ${dbSize} of chunks & metadata.`}
                    onPress={checkStorage}
                />
                <SettingRow
                    icon="trash"
                    title="Erase Local Brain"
                    subtitle="Delete all documents and generations."
                    color={Theme.colors.error}
                    onPress={handleClearDb}
                />
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>About</Text>
                <SettingRow
                    icon="shield-checkmark"
                    title="Privacy Policy"
                    subtitle="100% Offline App. No data ever saved externally."
                    color={Theme.colors.success}
                    onPress={() => { }}
                />
                <SettingRow
                    icon="information-circle"
                    title="NeuralNote Version"
                    subtitle="1.0.0 (Expo Prototype)"
                    onPress={() => { }}
                />
            </View>

            <View style={{ height: 40 }} />
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Theme.colors.background },
    header: { padding: 24, paddingBottom: 16, paddingTop: 64 },
    section: { marginBottom: 24 },
    sectionTitle: { ...Theme.typography.caption, color: Theme.colors.primary, marginLeft: 24, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 },
    row: { flexDirection: 'row', alignItems: 'center', backgroundColor: Theme.colors.surface, padding: 16, marginHorizontal: 16, borderRadius: Theme.radius.lg, marginBottom: 8 },
    iconBox: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
    rowContent: { flex: 1 }
});
