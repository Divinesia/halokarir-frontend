import {sharingUrl} from './brandPresentation.mjs';
// No provider scripts, tracking pixels or requests until a reader clicks a link.
export function articleShareLinks(path, origin, title='') {
 const url=sharingUrl(path,origin);if(!url)return {url:'',links:[]};
 const u=encodeURIComponent(url),t=encodeURIComponent(String(title));
 return {url,links:[
  {name:'WhatsApp',href:`https://wa.me/?text=${t}%20${u}`},
  {name:'Facebook',href:`https://www.facebook.com/sharer/sharer.php?u=${u}`},
  {name:'X',href:`https://twitter.com/intent/tweet?text=${t}&url=${u}`},
  {name:'LinkedIn',href:`https://www.linkedin.com/sharing/share-offsite/?url=${u}`},
  {name:'Telegram',href:`https://t.me/share/url?url=${u}&text=${t}`}
 ]};
}
