import { defineConfig } from 'rolldown';

/** One file with everything inside, so the image of the server needs no `node_modules`. */
export default defineConfig({
  input: 'src/main.ts',
  platform: 'node',
  output: { file: 'dist/main.mjs', minify: 'dce-only', codeSplitting: false },
});
