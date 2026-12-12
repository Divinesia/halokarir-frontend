import {trackJourneyEvent} from '../utils/marketingTracking';
import '../styles/HaloArticleDetailV18.css';
import {articlePath,articleRequest,articleRedirect} from '../utils/lokerArticlePath.mjs';
import {CareerCallout} from '../components/LokerMarketing';
import LokerAdSense from '../components/LokerAdSense';
import ArticleShare from '../components/ArticleShare';
import {ArrowRight,Calendar,User,Eye} from 'lucide-react';
import {mediaSrc} from '../utils/lokerMedia';
import {useEffect,useMemo,useRef} from 'react';
import {useNavigate,useLocation} from 'react-router-dom';
import {Link,localizedPath} from '../components/LokerPublicNavigation';
import DOMPurify from 'dompurify';
import {safeRichUrl} from '../utils/lokerRichText.mjs';
import {sanitizeRichLinks} from '../utils/lokerEditorOptions.mjs';
import {recordBlogRead} from '../utils/blogReadTracking';
import LokerAdSlot from '../components/LokerAdSlot';
import {Layout,useLang,useData,Status,local,Missing} from './LokerPortal';
import {ArticleDate,articleCategory,NewsCard,EditorialSkeleton} from './LokerEditorialCards';

function articleHtml(value){const root=document.createElement('div');root.append(DOMPurify.sanitize(value||'',{RETURN_DOM_FRAGMENT:true,ADD_ATTR:['data-lb-latex','data-lb-display','dir','target','rel','title']}));sanitizeRichLinks(root);for(const block of root.querySelectorAll('p,h1,h2,h3,h4,h5,h6,ul,ol,li,blockquote'))if(!['ltr','rtl','auto'].includes(block.getAttribute('dir')))block.setAttribute('dir','auto');for(const image of root.querySelectorAll('img')){image.setAttribute('loading','lazy');image.setAttribute('decoding','async');const url=safeRichUrl(image.getAttribute('src'),{media:true});if(!url){image.removeAttribute('src');continue;}const src=mediaSrc(url);if(url.startsWith('/uploads/')||src!==url){image.setAttribute('src',src);image.removeAttribute('srcset');}}for(const link of root.querySelectorAll('a[href]')){const url=safeRichUrl(link.getAttribute('href'));if(url.startsWith('/uploads/'))link.setAttribute('href',mediaSrc(url));}// Old CKEditor posts often have empty top-level spacer paragraphs; the
// editorial stylesheet provides spacing. Keep all text, media and nested HTML.
for(const block of [...root.children]){
 if(!['P','DIV'].includes(block.tagName)||block.textContent.trim()||[...block.attributes].some(attr=>attr.name!=='dir'))continue;
 if([...block.childNodes].every(node=>node.nodeType===3||node.nodeName==='BR'))block.remove();
}
return root.innerHTML;}
// Only download the formula renderer for an article containing saved LaTeX.
function ArticleBody({content}){const html=useMemo(()=>articleHtml(content),[content]);const ref=useRef(null);useEffect(()=>{const root=ref.current;if(!root?.querySelector('span[data-lb-latex]'))return;let alive=true;import('../utils/lokerMathRender').then(m=>{if(alive&&root===ref.current)m.renderArticleMath(root);}).catch(()=>{/* LaTeX remains readable if the chunk cannot load. */});return()=>{alive=false;};},[html]);return <div ref={ref} className="lb-rich lb-article-rich" dangerouslySetInnerHTML={{__html:html}}/>;}
export function ArticleDetail(){
 const location=useLocation(),navigate=useNavigate(),request=articleRequest(location.pathname,location.search),slug=request?.slug,en=useLang(),state=useData(slug?'/blog/'+encodeURIComponent(slug):null),p=state.data?.post;
 useEffect(()=>{if(p){const target=articleRedirect(location.pathname,location.search,p);if(target)navigate(target+location.hash,{replace:true});}},[p,location.pathname,location.search,location.hash,navigate]);
 const tracked=useRef(null);useEffect(()=>{if(p?.slug===slug&&slug&&tracked.current!==slug){tracked.current=slug;trackJourneyEvent('view_article',{source:'article_detail'})}},[p,slug]);
 const category=p?.blogCategory?.slug||'',related=useData(p?'/blog?view=portal&'+new URLSearchParams({limit:6,...(category?{category}:{})}):null);
 const suggestions=(related.data?.posts||[]).filter(item=>item.slug!==slug).slice(0,3);
 useEffect(()=>{if(!p)return;const timer=setTimeout(()=>{if(document.visibilityState==='visible')void recordBlogRead(slug)},8000);return()=>clearTimeout(timer)},[slug,p]);
 if(!request)return <Missing/>;
 const title=p?local(p,'title',en):en?'Article':'Artikel',excerpt=p?local(p,'excerpt',en):'';
 return <Layout title={title} description={p?local(p,'metaDescription',en)||excerpt:undefined} noIndex={!!state.error||!!p?.noIndex}><div className="hk-editorial hk-ed-detail">
  <nav className="hk-ed-crumb" aria-label={en?'Breadcrumb':'Jejak navigasi'}><Link to="/">{en?'Home':'Beranda'}</Link><span aria-hidden="true">/</span><Link to="/artikel">{en?'Articles & News':'Artikel & Berita'}</Link>{p&&<><span aria-hidden="true">/</span><span aria-current="page">{articleCategory(p,en)||(en?'Article':'Artikel')}</span></>}</nav>
  <Status state={state} kind="article"/>{state.error&&<Link className="lb-button lb-outline" to="/artikel">{en?'Back to articles':'Kembali ke artikel'}</Link>}
  {p&&<>
   <article className="hk-ed-story">
    <div className="hk-story-column">
     <header className="hk-ed-story-head">
      {articleCategory(p,en)&&<span className="hk-ed-category">{articleCategory(p,en)}</span>}
      <h1>{title}</h1>
      {excerpt&&<p className="hk-ed-deck">{excerpt}</p>}
      {en&&!(p.titleEn&&p.contentEn)&&<p className="lb-muted" lang="id">Terjemahan lengkap belum tersedia.</p>}
      <div className="hk-ed-byline">
       <div className="hk-story-meta">
        {p.author?.namaLengkap&&<span className="hk-story-meta-item hk-story-author"><User size={16} aria-hidden="true"/><strong>{p.author.namaLengkap}</strong></span>}
        {(p.publishedAt||p.createdAt)&&<span className="hk-story-meta-item"><Calendar size={16} aria-hidden="true"/><ArticleDate post={p} en={en}/></span>}
        {p.viewCount!=null&&Number.isFinite(Number(p.viewCount))&&Number(p.viewCount)>=0&&<span className="hk-story-meta-item"><Eye size={16} aria-hidden="true"/><span>{Number(p.viewCount).toLocaleString(en?'en-US':'id-ID')} {en?'reads':'dibaca'}</span></span>}
       </div>
       <ArticleShare key={p.slug+(en?'en':'id')} en={en} path={localizedPath(articlePath(p),en?'en':'id')} title={title}/>
      </div>
     </header>
     {p.coverImage&&<figure className="hk-ed-cover">
      <img loading="eager" fetchPriority="high" decoding="async" src={mediaSrc(p.coverImage)} alt={local(p,'coverImageAlt',en)||title}/>
      {local(p,'coverImageCaption',en)&&<figcaption>{local(p,'coverImageCaption',en)}</figcaption>}
     </figure>}
     <div className="hk-ed-body">
      <LokerAdSlot placement="ARTICLE_DETAIL"/>
      <ArticleBody content={local(p,'content',en)}/>
      <div className="hk-ed-share-end"><ArticleShare key={p.slug+'-bottom-'+(en?'en':'id')} en={en} path={localizedPath(articlePath(p),en?'en':'id')} title={title} position="bottom"/></div>
      {!p.noIndex&&<LokerAdSense key={p.slug} placement="article"/>}
      <div className="hk-ed-story-end"><Link to="/artikel" className="hk-ed-read">{en?'← All articles':'← Semua artikel'}</Link></div>
     </div>
    </div>
   </article>
  {(related.loading||suggestions.length>0)&&<section className="hk-ed-related"><div className="hk-ed-section-head"><h2>{en?'More articles':'Baca juga'}</h2><Link to="/artikel" className="hk-ed-read">{en?'All articles':'Semua artikel'} <ArrowRight size={16}/></Link></div>{related.loading?<EditorialSkeleton count={3}/>:<div className="hk-ed-grid">{suggestions.map(post=><NewsCard key={post.id} post={post} en={en}/>)}</div>}</section>}
  <CareerCallout en={en}/></>}
 </div></Layout>;
}
