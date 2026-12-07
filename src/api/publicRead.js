import api from './axios';
import {useAuthStore} from '../store/authStore';
import {makePublicRead} from '../utils/publicReadDedup.mjs';
const read=makePublicRead((path,options)=>api.get(path,options));
// Requests for distinct sessions are never joined. No token is persisted or logged.
export const readPublicCatalog=(path,options={})=>read(path,{...options,partition:useAuthStore.getState().token||''});
