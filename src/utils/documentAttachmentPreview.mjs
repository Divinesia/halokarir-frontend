// Same natural-size convention as lokerDocumentPdf.js: 96px/in to 72pt/in.
export const A4_WIDTH_PT=595.28;
export const A4_HEIGHT_PT=841.89;
export const attachmentMargin=type=>type==='CV'?42:54;
export function previewAttachmentSize(pixelWidth,pixelHeight,areaWidth,areaHeight,type){
 if(![pixelWidth,pixelHeight,areaWidth,areaHeight].every(v=>Number.isFinite(v)&&v>0))return null;
 const pageScale=areaWidth/(A4_WIDTH_PT-2*attachmentMargin(type));
 const w=pixelWidth*72/96*pageScale,h=pixelHeight*72/96*pageScale;
 const scale=Math.min(1,areaWidth/w,areaHeight/h);
 return {width:w*scale,height:h*scale};
}
export function previewAttachmentIds(data){
 return [...new Set((Array.isArray(data?.attachmentIds)?data.attachmentIds:[]).filter(id=>Number.isSafeInteger(id)&&id>0))].slice(0,12);
}
