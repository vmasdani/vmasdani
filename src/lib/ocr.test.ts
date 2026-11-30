import { DEFAULT_OCR_LANGUAGE, OCR_LANGUAGES, normalizeOcrText, ocrCoreUrl, ocrTessdataUrl, ocrTextFileName, ocrWorkerUrl } from '#lib/ocr.ts';
import { describe, expect, it } from 'vitest';

describe('ocr urls', () => {
    it('point at the pinned jsDelivr packages', () => {
        expect(ocrWorkerUrl()).toBe('https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/worker.min.js');
        expect(ocrCoreUrl()).toBe('https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0');
        expect(ocrTessdataUrl('ind')).toBe('https://cdn.jsdelivr.net/npm/@tesseract.js-data/ind@1.0.0/4.0.0_best_int');
    });
});

describe('normalizeOcrText', () => {
    it('trims ragged whitespace and collapses blank lines', () => {
        expect(normalizeOcrText('  hello   \n\n\n\nworld  \n')).toBe('hello\n\nworld');
    });
});

describe('ocrTextFileName', () => {
    it('swaps the extension for .txt', () => {
        expect(ocrTextFileName('receipt.png')).toBe('receipt.txt');
        expect(ocrTextFileName('scan')).toBe('scan.txt');
    });
});

describe('languages', () => {
    it('defaults to a language that is bundled', () => {
        expect(OCR_LANGUAGES.map((language) => language.code)).toContain(DEFAULT_OCR_LANGUAGE);
    });
});
