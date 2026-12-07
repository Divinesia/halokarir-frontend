import {safeRichUrl} from './lokerRichText.mjs';

// Do not accept custom browsing contexts or rel=opener. Preserve useful SEO
// relations and ensure that a new tab cannot access window.opener.
export const LINK_REL_OPTIONS = ['nofollow','sponsored','ugc','noopener','noreferrer','external','author','help','license','next','prev','search','tag','bookmark','alternate'];
export function normalizeLinkAttributes(input={}) {
  const href=safeRichUrl(input.href);
  if(!href || href.length>2048)return null;
  const target=input.target==='_blank'?'_blank':'_self';
  const rel=new Set(String(input.rel??'').toLowerCase().split(/\s+/).filter(x=>LINK_REL_OPTIONS.includes(x)));
  if(target==='_blank'){rel.add('noopener');rel.add('noreferrer');}
  const title=String(input.title??'').trim().slice(0,512);
  return {href,target,rel:[...rel].join(' ')||null,title:title||null};
}
export function sanitizeRichLinks(root) {
  for(const a of root.querySelectorAll('a')){
    const attrs=normalizeLinkAttributes({href:a.getAttribute('href'),target:a.getAttribute('target'),rel:a.getAttribute('rel'),title:a.getAttribute('title')});
    if(!attrs){for(const key of ['href','target','rel'])a.removeAttribute(key);continue;}
    for(const [key,value] of Object.entries(attrs)){if(value===null)a.removeAttribute(key);else a.setAttribute(key,value);}
  }
  return root;
}
export const TABLE_LIMITS={rows:20,cols:10,cells:200};
export function normalizeTableOptions(input={}){
  const rows=Number(input.rows),cols=Number(input.cols);
  if(!Number.isInteger(rows)||!Number.isInteger(cols)||rows<1||cols<1||rows>TABLE_LIMITS.rows||cols>TABLE_LIMITS.cols||rows*cols>TABLE_LIMITS.cells)return null;
  return {rows,cols,withHeaderRow:input.withHeaderRow===true};
}
