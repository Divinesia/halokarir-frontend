import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';
export default defineConfig({
 base:'/satellite/',publicDir:false,
 build:{outDir:'dist/satellite',emptyOutDir:true,rollupOptions:{input:fileURLToPath(new URL('./satellite.html',import.meta.url))}}
});
