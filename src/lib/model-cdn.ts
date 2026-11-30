/**
 * Upstream hosts for the on-device model assets. Nothing is self-hosted: each
 * tool downloads its model/WASM from the original publisher or the npm CDN
 * once, and the browser caches it. Versions are pinned to the installed npm
 * packages (model-cdn.test.ts fails if a package bump leaves them stale).
 */
export const MODEL_PACKAGE_VERSIONS = {
    '@mediapipe/tasks-vision': '1.0.1',
    'tesseract.js': '7.0.0',
    'tesseract.js-core': '7.0.0',
    'zxing-wasm': '3.1.4',
    'onnxruntime-web': '1.21.0',
} as const;

const v = MODEL_PACKAGE_VERSIONS;

/**
 * @imgly/background-removal is not an npm dependency: the library itself is
 * imported at runtime from jsDelivr's ESM build (which pulls its peer
 * onnxruntime-web 1.21.0 from jsDelivr too), and its models from staticimgly.
 * Bump this and the model data together; they are published in lockstep.
 */
export const BACKGROUND_REMOVAL_VERSION = '1.7.0';

export const JSDELIVR_NPM = 'https://cdn.jsdelivr.net/npm';

export const MODEL_URLS = {
    backgroundRemovalModule: `${JSDELIVR_NPM}/@imgly/background-removal@${BACKGROUND_REMOVAL_VERSION}/+esm`,
    backgroundRemovalPublicPath: `https://staticimgly.com/@imgly/background-removal-data/${BACKGROUND_REMOVAL_VERSION}/dist/`,
    ocrWorker: `${JSDELIVR_NPM}/tesseract.js@${v['tesseract.js']}/dist/worker.min.js`,
    ocrCore: `${JSDELIVR_NPM}/tesseract.js-core@${v['tesseract.js-core']}`,
    faceWasm: `${JSDELIVR_NPM}/@mediapipe/tasks-vision@${v['@mediapipe/tasks-vision']}/wasm`,
    faceModel: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite',
    plateModel: 'https://huggingface.co/onnx-community/yolos-small-finetuned-license-plate-detection-ONNX/resolve/main/onnx/model_quantized.onnx',
    plateOrt: `${JSDELIVR_NPM}/onnxruntime-web@${v['onnxruntime-web']}/dist/`,
    scannerWasm: `${JSDELIVR_NPM}/zxing-wasm@${v['zxing-wasm']}/dist/reader/zxing_reader.wasm`,
} as const;

/** Tesseract language data lives in one npm package per language; langPath is the folder holding {lang}.traineddata.gz. */
export function ocrLanguageDataUrl(lang: string): string {
    return `${JSDELIVR_NPM}/@tesseract.js-data/${lang}@1.0.0/4.0.0_best_int`;
}
