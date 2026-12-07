import {articlePath} from '../utils/lokerArticlePath.mjs';
import '../styles/ProfessionalPages.css';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import DOMPurify from 'dompurify';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  FileText,
  Eye,
  Hash,
  Link2,
  MessageCircle,
  Search,
  Share2,
  Tag,
  User,
} from 'lucide-react';
import Swal from 'sweetalert2';
import api from '../api/axios';
import { recordBlogRead } from '../utils/blogReadTracking';
import { useAppStore } from '../store/appStore';
import { StoreFooter, StoreNavbar } from '../components/StoreChrome';

const SITE_URL = String(
  import.meta.env.VITE_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '')
).replace(/\/$/, '');
const DEFAULT_OG = `${SITE_URL}/og-thumbnail.png`;

const clean = (value) => String(value || '').replace(/\s+/g, ' ').trim();
const firstNonEmpty = (...values) => values.map((value) => clean(value)).find(Boolean) || '';
const firstRawNonEmpty = (...values) => {
  for (const value of values) {
    if (value === null || value === undefined) continue;
    if (String(value).trim()) return String(value);
  }
  return '';
};

// CKEditor Classic stores safe, editable audio hyperlinks. Convert only audio
// file links to native accessible players on the public article page. Do not
// permit arbitrary HTML snippets/iframes from article content.
const renderArticleMedia = (raw) => {
  const safe = DOMPurify.sanitize(raw || '');
  if (typeof DOMParser === 'undefined') return safe;
  const doc = new DOMParser().parseFromString(safe, 'text/html');
  doc.querySelectorAll('a[href]').forEach(anchor => {
    try {
      const source = new URL(anchor.getAttribute('href'), window.location.origin);
      if (!['https:', 'http:'].includes(source.protocol) || !/\.(mp3|m4a|ogg|wav)$/i.test(source.pathname)) return;
      const wrapper = doc.createElement('span');
      wrapper.className = 'pm-blog-audio-player';
      wrapper.style.display = 'block';
      wrapper.style.maxWidth = '100%';
      wrapper.style.margin = '16px 0';
      const title = doc.createElement('strong');
      title.textContent = anchor.textContent?.trim() || 'Audio';
      title.style.display = 'block';
      title.style.marginBottom = '8px';
      const player = doc.createElement('audio');
      player.controls = true;
      player.preload = 'none';
      player.src = source.href;
      player.style.display = 'block';
      player.style.width = '100%';
      wrapper.append(title, player);
      anchor.replaceWith(wrapper);
    } catch (_) { /* retain normal link if URL is malformed */ }
  });
  return DOMPurify.sanitize(doc.body.innerHTML, { ADD_TAGS: ['audio'], ADD_ATTR: ['controls', 'preload'] });
};

const extractText = (html) => {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') return String(html).replace(/<[^>]*>/g, ' ');
  const doc = new DOMParser().parseFromString(String(html), 'text/html');
  return doc.body.textContent || '';
};

const localized = (row, lang, idKey, enKey) => (
  lang === 'en'
    ? firstNonEmpty(row?.[enKey], row?.[idKey])
    : firstNonEmpty(row?.[idKey], row?.[enKey])
);
const localizedRaw = (row, lang, idKey, enKey) => (
  lang === 'en'
    ? firstRawNonEmpty(row?.[enKey], row?.[idKey])
    : firstRawNonEmpty(row?.[idKey], row?.[enKey])
);
const categoryName = (category, lang) => (
  lang === 'en'
    ? firstNonEmpty(category?.nameEn, category?.name)
    : firstNonEmpty(category?.name, category?.nameEn)
);
const postCategoryName = (post, lang) => categoryName(post?.blogCategory, lang) || localized(post, lang, 'category', 'categoryEn');
const postTitle = (post, lang) => localized(post, lang, 'title', 'titleEn');
const postExcerpt = (post, lang) => localized(post, lang, 'excerpt', 'excerptEn');

const absoluteUrl = (value) => {
  if (!value) return '';
  try { return new URL(value, SITE_URL).href; } catch { return value; }
};

const arrayValue = (value) => {
  if (Array.isArray(value)) return value.map((item) => clean(item)).filter(Boolean);
  if (typeof value !== 'string' || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.map((item) => clean(item)).filter(Boolean);
  } catch {
    // Legacy CSV fallback.
  }
  return value.split(',').map((item) => clean(item)).filter(Boolean);
};

