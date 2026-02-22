import React, { useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../../store/useAppStore';
import { Theme } from '../theme';
import { DocumentParser } from '../../document/DocumentParser';
import { ChunkingEngine } from '../../ai/ChunkingEngine';
import { DatabaseService } from '../../data/DatabaseService';

export const HomeScreen = ({ navigation }: any) => {
  const { documents, loadDocuments } = useAppStore();
  const [isImporting, setIsImporting] = useState(false);
  const [importStatus, setImportStatus] = useState('');

  const handleImport = async () => {
    try {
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
      const file = result.assets[0];

      setIsImporting(true);
      setImportStatus('Parsing file...');

      const parsed = await DocumentParser.parse(file.uri, file.mimeType || '', file.name);

      setImportStatus('Saving document...');
      const wordCount = parsed.rawText.split(/\s+/).length;

      const docId = DatabaseService.insertDocument({
        title: parsed.title,
        file_path: file.uri, // Note: In prod, save actual internal FS path
        mime_type: parsed.mimeType,
        file_size_bytes: file.size || 0,
        page_count: parsed.pageCount,
        word_count: wordCount,
        created_at_ms: Date.now(),
        is_processing: true
      });

      setImportStatus(`Chunking ${wordCount} words...`);
      const chunks = ChunkingEngine.chunk(parsed.rawText, docId);

      setImportStatus(`Indexing ${chunks.length} chunks...`);
      DatabaseService.insertChunks(chunks);
      DatabaseService.updateDocumentProcessingStatus(docId, false, Date.now());

      loadDocuments();
      setIsImporting(false);

      navigation.navigate('GeneratePanel', { documentId: docId });

    } catch (e: any) {
      console.error('Import Error:', e);
      Alert.alert('Import Failed', e.message);
      setIsImporting(false);
    }
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="cloud-upload-outline" size={80} color={Theme.colors.primaryDark} />
      <Text style={[Theme.typography.h3, { marginTop: 16 }]}>No documents yet</Text>
      <Text style={[Theme.typography.body, { textAlign: 'center', color: Theme.colors.textSecondary, marginTop: 8 }]}>
        Tap the + button to import a PDF, TXT, or DOCX file
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {isImporting && (
        <View style={styles.importOverlay}>
          <View style={styles.importCard}>
            <ActivityIndicator size="large" color={Theme.colors.primary} />
            <Text style={[Theme.typography.body, { marginTop: 16 }]}>{importStatus}</Text>
          </View>
        </View>
      )}

      <FlatList
        data={documents}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{ padding: Theme.spacing.md, flexGrow: 1 }}
        ListEmptyComponent={renderEmptyState}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => navigation.navigate('DocumentViewer', { documentId: item.id })}
          >
            <View style={styles.iconBox}>
              <Ionicons
                name={item.mime_type.includes('pdf') ? 'document-text' : 'document'}
                size={24}
                color={Theme.colors.primary}
              />
            </View>
            <View style={styles.cardContent}>
              <Text style={Theme.typography.h3} numberOfLines={1}>{item.title}</Text>
              <Text style={Theme.typography.caption}>
                {item.word_count} words • {item.page_count} pages • {new Date(item.created_at_ms).toLocaleDateString()}
              </Text>
              {!item.is_processing && (
                <Text style={[Theme.typography.caption, { color: Theme.colors.success, marginTop: 4, fontWeight: 'bold' }]}>
                  ✓ Indexed
                </Text>
              )}
            </View>
            <Ionicons name="chevron-forward" size={20} color={Theme.colors.textSecondary} />
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity style={styles.fab} onPress={handleImport} disabled={isImporting}>
        <Ionicons name="add" size={32} color="#FFF" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.background },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: Theme.colors.surface, padding: Theme.spacing.md, borderRadius: Theme.radius.lg, marginBottom: Theme.spacing.md },
  iconBox: { width: 48, height: 48, borderRadius: Theme.radius.md, backgroundColor: Theme.colors.surfaceVariant, justifyContent: 'center', alignItems: 'center', marginRight: Theme.spacing.md },
  cardContent: { flex: 1 },
  fab: { position: 'absolute', bottom: 32, right: 32, width: 64, height: 64, borderRadius: Theme.radius.pill, backgroundColor: Theme.colors.primary, justifyContent: 'center', alignItems: 'center', elevation: 4, shadowColor: '#000', shadowOpacity: 0.3, shadowOffset: { width: 0, height: 4 }, shadowRadius: 6 },
  importOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(13, 13, 26, 0.8)', justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  importCard: { backgroundColor: Theme.colors.surface, padding: 32, borderRadius: Theme.radius.lg, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.5, shadowOffset: { width: 0, height: 10 }, shadowRadius: 20 }
});
