import React, { useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, Dimensions, Animated } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { useAppStore } from '../../store/useAppStore';
import { Theme } from '../theme';
import { DocumentParser } from '../../document/DocumentParser';
import { ChunkingEngine } from '../../ai/ChunkingEngine';
import { DatabaseService } from '../../data/DatabaseService';

const { width } = Dimensions.get('window');

export const HomeScreen = ({ navigation }: any) => {
  const { documents, loadDocuments } = useAppStore();
  const [isImporting, setIsImporting] = useState(false);
  const [importStatus, setImportStatus] = useState('Initializing...');
  const [importProgress, setImportProgress] = useState(0);

  const handleImport = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'text/plain',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/msword'
        ],
        copyToCacheDirectory: true
      });

      if (result.canceled) return;

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const file = result.assets[0];

      setIsImporting(true);
      setImportProgress(0.1);
      setImportStatus('Extracting text locally...');

      // 1. Parse File
      const parsed = await DocumentParser.parse(file.uri, file.mimeType || '', file.name);

      setImportProgress(0.3);
      setImportStatus('Analyzing document structure...');
      const wordCount = parsed.rawText.split(/\s+/).length;

      const docId = DatabaseService.insertDocument({
        title: parsed.title,
        file_path: file.uri,
        mime_type: parsed.mimeType,
        file_size_bytes: file.size || 0,
        page_count: parsed.pageCount,
        word_count: wordCount,
        created_at_ms: Date.now(),
        is_processing: true
      });

      // 2. Async Chunking Pipeline
      setImportStatus(`Chunking ${wordCount.toLocaleString()} words...`);
      const chunks = await ChunkingEngine.chunkAsync(parsed.rawText, docId, (prog) => {
        // Map 0-1 chunking progress to 0.3-0.8 overall progress
        setImportProgress(0.3 + (prog * 0.5));
      });

      // 3. Vector DB Indexing Simulation
      setImportStatus(`Indexing ${chunks.length} dense vectors...`);
      setImportProgress(0.9);
      DatabaseService.insertChunks(chunks);
      DatabaseService.updateDocumentProcessingStatus(docId, false, Date.now());

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setImportProgress(1.0);
      setImportStatus('Document assimilated.');

      loadDocuments();

      setTimeout(() => {
        setIsImporting(false);
        navigation.navigate('GeneratePanel', { documentId: docId });
      }, 800);

    } catch (e: any) {
      console.error('Import Error:', e);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Import Failed', e.message);
      setIsImporting(false);
    }
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconContainer}>
        <Ionicons name="documents-outline" size={72} color={Theme.colors.primaryLight} />
      </View>
      <Text style={[Theme.typography.h2, { marginTop: 24 }]}>Empty Brain</Text>
      <Text style={[Theme.typography.body, styles.emptyText]}>
        Inject a PDF, DOCX, or TXT file to begin 100% offline AI assimilation.
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={documents}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{ padding: Theme.spacing.md, flexGrow: 1, paddingBottom: 100 }}
        ListEmptyComponent={renderEmptyState}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.8}
            onPress={() => {
              Haptics.selectionAsync();
              navigation.navigate('DocumentViewer', { documentId: item.id })
            }}
          >
            <View style={styles.iconBox}>
              <Ionicons
                name={item.mime_type?.includes('pdf') ? 'document-text' : 'journal'}
                size={28}
                color={Theme.colors.primary}
              />
            </View>
            <View style={styles.cardContent}>
              <Text style={Theme.typography.h3} numberOfLines={1}>{item.title}</Text>
              <Text style={Theme.typography.caption}>
                {item.word_count.toLocaleString()} words • {item.page_count} pages • {new Date(item.created_at_ms).toLocaleDateString()}
              </Text>
              {!item.is_processing && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>Ready</Text>
                </View>
              )}
            </View>
            <Ionicons name="chevron-forward" size={24} color={Theme.colors.surfaceVariant} />
          </TouchableOpacity>
        )}
      />

      {isImporting && (
        <BlurView intensity={60} tint="dark" style={styles.blurOverlay}>
          <View style={styles.importCard}>
            <View style={styles.spinnerContainer}>
              <ActivityIndicator size="large" color={Theme.colors.secondary} />
            </View>
            <Text style={styles.importTitle}>Assimilating Data</Text>
            <Text style={styles.importStatus}>{importStatus}</Text>

            <View style={styles.progressBar}>
              <Animated.View style={[styles.progressFill, { width: `${importProgress * 100}%` }]} />
            </View>
          </View>
        </BlurView>
      )}

      <TouchableOpacity style={styles.fab} onPress={handleImport} activeOpacity={0.9} disabled={isImporting}>
        <Ionicons name="add" size={36} color="#FFF" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.background },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  emptyIconContainer: { width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(124, 77, 255, 0.1)', justifyContent: 'center', alignItems: 'center' },
  emptyText: { textAlign: 'center', color: Theme.colors.textSecondary, marginTop: 12, lineHeight: 24, fontSize: 16 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: Theme.colors.surface, padding: 16, borderRadius: Theme.radius.lg, marginBottom: Theme.spacing.md, elevation: 2, shadowColor: '#000', shadowOpacity: 0.1, shadowOffset: { width: 0, height: 2 }, shadowRadius: 8 },
  iconBox: { width: 56, height: 56, borderRadius: Theme.radius.md, backgroundColor: 'rgba(124, 77, 255, 0.1)', justifyContent: 'center', alignItems: 'center', marginRight: Theme.spacing.md },
  cardContent: { flex: 1 },
  badge: { backgroundColor: 'rgba(0, 230, 118, 0.15)', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, marginTop: 6 },
  badgeText: { color: Theme.colors.success, fontSize: 10, fontWeight: 'bold', textTransform: 'uppercase' },
  fab: { position: 'absolute', bottom: 32, right: 32, width: 64, height: 64, borderRadius: 32, backgroundColor: Theme.colors.primary, justifyContent: 'center', alignItems: 'center', elevation: 8, shadowColor: Theme.colors.primary, shadowOpacity: 0.5, shadowOffset: { width: 0, height: 8 }, shadowRadius: 16 },
  blurOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', zIndex: 100 },
  importCard: { width: width * 0.85, backgroundColor: Theme.colors.surface, padding: 32, borderRadius: 24, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.5, shadowOffset: { width: 0, height: 20 }, shadowRadius: 30, elevation: 15, borderWidth: 1, borderColor: Theme.colors.surfaceVariant },
  spinnerContainer: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(0, 229, 255, 0.1)', justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  importTitle: { ...Theme.typography.h2, fontSize: 22, marginBottom: 8 },
  importStatus: { ...Theme.typography.body, color: Theme.colors.textSecondary, textAlign: 'center', marginBottom: 24 },
  progressBar: { width: '100%', height: 6, backgroundColor: Theme.colors.background, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Theme.colors.secondary }
});
