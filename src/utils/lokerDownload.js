import api from '../api/axios';
async function downloadPdf(path,id){let r;try{r=await api.get(path,{responseType:'blob'});}catch(e){if(e.response?.data instanceof Blob){let j;try{j=JSON.parse(await e.response.data.text());}catch{}throw Object.assign(e,{response:{...e.response,data:j||{}}});}throw e;}const blob=r.data;if(!(blob instanceof Blob)||!String(blob.type).includes('application/pdf'))throw Error('Respons unduhan bukan PDF.');const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='dokumen-'+id+'.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}

export const downloadPurchased=id=>downloadPdf("/loker/documents/purchases/"+encodeURIComponent(id)+"/download",id);
export const downloadFree=id=>downloadPdf("/loker/documents/"+encodeURIComponent(id)+"/free-download",id);
