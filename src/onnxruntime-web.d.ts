// onnxruntime-web's package.json "exports" has no "types" condition, so TypeScript never
// finds its ambient module declarations (types.d.ts) unless they are referenced explicitly.
// eslint-disable-next-line @typescript-eslint/triple-slash-reference -- no exported subpath to import from
/// <reference path="../node_modules/onnxruntime-web/types.d.ts" />
