// Only shared public raster paths can be rebased. Never rewrite external media,
// signed URLs, private files, audio/video, PDFs or arbitrary paths.
const shared=/^\/uploads\/(?:users\/[1-9]\d*\/[A-Za-z0-9_-][A-Za-z0-9._-]*|u[1-9]\d*-[A-Za-z0-9_-][A-Za-z0-9._-]*|legacy-article-covers\/[A-Za-z0-9_-]+|loker-job-media\/[a-f0-9]{32})\.(?:png|jpe?g|webp|gif)$/i;
export function publicMediaPath(value,origins=[]){
 if(typeof value!=='string'||!value)return value;
 if(value.startsWith('/uploads/'))return value;
 try{const u=new URL(value);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.search||u.hash||!origins.includes(u.origin)||!shared.test(u.pathname)||u.pathname.includes('..'))return value;return u.pathname;}catch{return value;}
}
