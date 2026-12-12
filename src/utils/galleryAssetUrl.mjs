// Gallery responses contain an owner-scoped, validated physical path as id.
// Use that path, not a legacy absolute URL tied to another portal origin.
const galleryPath=/^\/uploads\/(?:users\/[1-9]\d*\/[A-Za-z0-9_-][A-Za-z0-9._-]*|u[1-9]\d*-[A-Za-z0-9_-][A-Za-z0-9._-]*)\.(?:jpe?g|png|webp|mp3|m4a|wav|ogg|pdf|mp4)$/i;
export function galleryAssetUrl(asset){
 const id=asset?.id;
 return typeof id==='string'&&galleryPath.test(id)?id:'';
}

// Shared by the insert button and quick selection. Never insert from manager or trash.
export function galleryCanInsert(asset,selectKind,trash,kind){
 if(!asset||trash||!selectKind||!galleryAssetUrl(asset))return false;
 if(selectKind==='media')return ['image','document','video','audio'].includes(kind);
 if(selectKind==='file')return ['document','video','audio'].includes(kind);
 return kind===selectKind;
}