const localizedTags = (post, lang) => {
  const primary = lang === 'en' ? arrayValue(post?.tagsEn) : arrayValue(post?.tags);
  const fallback = lang === 'en' ? arrayValue(post?.tags) : arrayValue(post?.tagsEn);
  return primary.length ? primary : fallback;
};

const formatDate = (value, lang) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
};

const dateValue = (post) => new Date(post?.publishedAt || post?.createdAt || 0).getTime() || 0;
const newest = (rows) => [...rows].sort((a, b) => dateValue(b) - dateValue(a));

const makeBlogUrl = ({ category = '', tag = '', q = '' } = {}) => {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (tag) params.set('tag', tag);
  if (q) params.set('q', q);
  const query = params.toString();
  return query ? `/blog?${query}` : '/blog';
};

function MiniPost({ post, lang, textMuted }) {
  return (
    <Link to={articlePath(post)} className="group flex gap-3">
      <div className="w-20 h-16 shrink-0 rounded-xl overflow-hidden bg-cyan-500/10">
        {post.coverImage ? <img src={post.coverImage} alt="" loading="lazy" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><FileText size={20} className="text-cyan-500/40" /></div>}
      </div>
      <div className="min-w-0">
        <p className="font-black text-sm leading-snug line-clamp-2 group-hover:text-cyan-500 transition-colors">{postTitle(post, lang)}</p>
        <p className={`mt-1 text-[10px] font-bold ${textMuted}`}>{formatDate(post.publishedAt || post.createdAt, lang)}</p>
      </div>
    </Link>
  );
}

