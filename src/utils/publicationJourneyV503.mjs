// Catalog contains only products authorized by the server for this account and portal.
export function publicationCatalog(products, {creditOnly=false, jobId=0}={}) {
 const items=Array.isArray(products)?products:[];
 const credits=items.filter(p=>p?.kind==='PACKAGE');
 const singles=items.filter(p=>p?.kind==='SINGLE');
 return {credits,singles,primary:jobId?singles:creditOnly?credits:items.filter(p=>p?.kind==='PACKAGE'||p?.kind==='SINGLE'),singleFallback:creditOnly&&!jobId&&!credits.length&&singles.length>0};
}
export function packageCatalogState(response){return response?.status==='fulfilled'&&Array.isArray(response.value?.data)?'ready':'error';}
export const approvedJobPath='/dashboard/lowongan?status=AWAITING_PAYMENT';
export function singlePublicationPath(jobs=[]){return jobs.length===1?'/dashboard/pasang-lowongan?job='+jobs[0].id:jobs.length>1?approvedJobPath:'/dashboard/lowongan/baru';}
