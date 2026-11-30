/**
 * Tesseract OCR helpers. The engine (worker + WASM core + language data) is
 * loaded from jsDelivr, pinned to the installed tesseract.js versions; the
 * worker is created in the page. These helpers are pure so they stay testable.
 */

import { MODEL_URLS, ocrLanguageDataUrl } from '#lib/model-cdn.ts';

export interface OcrLanguage {
    code: string;
    label: string;
}

export const OCR_LANGUAGES: OcrLanguage[] = [
    { code: 'eng', label: 'English' },
    { code: 'ind', label: 'Indonesian' },
];

export const DEFAULT_OCR_LANGUAGE = 'eng';

export function ocrWorkerUrl(): string {
    return MODEL_URLS.ocrWorker;
}

/** Directory holding the tesseract-core*.wasm.js builds; tesseract.js picks the right one. */
export function ocrCoreUrl(): string {
    return MODEL_URLS.ocrCore;
}

/** Per-language data folder (no trailing slash); one worker loads one language. */
export function ocrTessdataUrl(lang: string): string {
    return ocrLanguageDataUrl(lang);
}

/**
 * Tidy raw OCR output: trim trailing spaces per line, collapse runs of blank
 * lines and trim the ends, so the copyable text is not full of ragged gaps.
 */
export function normalizeOcrText(text: string): string {
    return text
        .split('\n')
        .map((line) => line.replace(/\s+$/, ''))
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

export function ocrTextFileName(originalName: string): string {
    const base = originalName.replace(/\.[^/.]+$/, '') || 'image';

    return `${base}.txt`;
}
