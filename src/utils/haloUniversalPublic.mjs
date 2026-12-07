// Runtime deployment mode is set by the verified server response, never a VITE host list.
export function universalPublicDocument(doc=typeof document==='undefined'?null:document){return ['universal-public','universal-account'].includes(doc?.querySelector('meta[name="halo-portal-mode"]')?.getAttribute('content'));}
export const workspacePath=/^\/(?:dashboard(?:\/(?:portal|biodata|berkas|dokumen|profil-karier|perusahaan|pelamar|lamaran(?:\/baru\/[A-Za-z0-9_-]{1,191})?))?|account-settings)\/?$/;
export const jobWorkspacePath=/^\/dashboard\/lowongan(?:\/baru|\/edit\/[1-9][0-9]{0,9})?\/?$/;
export function publicModeRoute(path,workspace=false,jobs=false,commerce=false){
 if(workspace&&commerce&&/^\/dashboard\/(?:publikasi|pasang-lowongan|pembelian|checkout|kuota)\/?$/.test(path))return 'WORKSPACE';
 if(commerce&&/^\/(?:en\/)?harga\/?$/.test(path))return 'PUBLIC';
 if(workspace&&jobs&&jobWorkspacePath.test(path))return 'WORKSPACE';
 if(workspace&&workspacePath.test(path))return 'WORKSPACE';
 if(workspace&&/^\/(?:en\/)?cv-builder\/?$/.test(path))return 'PUBLIC';
 if(/^\/(?:login|register|forgot-password|account|auth\/sso\/callback|dashboard)\/?$/.test(path))return 'ACCOUNT';
 if(/^\/(?:admin|dashboard|account-settings)(?:\/|$)/.test(path)||/^\/(?:en\/)?(?:harga|cv-builder)\/?$/.test(path))return 'DEFERRED';
 return 'PUBLIC';
}

export function universalAccountDocument(doc=typeof document==='undefined'?null:document){return doc?.querySelector('meta[name="halo-portal-mode"]')?.getAttribute('content')==='universal-account';}