export default function BlogDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { theme, lang } = useAppStore();
  const [post, setPost] = useState(null);
  const [allPosts, setAllPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [searchInput, setSearchInput] = useState('');

  const t = useMemo(() => ({
    back: lang === 'id' ? 'Kembali ke Blog' : 'Back to Blog',
    notFound: lang === 'id' ? 'Artikel tidak ditemukan.' : 'Article not found.',
    share: lang === 'id' ? 'Bagikan artikel' : 'Share article',
    copied: lang === 'id' ? 'Tautan disalin' : 'Link copied',
    published: lang === 'id' ? 'Dipublikasikan' : 'Published',
    updated: lang === 'id' ? 'Diperbarui' : 'Updated',
    loading: lang === 'id' ? 'Memuat Artikel' : 'Loading Article',
    latest: lang === 'id' ? 'Artikel Terbaru' : 'Latest Articles',
    related: lang === 'id' ? 'Baca Selanjutnya' : 'Read Next',
    relatedSub: lang === 'id' ? 'Artikel lain yang mungkin relevan untuk Anda.' : 'More articles you may find useful.',
    topics: lang === 'id' ? 'Topik Artikel' : 'Article Topics',
    category: lang === 'id' ? 'Kategori' : 'Category',
    search: lang === 'id' ? 'Cari artikel' : 'Search articles',
    searchPlaceholder: lang === 'id' ? 'Cari artikel...' : 'Search articles...',
    more: lang === 'id' ? 'Baca Artikel' : 'Read Article',
  }), [lang]);

  const bgMain = theme === 'dark' ? 'bg-[#07111f] text-white' : 'bg-slate-50 text-gray-900';
  const card = theme === 'dark' ? 'bg-[#0d1a2b] border-[#34363d]' : 'bg-white border-gray-200';
  const textMuted = theme === 'dark' ? 'text-gray-400' : 'text-gray-500';
  const inputClass = theme === 'dark'
    ? 'bg-[#07111f] border-[#34363d] text-white placeholder:text-gray-600'
    : 'bg-white border-gray-200 text-gray-900 placeholder:text-gray-400';

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);

    Promise.allSettled([
      api.get(`/blog/${encodeURIComponent(slug)}`),
      api.get('/blog'),
    ]).then(([articleResult, listResult]) => {
      if (!active) return;
      if (articleResult.status === 'fulfilled') {
        const next = articleResult.value.data?.post || null;
        setPost(next);
        setNotFound(!next);
      } else {
        console.error(articleResult.reason);
        setPost(null);
        setNotFound(true);
      }
      if (listResult.status === 'fulfilled') {
        setAllPosts(Array.isArray(listResult.value.data?.posts) ? listResult.value.data.posts : []);
      } else {
        console.error(listResult.reason);
        setAllPosts([]);
      }
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => { active = false; };
  }, [slug]);

  useEffect(() => { window.scrollTo(0, 0); }, [slug]);

  // Count a read after 7 seconds of *visible* article time, pausing on hidden tabs.
  // Avoid counting just a link preview, prefetch, immediate exit, or repeated refresh.
  useEffect(() => {
    if (!post?.slug || post.slug !== slug || loading || notFound) return undefined;
    let remaining = 7000;
    let started = 0;
    let timeoutId = null;
    let disposed = false;
    let submitted = false;
    const pause = () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
        remaining = Math.max(0, remaining - (Date.now() - started));
      }
    };
    const start = () => {
      if (submitted || disposed || document.visibilityState !== 'visible' || timeoutId !== null) return;
      started = Date.now();
      timeoutId = window.setTimeout(async () => {
        timeoutId = null;
        submitted = true;
        const count = await recordBlogRead(post.slug);
        if (!disposed && count !== null) {
          setPost((current) => current?.slug === post.slug ? { ...current, viewCount: count } : current);
        }
      }, remaining);
    };
    const onVisibility = () => { if (document.visibilityState === 'visible') start(); else pause(); };
    document.addEventListener('visibilitychange', onVisibility);
    start();
    return () => { disposed = true; pause(); document.removeEventListener('visibilitychange', onVisibility); };
  }, [post?.slug, slug, loading, notFound]);


  const title = localized(post, lang, 'title', 'titleEn');
  const excerpt = localized(post, lang, 'excerpt', 'excerptEn');
  const content = localizedRaw(post, lang, 'content', 'contentEn');
  const category = postCategoryName(post, lang);
  const categorySlug = clean(post?.blogCategory?.slug);
  const seoTitle = localized(post, lang, 'seoTitle', 'seoTitleEn');
  const metaDescription = localized(post, lang, 'metaDescription', 'metaDescriptionEn');
  const coverImageAlt = localized(post, lang, 'coverImageAlt', 'coverImageAltEn') || title;
  const coverImageCaption = localized(post, lang, 'coverImageCaption', 'coverImageCaptionEn');
  const tags = localizedTags(post, lang);

  const publishedAt = post?.publishedAt || post?.createdAt;
  const updatedAt = post?.updatedAt || publishedAt;
  const publishedDate = formatDate(publishedAt, lang);
  const updatedDate = formatDate(updatedAt, lang);

  const latestPosts = useMemo(
    () => newest(allPosts.filter((item) => item.slug !== post?.slug)).slice(0, 5),
    [allPosts, post?.slug]
  );

  const relatedPosts = useMemo(() => {
    if (!post) return [];
    const currentTags = new Set(tags.map((tag) => tag.toLowerCase()));
    const rows = allPosts.filter((item) => item.slug !== post.slug).map((item) => {
      let score = 0;
      if (categorySlug && clean(item?.blogCategory?.slug) === categorySlug) score += 10;
      const otherTags = localizedTags(item, lang).map((tag) => tag.toLowerCase());
      score += otherTags.filter((tag) => currentTags.has(tag)).length * 3;
      return { item, score };
    });
    return rows
      .sort((a, b) => b.score - a.score || dateValue(b.item) - dateValue(a.item))
      .slice(0, 3)
      .map((row) => row.item);
  }, [allPosts, post, categorySlug, tags, lang]);

  const canonicalUrl = absoluteUrl(post?.canonicalUrl) || `${SITE_URL}/blog/${post?.slug || slug}`;
  const metaTitle = post ? (seoTitle || `${title} | LokerBumiayu`) : 'Blog | LokerBumiayu';
  const fallbackDescription = excerpt || clean(extractText(content)).slice(0, 160);
  const metaDesc = metaDescription || fallbackDescription || t.notFound;
  const socialImage = absoluteUrl(post?.ogImage || post?.coverImage) || DEFAULT_OG;

  const schema = post ? {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${canonicalUrl}#article`,
        headline: title,
        name: title,
        description: metaDesc,
        image: [socialImage],
        datePublished: publishedAt,
        dateModified: updatedAt,
        inLanguage: lang === 'en' ? 'en' : 'id-ID',
        mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
        author: { '@type': 'Person', name: post.author?.namaLengkap || 'LokerBumiayu' },
        publisher: { '@type': 'Organization', name: 'LokerBumiayu', url: SITE_URL },
        articleSection: category || undefined,
        keywords: tags.length ? tags.join(', ') : undefined,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blog` },
          ...(category && categorySlug ? [{ '@type': 'ListItem', position: 3, name: category, item: `${SITE_URL}${makeBlogUrl({ category: categorySlug })}` }] : []),
          { '@type': 'ListItem', position: category && categorySlug ? 4 : 3, name: title, item: canonicalUrl },
        ],
      },
    ],
  } : null;

  const share = async (platform) => {
    const shareTitle = title || 'LokerBumiayu';
    if (platform === 'native' && navigator.share) {
      try { await navigator.share({ title: shareTitle, url: canonicalUrl }); } catch { /* user canceled */ }
      return;
    }
    if (platform === 'whatsapp') {
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareTitle} ${canonicalUrl}`)}`, '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      await navigator.clipboard.writeText(canonicalUrl);
      Swal.fire({
        toast: true,
        position: 'bottom-end',
        timer: 1700,
        showConfirmButton: false,
        icon: 'success',
        title: t.copied,
        background: theme === 'dark' ? '#1f2937' : '#fff',
        color: theme === 'dark' ? '#fff' : '#111827',
      });
    } catch {
      // Clipboard may be blocked by browser policy.
    }
  };

  const submitSearch = (event) => {
    event.preventDefault();
    const q = clean(searchInput);
    navigate(makeBlogUrl({ q }));
  };

  return (
    <div data-pm-page="blog-detail" data-pm-theme={theme} className={`h-[100dvh] w-full overflow-y-auto overflow-x-hidden overscroll-y-contain touch-pan-y font-sans ${bgMain}`}>
      {!loading && (
        <Helmet>
          {notFound || !post ? (
            <>
              <title>{t.notFound} | LokerBumiayu</title>
              <meta name="robots" content="noindex,nofollow" />
            </>
          ) : (
            <>
              <title>{metaTitle}</title>
              <meta name="description" content={metaDesc} />
              <meta name="robots" content={post.noIndex ? 'noindex,follow' : 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1'} />
              {tags.length > 0 && <meta name="keywords" content={tags.join(', ')} />}
              <meta name="author" content={post.author?.namaLengkap || 'LokerBumiayu'} />
              <link rel="canonical" href={canonicalUrl} />
              <meta property="og:type" content="article" />
              <meta property="og:site_name" content="LokerBumiayu" />
              <meta property="og:locale" content={lang === 'en' ? 'en_US' : 'id_ID'} />
              <meta property="og:title" content={metaTitle} />
              <meta property="og:description" content={metaDesc} />
              <meta property="og:url" content={canonicalUrl} />
              <meta property="og:image" content={socialImage} />
              {/^https:\/\//i.test(socialImage) && <meta property="og:image:secure_url" content={socialImage} />}
              <meta property="og:image:alt" content={coverImageAlt || title} />
              {publishedAt && <meta property="article:published_time" content={new Date(publishedAt).toISOString()} />}
              {updatedAt && <meta property="article:modified_time" content={new Date(updatedAt).toISOString()} />}
              {post.author?.namaLengkap && <meta property="article:author" content={post.author.namaLengkap} />}
              {category && <meta property="article:section" content={category} />}
              {tags.map((tag) => <meta key={tag} property="article:tag" content={tag} />)}
              <meta name="twitter:card" content="summary_large_image" />
              <meta name="twitter:title" content={metaTitle} />
              <meta name="twitter:description" content={metaDesc} />
              <meta name="twitter:image" content={socialImage} />
              <meta name="twitter:image:alt" content={coverImageAlt || title} />
              {schema && <script type="application/ld+json">{JSON.stringify(schema)}</script>}
            </>
          )}
        </Helmet>
      )}

      <StoreNavbar active="blog" />

      <main className="px-4 sm:px-6 py-8 sm:py-12 lg:py-14">
        <div className="max-w-6xl mx-auto">
          <nav className={`mb-7 flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold ${textMuted}`} aria-label="Breadcrumb">
            <Link to="/artikel" className="hover:text-cyan-500 transition-colors">Blog</Link>
            {category && categorySlug && <><span>/</span><Link to={makeBlogUrl({ category: categorySlug })} className="hover:text-cyan-500 transition-colors">{category}</Link></>}
            {post && <><span>/</span><span className="max-w-[260px] truncate">{title}</span></>}
          </nav>

          {loading ? (
            <div className="space-y-5">
              <div className={`h-10 rounded-xl animate-pulse ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-200'}`} />
              <div className={`aspect-[16/8] rounded-[30px] animate-pulse ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-200'}`} />
              <div className="grid lg:grid-cols-[minmax(0,1fr)_300px] gap-8"><div className={`h-96 rounded-[30px] animate-pulse ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-200'}`} /><div className={`h-80 rounded-[30px] animate-pulse ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-200'}`} /></div>
            </div>
          ) : notFound || !post ? (
            <div className={`rounded-[30px] border p-10 text-center ${card}`}>
              <FileText size={44} className="mx-auto text-cyan-500/50 mb-4" />
              <h1 className="text-2xl font-black">{t.notFound}</h1>
              <Link to="/artikel" className="mt-6 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-cyan-500 text-gray-950 font-black"><ArrowLeft size={16} />{t.back}</Link>
            </div>
          ) : (
            <>
              <article>
                <header data-pm-region="article-header" className="w-full text-left">
                  {category && (
                    categorySlug ? (
                      <Link to={makeBlogUrl({ category: categorySlug })} className="inline-flex px-3 py-1.5 rounded-full bg-cyan-500/10 text-cyan-500 border border-cyan-500/20 text-[10px] font-black uppercase tracking-[0.14em] mb-4 hover:bg-cyan-500 hover:text-slate-950 transition-colors">{category}</Link>
                    ) : (
                      <span className="inline-flex px-3 py-1.5 rounded-full bg-cyan-500/10 text-cyan-500 border border-cyan-500/20 text-[10px] font-black uppercase tracking-[0.14em] mb-4">{category}</span>
                    )
                  )}
                  <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[56px] font-black tracking-tight leading-[1.08]">{title}</h1>
                  {excerpt && <p className={`mt-5 text-base sm:text-lg leading-relaxed w-full ${textMuted}`}>{excerpt}</p>}
                  <div className={`mt-6 flex flex-wrap justify-start gap-x-4 gap-y-2 text-xs sm:text-sm font-bold ${textMuted}`}>
                    {publishedDate && <span className="inline-flex items-center gap-1.5"><Calendar size={15} />{publishedDate}</span>}
                    {post.author?.namaLengkap && <span className="inline-flex items-center gap-1.5"><User size={15} />{post.author.namaLengkap}</span>}
                    <span className="inline-flex items-center gap-1.5"><Eye size={15} />{Number(post.viewCount || 0).toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')} {lang === 'id' ? 'kali dibaca' : 'reads'}</span>
                    {updatedDate && updatedDate !== publishedDate && <span>{t.updated} {updatedDate}</span>}
                  </div>
                </header>

                {post.coverImage && (
                  <figure data-pm-region="article-cover" className="mt-9 sm:mt-11 w-full">
                    <div className="overflow-hidden rounded-[28px] sm:rounded-[34px] border border-black/5 dark:border-white/10 shadow-xl">
                      <img src={post.coverImage} alt={coverImageAlt} className="w-full max-h-[620px] object-cover" />
                    </div>
                    {coverImageCaption && <figcaption className={`mt-3 text-center text-xs leading-relaxed ${textMuted}`}>{coverImageCaption}</figcaption>}
                  </figure>
                )}

                <div className="mt-9 sm:mt-11 grid lg:grid-cols-[minmax(0,1fr)_300px] gap-7 lg:gap-9 items-start">
                  <div className="min-w-0">
                    <div className={`rounded-[28px] border p-6 sm:p-9 lg:p-11 ${card}`}>
                      <div data-pm-region="article-body" className="prose prose-slate dark:prose-invert max-w-none prose-headings:font-black prose-headings:tracking-tight prose-a:text-cyan-500 prose-a:no-underline hover:prose-a:underline prose-img:rounded-2xl" dangerouslySetInnerHTML={{ __html: renderArticleMedia(content) }} />
                    </div>

                    {tags.length > 0 && (
                      <section className="mt-5">
                        <div className={`flex items-center gap-2 text-xs font-black uppercase tracking-[0.14em] ${textMuted}`}><Hash size={14} />{t.topics}</div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {tags.map((tag) => (
                            <Link key={tag} to={makeBlogUrl({ tag })} className="px-3 py-1.5 rounded-full text-xs font-bold bg-cyan-500/10 text-cyan-500 hover:bg-cyan-500 hover:text-slate-950 transition-colors">#{tag}</Link>
                          ))}
                        </div>
                      </section>
                    )}

                    <div className={`mt-6 rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${card}`}>
                      <div>
                        <p className="font-black">{t.share}</p>
                        <p className={`text-xs mt-1 ${textMuted}`}>{t.published} {publishedDate}</p>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => share('native')} aria-label={t.share} className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center hover:bg-cyan-500 hover:text-slate-950 transition-colors"><Share2 size={17} /></button>
                        <button type="button" onClick={() => share('whatsapp')} aria-label="WhatsApp" className="w-10 h-10 rounded-xl bg-green-500/10 text-green-500 flex items-center justify-center hover:bg-green-500 hover:text-slate-950 transition-colors"><MessageCircle size={17} /></button>
                        <button type="button" onClick={() => share('copy')} aria-label={t.copied} className={`w-10 h-10 rounded-xl flex items-center justify-center ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-100'} hover:text-cyan-500 transition-colors`}><Link2 size={17} /></button>
                      </div>
                    </div>
                  </div>

                  <aside className="space-y-5 lg:sticky lg:top-24">
                    <form onSubmit={submitSearch} className={`rounded-3xl border p-5 ${card}`}>
                      <label htmlFor="detail-blog-search" className="font-black text-sm">{t.search}</label>
                      <div className="relative mt-3">
                        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input id="detail-blog-search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder={t.searchPlaceholder} className={`w-full h-11 rounded-xl border pl-10 pr-3 text-sm outline-none focus:border-cyan-500 ${inputClass}`} />
                      </div>
                    </form>

                    {category && categorySlug && (
                      <section className={`rounded-3xl border p-5 ${card}`}>
                        <div className="flex items-center gap-2"><Tag size={16} className="text-cyan-500" /><h2 className="font-black text-sm">{t.category}</h2></div>
                        <Link to={makeBlogUrl({ category: categorySlug })} className="mt-3 inline-flex items-center gap-2 text-sm font-black text-cyan-500 hover:underline">{category}<ArrowRight size={14} /></Link>
                        {post.blogCategory && localized(post.blogCategory, lang, 'description', 'descriptionEn') && <p className={`mt-2 text-xs leading-relaxed ${textMuted}`}>{localized(post.blogCategory, lang, 'description', 'descriptionEn')}</p>}
                      </section>
                    )}

                    {latestPosts.length > 0 && (
                      <section className={`rounded-3xl border p-5 ${card}`}>
                        <div className="flex items-center gap-2 mb-4"><FileText size={16} className="text-cyan-500" /><h2 className="font-black text-sm">{t.latest}</h2></div>
                        <div className="space-y-4">{latestPosts.map((item) => <MiniPost key={item.id || item.slug} post={item} lang={lang} textMuted={textMuted} />)}</div>
                      </section>
                    )}
                  </aside>
                </div>
              </article>

              {relatedPosts.length > 0 && (
                <section className="mt-14 sm:mt-16 border-t border-black/5 dark:border-white/10 pt-10">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
                    <div>
                      <p className="text-xs uppercase tracking-[0.18em] text-cyan-500 font-black">{t.related}</p>
                      <h2 className="mt-1 text-2xl sm:text-3xl font-black tracking-tight">{t.relatedSub}</h2>
                    </div>
                    <Link to="/artikel" className="inline-flex items-center gap-2 text-sm font-black text-cyan-500 hover:gap-3 transition-all">{t.back}<ArrowRight size={15} /></Link>
                  </div>
                  <div className="grid md:grid-cols-3 gap-5">
                    {relatedPosts.map((item) => (
                      <article key={item.id || item.slug} className={`group overflow-hidden rounded-3xl border ${card}`}>
                        <Link to={articlePath(item)} className={`block aspect-[16/9] overflow-hidden ${theme === 'dark' ? 'bg-[#111f31]' : 'bg-slate-100'}`}>
                          {item.coverImage ? <img src={item.coverImage} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500" /> : <div className="w-full h-full flex items-center justify-center"><FileText size={34} className="text-cyan-500/35" /></div>}
                        </Link>
                        <div className="p-5">
                          {postCategoryName(item, lang) && <p className="text-[10px] font-black uppercase tracking-[0.12em] text-cyan-500">{postCategoryName(item, lang)}</p>}
                          <Link to={articlePath(item)} className="mt-2 block font-black leading-snug line-clamp-2 group-hover:text-cyan-500 transition-colors">{postTitle(item, lang)}</Link>
                          <Link to={articlePath(item)} className="mt-4 inline-flex items-center gap-2 text-xs font-black text-cyan-500">{t.more}<ArrowRight size={13} /></Link>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </main>

      <StoreFooter />
    </div>
  );
}
