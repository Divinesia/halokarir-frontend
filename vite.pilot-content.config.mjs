import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';
export default defineConfig({base:'/pilot-ui/',publicDir:false,build:{outDir:'dist/pilot-ui',emptyOutDir:true,rollupOptions:{input:fileURLToPath(new URL('./pilot-content.html',import.meta.url))}}});
