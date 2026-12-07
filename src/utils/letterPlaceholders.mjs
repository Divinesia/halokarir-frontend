// Same fields and token syntax as the server's letter READY check.
export const placeholderFields = [
 ['recipient','Kepada / nama penerima','Recipient',1],
 ['recipientPosition','Jabatan penerima','Recipient position',1],
 ['company','Perusahaan / instansi','Company / institution',1],
 ['companyAddress','Alamat perusahaan','Company address',1],
 ['subject','Perihal / subjek email','Subject',2],
 ['body','Isi surat','Letter body',2],
 ['closing','Salam penutup','Closing',3],
 ['approvalName','Nama atasan yang menyetujui','Approver name',3],
 ['approvalPosition','Jabatan atasan','Approver position',3],
];
export function placeholderParts(value){
 const text=typeof value==='string'?value:'';
 const parts=[];let cursor=0;
 for(const match of text.matchAll(/\[\[[^\]]+\]\]/g)){
  if(match.index>cursor)parts.push({text:text.slice(cursor,match.index),placeholder:false});
  parts.push({text:match[0],placeholder:true,start:match.index,end:match.index+match[0].length,line:text.slice(0,match.index).split('\n').length});
  cursor=match.index+match[0].length;
 }
 if(cursor<text.length)parts.push({text:text.slice(cursor),placeholder:false});
 return parts;
}
export function letterPlaceholderIssues(doc,en=false){
 if(!doc||doc.type==='CV')return [];
 return placeholderFields.flatMap(([field,id,eng,step])=>placeholderParts(doc.data?.[field]).filter(p=>p.placeholder).map(p=>({...p,field,label:en?eng:id,step})));
}
