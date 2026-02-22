import { File } from 'expo-file-system';
import * as FileSystemLegacy from 'expo-file-system/legacy';

// NOTE: We don't polyfill Buffer globally here, let the fallback to native mechanisms handle base64 encoding/decoding.

export interface ParsedDocument {
    title: string;
    rawText: string;
    pageCount: number;
    mimeType: string;
}

export const DocumentParser = {
    parse: async (uri: string, mimeType: string, filename: string): Promise<ParsedDocument> => {
        console.log(`[DocumentParser] Parsing ${filename} as ${mimeType}`);

        // Copy to app local directory to avoid temporary cache URI issues
        const safeName = filename.replace(/[^a-zA-Z0-9_\-.]/g, '_');
        const destPath = `${FileSystemLegacy.documentDirectory ?? ''}${Date.now()}_${safeName}`;
        const source = new File(uri);
        const dest = new File(destPath);
        await source.copy(dest);

        const ext = filename.toLowerCase().split('.').pop() || '';
        const isPdf = mimeType.includes('pdf') || ext === 'pdf';
        const isDocx = mimeType.includes('wordprocessingml.document') || ext === 'docx';
        const isTxt = mimeType.includes('text/') || ext === 'txt' || ext === 'md';

        if (isPdf) {
            return await parsePdf(destPath, filename);
        }
        if (isDocx) {
            return await parseDocx(destPath, filename);
        }
        if (isTxt) {
            return await parseTxt(destPath, filename);
        }

        throw new Error(`Unsupported file type: ${filename} (MIME: ${mimeType})`);
    }
};

const parsePdf = async (uri: string, filename: string): Promise<ParsedDocument> => {
    // pdfjs-dist requires standard typed arrays. React Native's fetch/blob APIs provide this.
    const base64 = await FileSystemLegacy.readAsStringAsync(uri, { encoding: 'base64' });
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    const buffer = bytes;

    // NOTE: For true offline PDF parsing in RN, a custom native module is typically used.
    console.log('[DocumentParser] PDF parsing requires proper JS/Native bridge in Expo.');

    return {
        title: filename.replace('.pdf', ''),
        rawText: 'PDF text extraction content simulated. (Native EXPO module required for heavy PDFs)',
        pageCount: 1,
        mimeType: 'application/pdf',
    };
};

const parseTxt = async (uri: string, filename: string): Promise<ParsedDocument> => {
    const text = await FileSystemLegacy.readAsStringAsync(uri, { encoding: 'utf8' });
    return {
        title: filename.replace(/\.[^/.]+$/, ''),
        rawText: text,
        pageCount: 1, // TXT has no pages
        mimeType: 'text/plain',
    };
};

const parseDocx = async (uri: string, filename: string): Promise<ParsedDocument> => {
    // mammoth needs an ArrayBuffer
    const base64 = await FileSystemLegacy.readAsStringAsync(uri, { encoding: 'base64' });
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    const buffer = bytes;

    const mammoth = await import('mammoth');
    const result = await mammoth.extractRawText({ arrayBuffer: buffer.buffer });
    const text = result.value;

    return {
        title: filename.replace('.docx', ''),
        rawText: text,
        pageCount: Math.ceil(text.split(/\\s+/).length / 300), // estimate
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    };
};
