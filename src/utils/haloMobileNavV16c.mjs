// Keep the V14 listing classifier separate: it also controls AdSense document reloads.
export const cleanMobilePath = value => String(value || '/').split(/[?#]/)[0].replace(/^\/en(?=\/|$)/,'').replace(/\/+$/,'') || '/';
export function mobileNavScope(pathname){
 const p=cleanMobilePath(pathname);
 if(p==='/auth/sso/callback')return null;
 if(/^\/admin(?:\/|$)/.test(p))return 'admin';
 if(/^\/dashboard(?:\/|$)/.test(p)||p==='/account-settings')return 'workspace';
 return 'public';
}
export function mobileLinkActive(pathname,hash,to){
 const p=cleanMobilePath(pathname), dest=cleanMobilePath(to);
 const fragment=String(to).split('#')[1];
 if(fragment)return p===dest&&hash==='#'+fragment;
 if(dest==='/lowongan-kerja')return (p===dest||p.startsWith(dest+'/'))&&hash!=='#hk-saved-jobs';
 if(dest==='/dashboard'||dest==='/admin'||dest==='/')return p===dest;
 if(dest==='/dashboard/lowongan')return p===dest||p.startsWith(dest+'/edit/');
 return p===dest||p.startsWith(dest+'/');
}
// Only select destinations already exposed by the workspace's sidebar.
export function workspaceQuickPaths({company=false,allowed=[],admin=false,deleting=false}={}){
 const wanted=deleting?['/account-settings']:admin?['/admin','/account-settings']:company?['/dashboard','/dashboard/lowongan','/dashboard/pelamar','/dashboard/perusahaan']:['/dashboard','/lowongan-kerja','/dashboard/lamaran','/account-settings'];
 return wanted.filter(p=>allowed.includes(p));
}
