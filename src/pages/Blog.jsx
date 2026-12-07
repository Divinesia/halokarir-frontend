import {articlePath} from '../utils/lokerArticlePath.mjs';
import '../styles/ProfessionalPages.css';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileText,
  Hash,
  Pin,
  RefreshCw,
  Search,
  Tag,
  User,
  X,
} from 'lucide-react';
import api from '../api/axios';
import { useAppStore } from '../store/appStore';
import { useSiteConfigStore } from '../store/siteConfigStore';
import { StoreFooter, StoreNavbar } from '../components/StoreChrome';

const SITE_URL = String(
  import.meta.env.VITE_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '')
).replace(/\/$/, '');
const DEFAULT_OG = `${SITE_URL}/og-thumbnail.png`;
const DEFAULT_POSTS_PER_PAGE = 8;

const clean = (value) => String(value || '').replace(/\s+/g, ' ').trim();
const firstNonEmpty = (...values) => values.map((value) => clean(value)).find(Boolean) || '';
const firstRawNonEmpty = (...values) => {
  for (const value of values) {
    if (value === null || value === undefined) continue;
    if (String(value).trim()) return String(value);
  }
  return '';
};

const extractText = (html) => {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') return String(html).replace(/<[^>]*>/g, ' ');
  const doc = new DOMParser().parseFromString(String(html), 'text/html');
  return doc.body.textContent || '';
};

const postText = (post, lang, idKey, enKey) => (
  lang === 'en'
    ? firstNonEmpty(post?.[enKey], post?.[idKey])
    : firstNonEmpty(post?.[idKey], post?.[enKey])
);
const postTitle = (post, lang) => postText(post, lang, 'title', 'titleEn');
const postExcerpt = (post, lang) => postText(post, lang, 'excerpt', 'excerptEn');
const postContent = (post, lang) => (
  lang === 'en'
    ? firstRawNonEmpty(post?.contentEn, post?.content)
    : firstRawNonEmpty(post?.content, post?.contentEn)
);
const postMetaDescription = (post, lang) => postText(post, lang, 'metaDescription', 'metaDescriptionEn');
const postCoverAlt = (post, lang) => postText(post, lang, 'coverImageAlt', 'coverImageAltEn') || postTitle(post, lang);

const categoryName = (category, lang) => (
  lang === 'en'
    ? firstNonEmpty(category?.nameEn, category?.name)
    : firstNonEmpty(category?.name, category?.nameEn)
);
const categoryDescription = (category, lang) => (
  lang === 'en'
    ? firstNonEmpty(category?.descriptionEn, category?.description)
    : firstNonEmpty(category?.description, category?.descriptionEn)
);
const postCategoryName = (post, lang) => (
  categoryName(post?.blogCategory, lang)
  || postText(post, lang, 'category', 'categoryEn')
);
const postCategorySlug = (post) => clean(post?.blogCategory?.slug);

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

const summaryOf = (post, lang) => (
  postExcerpt(post, lang)
  || clean(extractText(postContent(post, lang))).slice(0, 220)
);

const absoluteUrl = (value) => {
  if (!value) return '';
  try { return new URL(value, SITE_URL).href; } catch { return value; }
};

const dateValue = (post) => new Date(post?.publishedAt || post?.createdAt || 0).getTime() || 0;
const sortNewest = (rows) => [...rows].sort((a, b) => dateValue(b) - dateValue(a));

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

const makeBlogUrl = ({ category = '', tag = '', q = '' } = {}) => {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (tag) params.set('tag', tag);
  if (q) params.set('q', q);
  const query = params.toString();
  return query ? `/blog?${query}` : '/blog';
};

