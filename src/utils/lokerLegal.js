import DOMPurify from 'dompurify';
import {sanitizeRichLinks} from './lokerEditorOptions.mjs';
// Older policy settings contain plain text. Preserve their literal characters and line breaks.
export const isLegalHtml = value => /^\s*<(?:p|h[1-6]|ul|ol|blockquote|figure|table|div)\b/i.test(String(value || ''));
const escape = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export function legalHtml(value) {
 const source = String(value || '').trim();
 if (!source) return '';
 const html = isLegalHtml(source) ? source : '<p>'+escape(source).replace(/\r\n?/g,'\n').replace(/\n{2,}/g,'</p><p>').replace(/\n/g,'<br>')+'</p>';
 const fragment = DOMPurify.sanitize(html, {ALLOWED_TAGS:['p','br','h1','h2','h3','h4','h5','h6','strong','b','em','i','u','s','a','ul','ol','li','blockquote','figure','figcaption','table','thead','tbody','tr','th','td','caption','hr'],ALLOWED_ATTR:['href','title','target','rel','colspan','rowspan','scope','dir'],ALLOW_DATA_ATTR:false,ALLOW_ARIA_ATTR:false,RETURN_DOM_FRAGMENT:true});
 sanitizeRichLinks(fragment);
 // CKEditor tables use figure.table; restore only this fixed class.
 for(const figure of fragment.querySelectorAll('figure')) if(figure.querySelector('table')) figure.className='table';
 for(const node of fragment.querySelectorAll('p,h1,h2,h3,h4,h5,h6,ul,ol,li,blockquote'))if(!['auto','ltr','rtl'].includes(node.getAttribute('dir')))node.setAttribute('dir','auto');
 const host=document.createElement('div');host.append(fragment);return host.innerHTML;
}
