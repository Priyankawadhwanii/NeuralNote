import { create } from 'zustand';
import { DatabaseService, DocumentEntity, GenerationResultEntity } from '../data/DatabaseService';

interface AppState {
    documents: DocumentEntity[];
    searchQuery: string;
    loadDocuments: () => void;
    setSearchQuery: (query: string) => void;
    deleteDocument: (id: number) => void;

    // App initialization
    isDbReady: boolean;
    initApp: () => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
    documents: [],
    searchQuery: '',
    isDbReady: false,

    initApp: async () => {
        try {
            DatabaseService.init();
            const docs = DatabaseService.getAllDocuments();
            set({ isDbReady: true, documents: docs });
        } catch (e) {
            console.error('Failed to initialize local database:', e);
        }
    },

    loadDocuments: () => {
        try {
            const docs = DatabaseService.getAllDocuments();
            set({ documents: docs });
        } catch (e) {
            console.error('Failed to load documents:', e);
        }
    },

    setSearchQuery: (query: string) => {
        set({ searchQuery: query });
    },

    deleteDocument: (id: number) => {
        try {
            DatabaseService.deleteDocument(id);
            get().loadDocuments();
        } catch (e) {
            console.error('Failed to delete document', e);
        }
    }
}));
