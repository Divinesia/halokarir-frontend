import {articlePath} from '../utils/lokerArticlePath.mjs';
import {FileText,ArrowRight} from 'lucide-react';
import {LoadingSkeleton} from '../components/LoadingSkeleton';
import {mediaSrc,cardMediaSrc} from '../utils/lokerMedia';
import {Link} from '../components/LokerPublicNavigation';
import {local} from './LokerPortal';

export function ArticleDate({post,en}) {
 const value=post.publishedAt||post.createdAt,date=new Date(value);
 return value&&!Number.isNaN(date.getTime())?<time dateTime={value}>{date.toLocaleDateString(en?'en-US':'id-ID',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Jakarta'})}</time>:null;
}
export const articleCategory=(post,en)=>post.blogCategory?local(post.blogCategory,'name',en):local(post,'category',en);

export function NewsCard({post,en,lead=false}) {
 const title=local(post,'title',en),category=articleCategory(post,en),excerpt=local(post,'excerpt',en);
 return <article className={'hk-ed-card'+(lead?' hk-ed-lead':'')}>
  <Link to={articlePath(post)} className="hk-ed-image" aria-label={(en?'Read article: ':'Baca artikel: ')+title}>{post.coverImage?<img src={lead?mediaSrc(post.coverImage):cardMediaSrc(post.coverImage)} alt="" loading={lead?'eager':'lazy'} fetchPriority={lead?'high':'auto'} decoding="async"/>:<div className="hk-ed-no-image"><FileText size={32} strokeWidth={1.4}/><span>{en?'Career & workplace':'Karier & dunia kerja'}</span></div>}</Link>
  <div className="hk-ed-card-copy"><div className="hk-ed-meta">{category&&<span className="hk-ed-category">{category}</span>}<ArticleDate post={post} en={en}/></div><h3><Link to={articlePath(post)}>{title}</Link></h3>{excerpt&&<p>{excerpt}</p>}<Link className="hk-ed-read" to={articlePath(post)} aria-label={(en?'Read article: ':'Baca artikel: ')+title}>{en?'Read article':'Baca artikel'} <ArrowRight size={16} aria-hidden="true"/></Link></div>
 </article>;
}
export function EditorialSkeleton({count=4}){return <div className="hk-ed-grid" aria-busy="true"><LoadingSkeleton kind="cards" count={count} className="hk-ed-skeleton"/></div>}
