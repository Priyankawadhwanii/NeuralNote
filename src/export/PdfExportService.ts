import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { GenerationResultEntity } from '../data/DatabaseService';

export const PdfExportService = {

    export: async (result: GenerationResultEntity, documentTitle: string): Promise<string> => {
        console.log(`[PdfExportService] Generating REAL PDF for ${documentTitle}`);

        const typeLabel = result.type.replace(/_/g, ' ');
        // Render simple HTML template for PDF layout
        const htmlContent = `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <style>
                    body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; color: #333; line-height: 1.6; }
                    .header { border-bottom: 2px solid #7C4DFF; padding-bottom: 20px; margin-bottom: 30px; }
                    .logo { color: #7C4DFF; font-size: 24px; font-weight: bold; margin-bottom: 10px; }
                    h1 { font-size: 28px; margin: 0 0 10px 0; color: #1A1A30; }
                    .meta { color: #666; font-size: 14px; margin: 0; }
                    .content { white-space: pre-wrap; font-size: 16px; }
                    .footer { text-align: center; margin-top: 50px; font-size: 12px; color: #999; }
                </style>
            </head>
            <body>
                <div class="header">
                    <div class="logo">NeuralNote <span style="font-size: 14px; font-weight: normal; color: #999;">Offline AI Extraction</span></div>
                    <h1>${documentTitle}</h1>
                    <p class="meta">Export Type: <strong>${typeLabel}</strong></p>
                    <p class="meta">Generated locally on: ${new Date(result.created_at_ms).toLocaleString()}</p>
                </div>
                <div class="content">${result.content.replace(/\\n/g, '<br/>')}</div>
                <div class="footer">Generated offline and securely on-device with NeuralNote.</div>
            </body>
            </html>
        `;

        try {
            const { uri } = await Print.printToFileAsync({
                html: htmlContent,
                base64: false
            });

            console.log(`[PdfExportService] Saved PDF to ${uri}`);

            // Immediately open native sharing dialog so the user can save it to Drive/Files
            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
            }

            return uri;
        } catch (e) {
            console.error('PDF Generation Failed', e);
            throw e;
        }
    }
};