function PostCard({ post, lang, theme, textMuted, labels }) {
  const title = postTitle(post, lang);
  const summary = summaryOf(post, lang);
  const category = postCategoryName(post, lang);
  const categorySlug = postCategorySlug(post);
  const date = formatDate(post?.publishedAt || post?.createdAt, lang);

  return (
    <article data-pm-card="post" className={`group overflow-hidden rounded-3xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${theme === 'dark' ? 'bg-[#0d1a2b] border-[#34363d]' : 'bg-white border-gray-200'}`}>
      <Link to={articlePath(post)} className={`block aspect-[16/9] overflow-hidden ${theme === 'dark' ? 'bg-[#111f31]' : 'bg-slate-100'}`}>
        {post.coverImage ? (
          <img
            src={post.coverImage}
            alt={postCoverAlt(post, lang)}
            loading="lazy"
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="flex h-full items-center justify-center"><FileText size={44} className="text-cyan-500/35" /></div>
        )}
      </Link>
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
          {category && (
            categorySlug ? (
              <Link to={makeBlogUrl({ category: categorySlug })} className="rounded-full bg-cyan-500/10 px-2.5 py-1 text-cyan-500 hover:bg-cyan-500 hover:text-white transition-colors">{category}</Link>
            ) : (
              <span className="rounded-full bg-cyan-500/10 px-2.5 py-1 text-cyan-500">{category}</span>
            )
          )}
          {post.isPinned && <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-amber-500"><Pin size={11} />{labels.pinned}</span>}
        </div>
        <Link to={articlePath(post)} className="mt-3 block">
          <h2 className="text-lg sm:text-xl font-black leading-snug tracking-tight group-hover:text-cyan-500 transition-colors line-clamp-2">{title}</h2>
        </Link>
        {summary && <p className={`mt-3 text-sm leading-relaxed line-clamp-3 ${textMuted}`}>{summary}</p>}
        <div className={`mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-bold ${textMuted}`}>
          {date && <span className="inline-flex items-center gap-1.5"><Calendar size={13} />{date}</span>}
          {post.author?.namaLengkap && <span className="inline-flex items-center gap-1.5"><User size={13} />{post.author.namaLengkap}</span>}
        </div>
        <Link to={articlePath(post)} className="mt-5 inline-flex items-center gap-2 text-sm font-black text-cyan-500 hover:gap-3 transition-all">
          {labels.readMore}<ArrowRight size={15} />
        </Link>
      </div>
    </article>
  );
}

export default function Blog() {
  const { theme, lang } = useAppStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [posts, setPosts] = useState([]);
  const [allPosts, setAllPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sidebarLoading, setSidebarLoading] = useState(true);
  const [error, setError] = useState(false);
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const blogPageSize = useSiteConfigStore(state => state.config?.blog?.pageSize || DEFAULT_POSTS_PER_PAGE);
  const POSTS_PER_PAGE = [6,8,12,16,20].includes(Number(blogPageSize)) ? Number(blogPageSize) : DEFAULT_POSTS_PER_PAGE;
  const [page, setPage] = useState(1);
  const resultsRef = useRef(null);

  const activeCategory = clean(searchParams.get('category'));
  const activeTag = clean(searchParams.get('tag'));
  const searchQuery = clean(searchParams.get('q'));

  const t = useMemo(() => ({
    title: lang === 'id' ? 'Blog, Panduan & Berita Papermob | LokerBumiayu' : 'Papermob Blog, Guides & News | LokerBumiayu',
    pageTitle: lang === 'id' ? 'Panduan, Berita & Insight Papermob' : 'Papermob Guides, News & Insights',
    pageSub: lang === 'id'
      ? 'Temukan panduan penggunaan, ide formasi, pembaruan produk, dan cerita dari ekosistem Papermob.'
      : 'Explore product guides, formation ideas, product updates, and stories from the Papermob ecosystem.',
    all: lang === 'id' ? 'Semua' : 'All',
    featured: lang === 'id' ? 'Pilihan Redaksi' : 'Featured',
    latest: lang === 'id' ? 'Terbaru' : 'Latest',
    latestArticles: lang === 'id' ? 'Artikel Terbaru' : 'Latest Articles',
    moreArticles: lang === 'id' ? 'Artikel Lainnya' : 'More Articles',
    categories: lang === 'id' ? 'Kategori' : 'Categories',
    popularTopics: lang === 'id' ? 'Topik Populer' : 'Popular Topics',
    results: lang === 'id' ? 'Daftar Artikel' : 'Articles',
    readMore: lang === 'id' ? 'Baca Selengkapnya' : 'Read More',
    retry: lang === 'id' ? 'Coba Lagi' : 'Retry',
    loadError: lang === 'id' ? 'Artikel belum dapat dimuat.' : 'Articles could not be loaded.',
    empty: lang === 'id' ? 'Tidak ada artikel yang sesuai.' : 'No articles match your filters.',
    emptySub: lang === 'id' ? 'Coba kata kunci, kategori, atau topik lain.' : 'Try another keyword, category, or topic.',
    search: lang === 'id' ? 'Cari artikel' : 'Search articles',
    searchPlaceholder: lang === 'id' ? 'Cari judul, topik, atau kata kunci...' : 'Search titles, topics, or keywords...',
    clear: lang === 'id' ? 'Hapus filter' : 'Clear filters',
    pinned: lang === 'id' ? 'Pilihan' : 'Featured',
    showing: (count) => lang === 'id' ? `${count} artikel` : `${count} articles`,
    prev: lang === 'id' ? 'Sebelumnya' : 'Previous',
    next: lang === 'id' ? 'Berikutnya' : 'Next',
    pageOf: (current, total) => lang === 'id' ? `Halaman ${current} dari ${total}` : `Page ${current} of ${total}`,
    filterCategory: lang === 'id' ? 'Kategori' : 'Category',
    filterTag: lang === 'id' ? 'Topik' : 'Topic',
    filterSearch: lang === 'id' ? 'Pencarian' : 'Search',
  }), [lang]);

  const textMuted = theme === 'dark' ? 'text-gray-400' : 'text-gray-500';
  const card = theme === 'dark' ? 'bg-[#0d1a2b] border-[#34363d]' : 'bg-white border-gray-200';
  const bgMain = theme === 'dark' ? 'bg-[#07111f] text-white' : 'bg-slate-50 text-gray-900';
  const inputClass = theme === 'dark'
    ? 'bg-[#0d1a2b] border-[#34363d] text-white placeholder:text-gray-600'
    : 'bg-white border-gray-200 text-gray-900 placeholder:text-gray-400';

  const loadCategories = useCallback(async () => {
    try {
      const response = await api.get('/blog/categories');
      setCategories(Array.isArray(response.data?.categories) ? response.data.categories : []);
    } catch (requestError) {
      console.error('Load blog categories:', requestError);
      setCategories([]);
    }
  }, []);

  const loadAllPosts = useCallback(async () => {
    setSidebarLoading(true);
    try {
      const response = await api.get('/blog?view=sidebar');
      setAllPosts(Array.isArray(response.data?.posts) ? response.data.posts : []);
    } catch (requestError) {
      console.error('Load blog sidebar data:', requestError);
      setAllPosts([]);
    } finally {
      setSidebarLoading(false);
    }
  }, []);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const params = new URLSearchParams();
      if (activeCategory) params.set('category', activeCategory);
      if (activeTag) params.set('tag', activeTag);
      const query = params.toString();
      const response = await api.get(`/blog${query ? `?${query}` : ''}`);
      setPosts(Array.isArray(response.data?.posts) ? response.data.posts : []);
    } catch (requestError) {
      console.error('Load blog:', requestError);
      setError(true);
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [activeCategory, activeTag]);

  useEffect(() => {
    loadCategories();
    loadAllPosts();
  }, [loadCategories, loadAllPosts]);

  useEffect(() => { loadPosts(); }, [loadPosts]);

  useEffect(() => {
    setSearchInput(searchQuery);
    setPage(1);
  }, [searchQuery, activeCategory, activeTag]);

  const activeCategoryRow = useMemo(
    () => categories.find((item) => item.slug === activeCategory) || null,
    [categories, activeCategory]
  );

  const searchedPosts = useMemo(() => {
    const needle = searchQuery.toLocaleLowerCase(lang === 'en' ? 'en-US' : 'id-ID');
    if (!needle) return posts;
    return posts.filter((post) => {
      const haystack = [
        postTitle(post, lang),
        summaryOf(post, lang),
        postCategoryName(post, lang),
        ...localizedTags(post, lang),
      ].join(' ').toLocaleLowerCase(lang === 'en' ? 'en-US' : 'id-ID');
      return haystack.includes(needle);
    });
  }, [posts, searchQuery, lang]);

  const newestAllPosts = useMemo(() => sortNewest(allPosts), [allPosts]);
  const latestPosts = newestAllPosts.slice(0, 5);
  const hasFilters = Boolean(activeCategory || activeTag || searchQuery);

  // Featured harus benar-benar dipilih admin melalui isPinned. Sebelumnya artikel
  // terbaru otomatis dijadikan featured walaupun tidak di-pin, lalu dikeluarkan
  // dari daftar Artikel Terbaru. Akibatnya saat baru ada 1 artikel, artikel tampil
  // di hero tetapi counter Artikel Terbaru menjadi 0.
  const featuredPost = !hasFilters
    ? (posts.find((post) => post.isPinned) || null)
    : null;
  const sortedSearchedPosts = useMemo(() => sortNewest(searchedPosts), [searchedPosts]);
  const resultPosts = featuredPost
    ? sortedSearchedPosts.filter((post) => post.id !== featuredPost.id)
    : sortedSearchedPosts;
  const articleSectionLabel = hasFilters
    ? t.results
    : (featuredPost ? t.moreArticles : t.latestArticles);

  const totalPages = Math.max(1, Math.ceil(resultPosts.length / POSTS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedPosts = resultPosts.slice((safePage - 1) * POSTS_PER_PAGE, safePage * POSTS_PER_PAGE);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const tagStats = useMemo(() => {
    const counts = new Map();
    allPosts.forEach((post) => {
      localizedTags(post, lang).forEach((tag) => {
        const key = tag.toLocaleLowerCase(lang === 'en' ? 'en-US' : 'id-ID');
        const row = counts.get(key) || { tag, count: 0 };
        row.count += 1;
        counts.set(key, row);
      });
    });
    return [...counts.values()].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag)).slice(0, 10);
  }, [allPosts, lang]);

  const categoryCounts = useMemo(() => {
    const counts = new Map();
    allPosts.forEach((post) => {
      const slug = postCategorySlug(post);
      if (slug) counts.set(slug, (counts.get(slug) || 0) + 1);
    });
    return counts;
  }, [allPosts]);

  const heroTitle = activeCategoryRow
    ? categoryName(activeCategoryRow, lang)
    : activeTag
      ? `${t.filterTag}: #${activeTag}`
      : searchQuery
        ? `${t.filterSearch}: “${searchQuery}”`
        : t.pageTitle;

  const heroSub = activeCategoryRow
    ? (categoryDescription(activeCategoryRow, lang) || t.pageSub)
    : t.pageSub;

  const applySearch = (event) => {
    event.preventDefault();
    const next = new URLSearchParams(searchParams);
    const value = clean(searchInput);
    if (value) next.set('q', value);
    else next.delete('q');
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  };

  const goToPage = (nextPage) => {
    setPage(Math.max(1, Math.min(totalPages, nextPage)));
    window.requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const canonicalUrl = `${SITE_URL}/blog${activeCategory ? `?category=${encodeURIComponent(activeCategory)}` : ''}`;
  const metaDescription = activeCategoryRow ? (categoryDescription(activeCategoryRow, lang) || t.pageSub) : t.pageSub;
  const ogImage = absoluteUrl(featuredPost?.ogImage || featuredPost?.coverImage || newestAllPosts[0]?.ogImage || newestAllPosts[0]?.coverImage) || DEFAULT_OG;
  const metaTitle = activeCategoryRow
    ? `${categoryName(activeCategoryRow, lang)} | ${lang === 'id' ? 'Blog Papermob' : 'Papermob Blog'}`
    : t.title;

  const schemaPosts = (hasFilters ? searchedPosts : allPosts).filter((post) => !post.noIndex).slice(0, 20);
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': `${canonicalUrl}#blog`,
    url: canonicalUrl,
    name: metaTitle,
    description: metaDescription,
    inLanguage: lang === 'en' ? 'en' : 'id-ID',
    publisher: { '@type': 'Organization', name: 'LokerBumiayu', url: SITE_URL },
    blogPost: schemaPosts.map((post) => ({
      '@type': 'BlogPosting',
      headline: postTitle(post, lang),
      url: `${SITE_URL}/blog/${post.slug}`,
      datePublished: post.publishedAt || post.createdAt,
      dateModified: post.updatedAt,
      image: absoluteUrl(post.ogImage || post.coverImage) || undefined,
      description: postMetaDescription(post, lang) || summaryOf(post, lang) || undefined,
      articleSection: postCategoryName(post, lang) || undefined,
      keywords: localizedTags(post, lang).join(', ') || undefined,
      author: post.author?.namaLengkap ? { '@type': 'Person', name: post.author.namaLengkap } : undefined,
    })),
  };

  return (
    <div data-pm-page="blog" data-pm-theme={theme} className={`h-[100dvh] w-full overflow-y-auto overflow-x-hidden overscroll-y-contain touch-pan-y font-sans scroll-smooth ${bgMain}`}>
      <Helmet>
        <title>{metaTitle}</title>
        <meta name="description" content={metaDescription} />
        <meta name="robots" content={searchQuery ? 'noindex,follow' : 'index,follow,max-image-preview:large'} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="LokerBumiayu" />
        <meta property="og:locale" content={lang === 'en' ? 'en_US' : 'id_ID'} />
        <meta property="og:title" content={metaTitle} />
        <meta property="og:description" content={metaDescription} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:image" content={ogImage} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={metaTitle} />
        <meta name="twitter:description" content={metaDescription} />
        <meta name="twitter:image" content={ogImage} />
        <script type="application/ld+json">{JSON.stringify(schema)}</script>
      </Helmet>

      <StoreNavbar active="blog" />

      <main>
        <section data-pm-region="blog-intro" className="relative overflow-hidden px-4 sm:px-6 pt-14 sm:pt-20 pb-8 sm:pb-10">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] max-w-[96vw] h-[390px] bg-gradient-to-r from-cyan-500/15 via-blue-500/10 to-orange-500/10 blur-[110px] rounded-full pointer-events-none" />
          <div className="relative max-w-5xl mx-auto text-center">
            <span className="inline-flex px-3 py-1.5 rounded-full bg-cyan-500/10 text-cyan-500 border border-cyan-500/20 text-xs font-black uppercase tracking-[0.18em] mb-5">Papermob Journal</span>
            <h1 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight leading-tight">{heroTitle}</h1>
            <p className={`mt-5 text-sm sm:text-lg leading-relaxed max-w-3xl mx-auto ${textMuted}`}>{heroSub}</p>

            <form onSubmit={applySearch} className="mt-8 mx-auto max-w-2xl flex items-stretch gap-2">
              <label className="sr-only" htmlFor="blog-search">{t.search}</label>
              <div className="relative flex-1">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                <input
                  id="blog-search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder={t.searchPlaceholder}
                  className={`w-full h-12 sm:h-14 rounded-2xl border pl-11 pr-10 text-sm outline-none focus:border-cyan-500 transition-colors ${inputClass}`}
                />
                {searchInput && (
                  <button type="button" onClick={() => setSearchInput('')} className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-cyan-500" aria-label={t.clear}><X size={16} /></button>
                )}
              </div>
              <button type="submit" className="h-12 sm:h-14 px-4 sm:px-6 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-gray-950 font-black text-sm transition-colors">{t.search}</button>
            </form>
          </div>
        </section>

        <section className="px-4 sm:px-6 pb-7">
          <div className="max-w-6xl mx-auto overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-2 min-w-max pb-1">
              <Link to={makeBlogUrl({ q: searchQuery })} className={`px-4 py-2 rounded-full text-sm font-black border transition-colors ${!activeCategory ? 'bg-cyan-500 border-cyan-500 text-gray-950' : theme === 'dark' ? 'border-[#34363d] bg-[#0d1a2b] text-gray-300 hover:border-cyan-500' : 'border-gray-200 bg-white text-gray-700 hover:border-cyan-500'}`}>{t.all}</Link>
              {categories.map((category) => (
                <Link
                  key={category.id || category.slug}
                  to={makeBlogUrl({ category: category.slug, q: searchQuery })}
                  className={`px-4 py-2 rounded-full text-sm font-black border transition-colors ${activeCategory === category.slug ? 'bg-cyan-500 border-cyan-500 text-gray-950' : theme === 'dark' ? 'border-[#34363d] bg-[#0d1a2b] text-gray-300 hover:border-cyan-500' : 'border-gray-200 bg-white text-gray-700 hover:border-cyan-500'}`}
                >
                  {categoryName(category, lang)}
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 sm:px-6 pb-20">
          <div className="max-w-6xl mx-auto">
            {loading ? (
              <div className="grid gap-6">
                <div className={`h-80 rounded-[28px] border animate-pulse ${card}`} />
                <div className="grid lg:grid-cols-[minmax(0,1fr)_310px] gap-7">
                  <div className="grid sm:grid-cols-2 gap-5">{[0, 1, 2, 3].map((n) => <div key={n} className={`h-80 rounded-3xl border animate-pulse ${card}`} />)}</div>
                  <div className={`h-96 rounded-3xl border animate-pulse ${card}`} />
                </div>
              </div>
            ) : error ? (
              <div className={`max-w-xl mx-auto text-center rounded-3xl border p-8 ${card}`}>
                <FileText size={38} className="mx-auto text-cyan-500 mb-4" />
                <h2 className="font-black text-xl">{t.loadError}</h2>
                <button type="button" onClick={loadPosts} className="mt-5 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-cyan-500 text-gray-950 font-black"><RefreshCw size={17} />{t.retry}</button>
              </div>
            ) : (
              <>
                {featuredPost && (
                  <section className="mb-10 sm:mb-12">
                    <p className="text-xs uppercase tracking-[0.2em] text-cyan-500 font-black mb-4">{t.featured}</p>
                    <article className={`group grid lg:grid-cols-[1.15fr_.85fr] overflow-hidden rounded-[30px] border shadow-sm hover:shadow-xl transition-all ${card}`}>
                      <Link to={articlePath(featuredPost)} className={`flex min-w-0 items-center overflow-hidden ${theme === 'dark' ? 'bg-[#111f31]' : 'bg-slate-100'}`}>
                        <div className="aspect-[16/9] w-full overflow-hidden">
                          {featuredPost.coverImage ? (
                            <img src={featuredPost.coverImage} alt={postCoverAlt(featuredPost, lang)} className="block h-full w-full object-contain" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center"><FileText size={64} className="text-cyan-500/35" /></div>
                          )}
                        </div>
                      </Link>
                      <div className="p-7 sm:p-9 lg:p-10 flex flex-col justify-center">
                        <div className="flex flex-wrap gap-2">
                          {postCategoryName(featuredPost, lang) && (
                            postCategorySlug(featuredPost) ? (
                              <Link to={makeBlogUrl({ category: postCategorySlug(featuredPost) })} className="inline-flex px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-500 text-[10px] font-black uppercase tracking-wider hover:bg-cyan-500 hover:text-white transition-colors">{postCategoryName(featuredPost, lang)}</Link>
                            ) : (
                              <span className="inline-flex px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-500 text-[10px] font-black uppercase tracking-wider">{postCategoryName(featuredPost, lang)}</span>
                            )
                          )}
                          {featuredPost.isPinned && <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/10 text-amber-500 text-[10px] font-black uppercase tracking-wider"><Pin size={11} />{t.pinned}</span>}
                        </div>
                        <h2 className="mt-4 text-2xl sm:text-3xl font-black tracking-tight leading-tight">{postTitle(featuredPost, lang)}</h2>
                        {summaryOf(featuredPost, lang) && <p className={`mt-4 text-sm sm:text-base leading-relaxed line-clamp-4 ${textMuted}`}>{summaryOf(featuredPost, lang)}</p>}
                        <div className={`mt-5 flex flex-wrap gap-x-4 gap-y-2 text-xs font-bold ${textMuted}`}>
                          <span className="inline-flex items-center gap-1.5"><Calendar size={14} />{formatDate(featuredPost.publishedAt || featuredPost.createdAt, lang)}</span>
                          {featuredPost.author?.namaLengkap && <span className="inline-flex items-center gap-1.5"><User size={14} />{featuredPost.author.namaLengkap}</span>}
                        </div>
                        <Link to={articlePath(featuredPost)} className="mt-6 inline-flex items-center gap-2 font-black text-cyan-500 hover:gap-3 transition-all">{t.readMore}<ArrowRight size={17} /></Link>
                      </div>
                    </article>
                  </section>
                )}

                <div ref={resultsRef} className="scroll-mt-24 grid lg:grid-cols-[minmax(0,1fr)_310px] gap-7 lg:gap-9 items-start">
                  <div className="min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
                      <div>
                        <p className="text-xs uppercase tracking-[0.18em] text-cyan-500 font-black">{articleSectionLabel}</p>
                        <h2 className="mt-1 text-2xl sm:text-3xl font-black tracking-tight">{t.showing(resultPosts.length)}</h2>
                      </div>
                      {hasFilters && <button type="button" onClick={clearFilters} className="self-start sm:self-auto inline-flex items-center gap-2 text-sm font-black text-cyan-500 hover:underline"><X size={15} />{t.clear}</button>}
                    </div>

                    {hasFilters && (
                      <div className="mb-5 flex flex-wrap gap-2">
                        {activeCategoryRow && <span className={`px-3 py-1.5 rounded-full text-xs font-bold border ${theme === 'dark' ? 'border-[#34363d] bg-[#0d1a2b]' : 'border-gray-200 bg-white'}`}>{t.filterCategory}: {categoryName(activeCategoryRow, lang)}</span>}
                        {activeTag && <span className={`px-3 py-1.5 rounded-full text-xs font-bold border ${theme === 'dark' ? 'border-[#34363d] bg-[#0d1a2b]' : 'border-gray-200 bg-white'}`}>{t.filterTag}: #{activeTag}</span>}
                        {searchQuery && <span className={`px-3 py-1.5 rounded-full text-xs font-bold border ${theme === 'dark' ? 'border-[#34363d] bg-[#0d1a2b]' : 'border-gray-200 bg-white'}`}>{t.filterSearch}: “{searchQuery}”</span>}
                      </div>
                    )}

                    {paginatedPosts.length ? (
                      <div className="grid sm:grid-cols-2 gap-5">
                        {paginatedPosts.map((post) => (
                          <PostCard key={post.id || post.slug} post={post} lang={lang} theme={theme} textMuted={textMuted} labels={t} />
                        ))}
                      </div>
                    ) : (
                      <div className={`rounded-3xl border p-9 text-center ${card}`}>
                        <Search size={38} className="mx-auto text-cyan-500/50 mb-4" />
                        <h3 className="text-xl font-black">{t.empty}</h3>
                        <p className={`mt-2 text-sm ${textMuted}`}>{t.emptySub}</p>
                        {hasFilters && <button type="button" onClick={clearFilters} className="mt-5 px-5 py-3 rounded-xl bg-cyan-500 text-gray-950 font-black text-sm">{t.clear}</button>}
                      </div>
                    )}

                    {totalPages > 1 && (
                      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                        <button type="button" onClick={() => goToPage(safePage - 1)} disabled={safePage === 1} className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-sm font-black disabled:opacity-30 disabled:cursor-not-allowed ${theme === 'dark' ? 'border-[#34363d] bg-[#0d1a2b]' : 'border-gray-200 bg-white'}`}><ChevronLeft size={16} />{t.prev}</button>
                        <span className={`text-xs font-black ${textMuted}`}>{t.pageOf(safePage, totalPages)}</span>
                        <button type="button" onClick={() => goToPage(safePage + 1)} disabled={safePage === totalPages} className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-sm font-black disabled:opacity-30 disabled:cursor-not-allowed ${theme === 'dark' ? 'border-[#34363d] bg-[#0d1a2b]' : 'border-gray-200 bg-white'}`}>{t.next}<ChevronRight size={16} /></button>
                      </div>
                    )}
                  </div>

                  <aside className="space-y-5 lg:sticky lg:top-24">
                    <section className={`rounded-3xl border p-5 sm:p-6 ${card}`}>
                      <div className="flex items-center gap-2 mb-4"><FileText size={17} className="text-cyan-500" /><h2 className="font-black">{t.latest}</h2></div>
                      {sidebarLoading ? (
                        <div className="space-y-3">{[0, 1, 2, 3].map((n) => <div key={n} className={`h-16 rounded-xl animate-pulse ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-100'}`} />)}</div>
                      ) : (
                        <div className="space-y-4">
                          {latestPosts.map((post, index) => (
                            <Link key={post.id || post.slug} to={articlePath(post)} className="group flex gap-3">
                              <span className="text-2xl font-black text-cyan-500/35 leading-none mt-0.5">{String(index + 1).padStart(2, '0')}</span>
                              <div className="min-w-0">
                                <p className="font-black text-sm leading-snug line-clamp-2 group-hover:text-cyan-500 transition-colors">{postTitle(post, lang)}</p>
                                <p className={`mt-1 text-[10px] font-bold ${textMuted}`}>{formatDate(post.publishedAt || post.createdAt, lang)}</p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                    </section>

                    <section className={`rounded-3xl border p-5 sm:p-6 ${card}`}>
                      <div className="flex items-center gap-2 mb-4"><Tag size={17} className="text-cyan-500" /><h2 className="font-black">{t.categories}</h2></div>
                      <div className="space-y-1">
                        {categories.map((category) => (
                          <Link key={category.id || category.slug} to={makeBlogUrl({ category: category.slug })} className="flex items-center justify-between gap-3 py-2 text-sm font-bold hover:text-cyan-500 transition-colors">
                            <span>{categoryName(category, lang)}</span>
                            <span className={`text-[10px] rounded-full px-2 py-0.5 ${theme === 'dark' ? 'bg-white/5 text-gray-400' : 'bg-gray-100 text-gray-500'}`}>{categoryCounts.get(category.slug) || 0}</span>
                          </Link>
                        ))}
                      </div>
                    </section>

                    {tagStats.length > 0 && (
                      <section className={`rounded-3xl border p-5 sm:p-6 ${card}`}>
                        <div className="flex items-center gap-2 mb-4"><Hash size={17} className="text-cyan-500" /><h2 className="font-black">{t.popularTopics}</h2></div>
                        <div className="flex flex-wrap gap-2">
                          {tagStats.map((row) => (
                            <Link key={row.tag} to={makeBlogUrl({ tag: row.tag })} className="px-3 py-1.5 rounded-full bg-cyan-500/10 text-cyan-500 text-xs font-bold hover:bg-cyan-500 hover:text-white transition-colors">#{row.tag}</Link>
                          ))}
                        </div>
                      </section>
                    )}
                  </aside>
                </div>
              </>
            )}
          </div>
        </section>
      </main>

      <StoreFooter />
    </div>
  );
}
