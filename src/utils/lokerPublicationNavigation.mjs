// Keep existing Midtrans return URLs and old bookmarks usable.
export function legacyPublicationDestination(search='',hash=''){
 const p=new URLSearchParams(search);
 const path=p.has('document')?'/dashboard/checkout':p.has('job')||p.has('package')?'/dashboard/pasang-lowongan':'/dashboard/pembelian';
 return path+search+hash;
}
