import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';
// Authoring checkpoints must never reload an in-progress evidence recording.
export default defineConfig({root:fileURLToPath(new URL('../apps/client',import.meta.url)),plugins:[react()],server:{host:'127.0.0.1',port:5177,hmr:false,watch:{ignored:['**/output/**','**/foundry-pressure-*.json','**/waterworks-*.json','**/craft-*.json','**/landmark-*.json']}}});
