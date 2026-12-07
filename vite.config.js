import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import {getCountries} from 'libphonenumber-js/max';
import {bundleReportPlugin} from './scripts/bundleReport.mjs';
import { validateProductionEnv } from './src/utils/productionEnv.mjs';

export default defineConfig(({command,mode})=>{
  if(command==='build'&&mode==='production')validateProductionEnv(loadEnv(mode,process.cwd(),'VITE_'));
  return {plugins:[react(),bundleReportPlugin()],define:{__HALO_PHONE_COUNTRIES__:JSON.stringify(getCountries())},base:'/',server:{port:5173,strictPort:true}};
});
