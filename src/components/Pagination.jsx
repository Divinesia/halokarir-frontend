import {ChevronLeft,ChevronRight} from 'lucide-react';
import {useLocation} from 'react-router-dom';
import {Link} from './LokerPublicNavigation';
import {schedulePageScroll} from '../utils/pageScroll';
import '../styles/HaloPagination.css';
export function pageNumbers(page,pages){
 const values=[...new Set([1,page-1,page,page+1,pages].filter(n=>n>=1&&n<=pages))].sort((a,b)=>a-b);
 return values.flatMap((n,i)=>i&&n-values[i-1]>1?[`gap-${n}`,n]:[n]);
}
export function Pagination({page=1,pages=1,en=false,onChange,params,pathname,disabled=false,summary}){
 pages=Math.max(1,Number.isFinite(Number(pages))?Math.floor(Number(pages)):1);page=Math.max(1,Math.min(pages,Number.isFinite(Number(page))?Math.floor(Number(page)):1));
 const label=n=>en?`Page ${n}`:`Halaman ${n}`;
 const render=(n,content,key,off=false,current=false,title=label(n),extra='')=>{
  const cls='hk-page-control '+extra;
  if(current)return <span key={key} className={cls} aria-current="page" aria-label={title} title={title}>{content}</span>;
  if(off||disabled)return <button key={key} type="button" className={cls} disabled aria-label={title} title={title}>{content}</button>;
  if(params&&pathname){const q=new URLSearchParams(params);n===1?q.delete('page'):q.set('page',String(n));return <Link key={key} className={cls} to={pathname+(q.size?'?'+q.toString():'')} aria-label={title} title={title}>{content}</Link>;}
  return <button key={key} type="button" className={cls} aria-label={title} title={title} onClick={e=>{const inDialog=!!e.currentTarget.closest('[role="dialog"],dialog');onChange?.(n);if(!inDialog)schedulePageScroll();}}>{content}</button>;
 };
 if(pages<=1&&!summary)return null;
 return <nav className="hk-pagination" aria-label={en?'Pagination':'Navigasi halaman'}>{summary&&<span className="hk-page-summary">{summary}</span>}{pages>1&&<div className="hk-page-nav">{render(page-1,<ChevronLeft size={18} aria-hidden="true"/>,'prev',page<=1,false,en?'Previous page':'Halaman sebelumnya','hk-page-direction hk-page-prev')}<div className="hk-page-numbers">{pageNumbers(page,pages).map(n=>typeof n==='string'?<span className="hk-page-gap" key={n} aria-hidden="true">…</span>:render(n,n,n,false,n===page))}</div><span className="hk-page-mobile-current" aria-live="polite">{page} / {pages}</span>{render(page+1,<ChevronRight size={18} aria-hidden="true"/>,'next',page>=pages,false,en?'Next page':'Halaman berikutnya','hk-page-direction hk-page-next')}</div>}</nav>;
}
export function UrlPagination(props){const {pathname}=useLocation();return <Pagination {...props} pathname={pathname}/>;}
