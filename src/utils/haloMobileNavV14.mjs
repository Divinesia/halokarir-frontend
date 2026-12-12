// Only list pages; detail pages may contain ads and the separate apply CTA.
export function mobileNavPath(pathname) {
 const path=String(pathname||'/').replace(/^\/en(?=\/|$)/,'').replace(/\/+$/,'')||'/';
 return path==='/'||path==='/lowongan-kerja'||path==='/artikel'||/^\/lowongan-kerja\/[^/]+\/[^/]+$/.test(path)?path:null;
}
