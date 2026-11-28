// Vercel entrypoint. Vercel transpiles the detected source entry file-by-file
// instead of using the tsup bundle, so extensionless ESM imports such as
// "./config/env" fail at runtime. Run the compiled, self-contained bundle
// produced by `npm run build` instead.
//
// The direct `express` import is required: Vercel's Express detection only
// accepts entry files whose source references the express package.
import express from 'express';
import app from './dist/index.js';

export default app;