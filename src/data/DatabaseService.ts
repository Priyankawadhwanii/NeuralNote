import * as SQLite from 'expo-sqlite';

export type GenerationType =
  | 'ELI5_SUMMARY'
  | 'BULLET_SUMMARY'
  | 'EXECUTIVE_SUMMARY'
  | 'QUIZ'
  | 'FLASHCARDS'
  | 'MINDMAP'
  | 'FLOWCHART'
  | 'PODCAST_SCRIPT';

export interface DocumentEntity {
  id: number;
  title: string;
  file_path: string;
  mime_type: string;
  file_size_bytes: number;
  page_count: number;
  word_count: number;
  created_at_ms: number;
  is_processing: boolean;
  processed_at_ms?: number;
}

export interface ChunkEntity {
  id: number;
  document_id: number;
  content: string;
  chunk_index: number;
}

export interface GenerationResultEntity {
  id: number;
  document_id: number;
  type: GenerationType;
  model_version: string;
  temperature: number;
  content: string;
  audio_path?: string;
  generation_time_ms: number;
  created_at_ms: number;
}

const db = SQLite.openDatabaseSync('neuralnote.db');

export const DatabaseService = {
  init: () => {
    db.execSync('PRAGMA journal_mode = WAL;');
    db.execSync('PRAGMA synchronous = NORMAL;');
    db.execSync('PRAGMA foreign_keys = ON;');

    db.execSync(`
      CREATE TABLE IF NOT EXISTS documents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        file_path TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        file_size_bytes INTEGER NOT NULL,
        page_count INTEGER NOT NULL DEFAULT 0,
        word_count INTEGER NOT NULL DEFAULT 0,
        created_at_ms INTEGER NOT NULL,
        is_processing INTEGER NOT NULL DEFAULT 0,
        processed_at_ms INTEGER
      );
    `);

    db.execSync(`
      CREATE TABLE IF NOT EXISTS chunks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        document_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        chunk_index INTEGER NOT NULL,
        FOREIGN KEY(document_id) REFERENCES documents(id) ON DELETE CASCADE
      );
    `);

    db.execSync(`
      CREATE VIRTUAL TABLE IF NOT EXISTS chunks_fts USING fts5(
        content,
        content='chunks',
        content_rowid='id'
      );
    `);

    db.execSync(`
      CREATE TRIGGER IF NOT EXISTS chunks_ai AFTER INSERT ON chunks BEGIN
        INSERT INTO chunks_fts(rowid, content) VALUES (new.id, new.content);
      END;
      CREATE TRIGGER IF NOT EXISTS chunks_ad AFTER DELETE ON chunks BEGIN
        INSERT INTO chunks_fts(chunks_fts, rowid, content) VALUES('delete', old.id, old.content);
      END;
      CREATE TRIGGER IF NOT EXISTS chunks_au AFTER UPDATE ON chunks BEGIN
        INSERT INTO chunks_fts(chunks_fts, rowid, content) VALUES('delete', old.id, old.content);
        INSERT INTO chunks_fts(rowid, content) VALUES (new.id, new.content);
      END;
    `);

    db.execSync(`
      CREATE TABLE IF NOT EXISTS generation_results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        document_id INTEGER NOT NULL,
        type TEXT NOT NULL,
        model_version TEXT NOT NULL,
        temperature REAL NOT NULL,
        content TEXT NOT NULL,
        audio_path TEXT,
        generation_time_ms INTEGER NOT NULL,
        created_at_ms INTEGER NOT NULL,
        FOREIGN KEY(document_id) REFERENCES documents(id) ON DELETE CASCADE
      );
    `);
  },

  getAllDocuments: (): DocumentEntity[] => {
    return db.getAllSync<DocumentEntity>('SELECT * FROM documents ORDER BY created_at_ms DESC');
  },

  getDocumentById: (id: number): DocumentEntity | null => {
    return db.getFirstSync<DocumentEntity>('SELECT * FROM documents WHERE id = ?', [id]) || null;
  },

  insertDocument: (doc: Omit<DocumentEntity, 'id'>): number => {
    const result = db.runSync(
      `INSERT INTO documents (title, file_path, mime_type, file_size_bytes, page_count, word_count, created_at_ms, is_processing, processed_at_ms) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [doc.title, doc.file_path, doc.mime_type, doc.file_size_bytes, doc.page_count, doc.word_count, doc.created_at_ms, doc.is_processing ? 1 : 0, doc.processed_at_ms ?? null]
    );
    return result.lastInsertRowId as number;
  },

  updateDocumentProcessingStatus: (id: number, isProcessing: boolean, processedAtMs?: number) => {
    db.runSync(
      'UPDATE documents SET is_processing = ?, processed_at_ms = ? WHERE id = ?',
      [isProcessing ? 1 : 0, processedAtMs ?? null, id]
    );
  },

  insertChunks: (chunks: Omit<ChunkEntity, 'id'>[]) => {
    const statement = db.prepareSync('INSERT INTO chunks (document_id, content, chunk_index) VALUES (?, ?, ?)');
    try {
      db.withTransactionSync(() => {
        for (const chunk of chunks) {
          statement.executeSync([chunk.document_id, chunk.content, chunk.chunk_index]);
        }
      });
    } finally {
      statement.finalizeSync();
    }
  },

  searchChunksFts: (documentId: number, query: string, limit: number = 10): ChunkEntity[] => {
    const sanitized = query.replace(/["'(){}:.*]/g, ' ').trim().split(/\s+/).filter(Boolean).map(w => `"${w}"`).join(' OR ');

    if (!sanitized) {
      return db.getAllSync<ChunkEntity>(
        'SELECT * FROM chunks WHERE document_id = ? ORDER BY chunk_index ASC LIMIT ?',
        [documentId, limit]
      );
    }

    return db.getAllSync<ChunkEntity>(
      `SELECT c.* FROM chunks_fts f 
       JOIN chunks c ON f.rowid = c.id 
       WHERE f.content MATCH ? AND c.document_id = ? 
       ORDER BY f.rank LIMIT ?`,
      [sanitized, documentId, limit]
    );
  },

  insertGenerationResult: (result: Omit<GenerationResultEntity, 'id'>): number => {
    const res = db.runSync(
      `INSERT INTO generation_results (document_id, type, model_version, temperature, content, audio_path, generation_time_ms, created_at_ms) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [result.document_id, result.type, result.model_version, result.temperature, result.content, result.audio_path ?? null, result.generation_time_ms, result.created_at_ms]
    );
    return res.lastInsertRowId as number;
  },

  getGenerationResultsForDocument: (documentId: number): GenerationResultEntity[] => {
    return db.getAllSync<GenerationResultEntity>(
      'SELECT * FROM generation_results WHERE document_id = ? ORDER BY created_at_ms DESC',
      [documentId]
    );
  },

  deleteDocument: (id: number) => {
    db.runSync('DELETE FROM documents WHERE id = ?', [id]);
  }
};
