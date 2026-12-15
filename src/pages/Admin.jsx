import {mailLabel} from '../utils/mailLabels.mjs';
import {AdminRights} from '../components/AdminQueue';
import {visibleQueues,menuMatches,moduleCode} from '../utils/adminQueues.mjs';
import '../styles/AdminV42.css';
import HaloIconButton from '../components/HaloIconButton';
import {HaloPwaInstall} from '../components/HaloPwaV21';
import HaloNotificationCenterV17b from '../components/HaloNotificationCenterV17b';
import {confirmDialog} from '../utils/haloAlertsV16d';
import {usePendingProofsV16d} from '../utils/usePendingProofsV16d';
import HaloMobileNavigationV12 from '../components/HaloMobileNavigationV12';
import HaloAdminRecoveryV15 from '../components/HaloAdminRecoveryV15';
import {schedulePageScroll} from '../utils/pageScroll';
import {Pagination} from '../components/Pagination';
import {mediaSrc} from '../utils/lokerMedia';
import {articlePath} from '../utils/lokerArticlePath.mjs';
import {CatalystNavSection,useCatalystDrawer,WorkspaceSkipLink} from '../components/CatalystWorkspace';
import HaloBrandLogo from '../components/HaloBrandLogo';
import AdminPortalSettings from '../components/AdminPortalSettings';
import {settingsScopes} from '../utils/adminSettingsScope.mjs';
import LokerFormDialog from '../components/LokerFormDialog';
import { navigationTitle } from '../utils/lokerNavigationLabels';
import { TableSearch, TableFilter, TablePager } from '../components/LokerAdminTable';
import { LoadingSkeleton, PageSkeleton, SkeletonTableRows } from '../components/LoadingSkeleton';
import '../styles/ProfessionalPages.css';
import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

import { Shield, Users, Search, Edit, ChevronLeft, ChevronRight, FileText, Plus, Trash2, Menu, X, LayoutDashboard, Image as ImageIcon, Layers, Scissors, CheckCircle, Settings, MapPin, ShoppingBag, Moon, Sun, Globe, Info, LogOut, Eye, CreditCard, Wallet, Landmark, UploadCloud, RefreshCw, HelpCircle, Mail, Phone, Link as LinkIcon, Pin, ExternalLink, Maximize2, Minimize2, Music2, Folder, FolderPlus, Briefcase, Building2, Megaphone } from 'lucide-react';
import AdminFaqDialog from '../components/AdminFaqDialog';
import LokerRichTextEditor from '../components/LokerRichTextEditorLazy';
import AdminGalleryPicker from '../components/AdminGalleryPicker';
import {safeRichUrl} from '../utils/lokerRichText.mjs';
import {mediaUploadType} from '../utils/lokerFormula.mjs';
import api, { getApiErrorMessage, UPLOAD_REQUEST_TIMEOUT_MS } from '../api/axios';
import { useAuthStore } from '../store/authStore';
import { useAppStore } from '../store/appStore';
import { useSiteConfigStore } from '../store/siteConfigStore';
import { PAYMENT_CATEGORIES as SHARED_PAYMENT_CATEGORIES, paymentCategoryLabel, paymentMethodLabel } from '../utils/paymentCatalog';
import Swal from 'sweetalert2';


import { useModalA11y } from '../utils/accessibility';
import AdminDailyReportPanel from '../components/AdminDailyReportPanel';


import AdminOperationalSettings from '../components/AdminOperationalSettings';
import AdminLegalPolicy from '../components/AdminLegalPolicy';
import AdminPartnersPanel from '../components/AdminPartnersPanel';
import BlogCoverCropModal from '../components/BlogCoverCropModal';

// Browser memory safety: create a temporary preview URL only when the File
// changes and release it when replaced or the preview is unmounted.
function LocalFilePreviewImage({ file, alt = '', className = '' }) {
  const [preview, setPreview] = useState('');
  useEffect(() => {
    if (!file || typeof URL.createObjectURL !== 'function') {
      setPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return preview ? <img src={preview} alt={alt} className={className} /> : null;
}


const toLocalDateTimeInput = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const csvTags = (value) => Array.isArray(value) ? value.join(', ') : String(value || '');

// Daftar metode mengambil satu source of truth dari paymentCatalog.
// Nilai fee tidak mempunyai fallback nominal: method yang belum ada di DB selalu inactive.
const PAYMENT_TYPE_HINTS = Object.freeze({
  bca_va:'FIXED', permata_va:'FIXED', bni_va:'FIXED', bri_va:'FIXED', echannel:'FIXED', cimb_va:'FIXED', danamon_va:'FIXED', bsi_va:'FIXED', seabank_va:'FIXED', saqu_va:'FIXED', other_va:'FIXED',
  gopay:'PERCENTAGE', shopeepay:'PERCENTAGE', other_qris:'PERCENTAGE', dana:'PERCENTAGE', ovo:'PERCENTAGE',
  credit_card:'BOTH', google_pay:'BOTH', indomaret:'FIXED', alfamart:'FIXED', kredivo:'PERCENTAGE', akulaku:'PERCENTAGE'
});
const PAYMENT_CATEGORIES = SHARED_PAYMENT_CATEGORIES
  .filter((category) => category.id !== 'manual')
  .map((category) => ({
    id: category.id,
    title: paymentCategoryLabel(category, 'id'),
    methods: category.methods.map((code) => ({
      code,
      name: paymentMethodLabel(code, 'id'),
      defType: PAYMENT_TYPE_HINTS[code] || 'FIXED',
      defVal: 0,
      defFixed: 0,
    }))
  }));

const PAYMENT_FEE_TYPE_ALIASES = Object.freeze({
  FLAT:'FIXED', NOMINAL:'FIXED', AMOUNT:'FIXED', RP:'FIXED',
  PERCENT:'PERCENTAGE', PCT:'PERCENTAGE', MIXED:'BOTH', COMBINED:'BOTH'
});
const normalizeAdminFeeType = (code, value) => {
  const raw = String(value ?? '').trim().toUpperCase();
  if (['FIXED', 'PERCENTAGE', 'BOTH'].includes(raw)) return raw;
  if (PAYMENT_FEE_TYPE_ALIASES[raw]) return PAYMENT_FEE_TYPE_ALIASES[raw];
  return PAYMENT_TYPE_HINTS[code] || 'FIXED';
};
const normalizeAdminFeeRule = (code, rawRule = {}) => {
  const row = rawRule && typeof rawRule === 'object' && !Array.isArray(rawRule) ? rawRule : {};
  const type = normalizeAdminFeeType(code, row.type);
  const value = Number(row.value);
  const fixedValue = Number(row.fixedValue ?? row.fixed);
  return {
    active: row.active === true || row.active === 1 || String(row.active).toLowerCase() === 'true',
    type,
    value: Number.isFinite(value) && value >= 0 ? value : 0,
    fixedValue: Number.isFinite(fixedValue) && fixedValue >= 0 ? fixedValue : 0,
  };
};
const normalizeAdminPaymentFees = (fees = {}) => {
  const source = fees && typeof fees === 'object' && !Array.isArray(fees) ? fees : {};
  const normalized = {};
  PAYMENT_CATEGORIES.forEach((category) => category.methods.forEach((method) => {
    normalized[method.code] = normalizeAdminFeeRule(method.code, source[method.code]);
  }));
  return normalized;
};


const SECRET_MASK = '••••••••';



const getDefaultDemoForm = () => ({
  namaLengkap: 'LokerBumiayu Reviewer',
  email: '',
  password: '',
  role: 'FREE',
  demoExpiresAt: ''
});


const serializeAdminArticleDraft = form => { const { file, ...plain } = form || {}; return JSON.stringify(plain); };

const recoverAdminArticleDraft = async (key, base) => {
  try {
    const raw = window.sessionStorage.getItem(`lokerbumiayu:admin-blog-draft:${key}`);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1 || !parsed.form || Date.now() - parsed.savedAt > 86400000) return base;
    if (!(await confirmDialog('Ditemukan draf artikel yang belum disimpan. Pulihkan draf tersebut?'))) return base;
    return { ...base, ...parsed.form, file: null };
  } catch (_) { return base; }
};

const getDefaultBlogForm = () => ({
  originSiteId:'', shareAllPortals:false,
  title: '',
  titleEn: '',
  slug: '',
  excerpt: '',
  excerptEn: '',
  publishMode: 'NOW',
  isPublished: true,
  publishedAt: '',
  categoryId: '',
  tags: '',
  tagsEn: '',
  content: '',
  contentEn: '',
  coverImage: '',
  coverImageAlt: '',
  coverImageAltEn: '',
  coverImageCaption: '',
  coverImageCaptionEn: '',
  seoTitle: '',
  seoTitleEn: '',
  metaDescription: '',
  metaDescriptionEn: '',
  canonicalUrl: '',
  ogImage: '',
  noIndex: false,
  isPinned: false,
  file: null
});

const getDefaultBlogCategoryForm = () => ({
  name: '',
  nameEn: '',
  slug: '',
  description: '',
  descriptionEn: '',
  isActive: true,
  sortOrder: 0
});




const asSafeArray = (value) => Array.isArray(value) ? value : [];

const getEmailDiagnosticCopy = (row, lang = 'id') => {
  const diagnostic = row?.diagnostic && typeof row.diagnostic === 'object' ? row.diagnostic : null;
  if (!diagnostic) return null;
  const reasonCode = String(diagnostic.reasonCode || '').toUpperCase();
  const actionCode = String(diagnostic.actionCode || '').toUpperCase();
  const origin = String(diagnostic.suppressionOrigin || '').toLowerCase();

  const reasonMap = {
    SUPPRESSED_BOUNCE: { id: 'Alamat diblokir karena riwayat bounce permanen', en: 'Address suppressed due to a previous permanent bounce' },
    SUPPRESSED_COMPLAINT: { id: 'Alamat diblokir karena pernah menandai email sebagai spam', en: 'Address suppressed after a spam complaint' },
    SUPPRESSED_MANUAL: { id: 'Alamat dimasukkan ke suppression list secara manual', en: 'Address was manually added to the suppression list' },
    SUPPRESSED_ACCOUNT_LIST: { id: 'Alamat berada di Suppression List Resend', en: 'Address is on the Resend suppression list' },
    BOUNCE_SUPPRESSED: { id: 'Email ditolak karena alamat sudah memiliki riwayat bounce', en: 'Email rejected because the address has a bounce history' },
    BOUNCE_PERMANENT: { id: 'Server penerima menolak email secara permanen', en: 'Recipient server permanently rejected the email' },
    RECIPIENT_COMPLAINT: { id: 'Penerima menandai email sebagai spam', en: 'Recipient marked the email as spam' },
    DELIVERY_DELAYED: { id: 'Pengiriman tertunda sementara', en: 'Delivery is temporarily delayed' },
    DELIVERY_FAILED: { id: 'Resend gagal menyelesaikan pengiriman', en: 'Resend could not complete delivery' },
    API_SEND_FAILED: { id: 'Permintaan kirim ke Resend gagal', en: 'Send request to Resend failed' }
  };
  const actionMap = {
    VERIFY_ADDRESS_REMOVE_SUPPRESSION_IF_RESOLVED: { id: 'Verifikasi alamat penerima. Jika alamat valid dan penyebab sebelumnya sudah selesai, hapus suppression di Resend lalu kirim ulang.', en: 'Verify the recipient address. If it is valid and the original issue is resolved, remove the suppression in Resend before retrying.' },
    DO_NOT_AUTO_REMOVE_COMPLAINT: { id: 'Jangan hapus suppression otomatis. Pastikan penerima memang meminta email kembali sebelum mengirim ulang.', en: 'Do not remove this suppression automatically. Confirm the recipient wants email again before retrying.' },
    REVIEW_MANUAL_SUPPRESSION: { id: 'Periksa mengapa alamat diblokir manual sebelum menghapusnya dari suppression list.', en: 'Review why the address was manually suppressed before removing it.' },
    VERIFY_RECIPIENT_ADDRESS: { id: 'Periksa ejaan alamat, status mailbox, dan domain penerima sebelum mencoba lagi.', en: 'Check the address spelling, mailbox status, and recipient domain before retrying.' },
    WAIT_FOR_PROVIDER_RETRY: { id: 'Tunggu retry otomatis provider. Investigasi jika status tertunda terlalu lama.', en: 'Wait for the provider automatic retry. Investigate if the delay persists.' },
    REVIEW_PROVIDER_ERROR: { id: 'Periksa pesan diagnostik Resend dan konfigurasi pengiriman sebelum mencoba kembali.', en: 'Review the Resend diagnostic message and sending configuration before retrying.' }
  };
  const reason = reasonMap[reasonCode] || { id: 'Perlu pemeriksaan delivery', en: 'Delivery requires review' };
  const action = actionMap[actionCode] || null;
  const originLabel = origin === 'bounce'
    ? (lang === 'id' ? 'Bounce' : 'Bounce')
    : origin === 'complaint'
      ? (lang === 'id' ? 'Spam complaint' : 'Spam complaint')
      : origin === 'manual'
        ? (lang === 'id' ? 'Manual' : 'Manual')
        : '';
  return {
    title: lang === 'en' ? reason.en : reason.id,
    action: action ? (lang === 'en' ? action.en : action.id) : '',
    originLabel,
    providerMessage: diagnostic.providerMessage || '',
    suppressionType: diagnostic.suppressionType || '',
    suppressionSourceId: diagnostic.suppressionSourceId || '',
    suppressionActive: diagnostic.suppressionActive !== false,
    bounceType: diagnostic.bounceType || '',
    bounceSubType: diagnostic.bounceSubType || ''
  };
};

const getEmailQuotaMetrics = (period) => {
  const used = Math.max(0, Number(period?.used) || 0);
  const limit = period?.limit === null ? null : Math.max(0, Number(period?.limit) || 0);
  const remaining = limit === null ? null : Math.max(0, limit - used);
  const percent = limit && limit > 0 ? Math.min(100, (used / limit) * 100) : null;
  const rawPercent = limit && limit > 0 ? (used / limit) * 100 : null;
  const level = limit === null
    ? 'UNLIMITED'
    : rawPercent >= 100
      ? 'LIMIT'
      : rawPercent >= 90
        ? 'CRITICAL'
        : rawPercent >= 75
          ? 'WARNING'
          : 'OK';
  return { used, limit, remaining, percent, rawPercent, level, resetsAt: period?.resetsAt || null, sent: Math.max(0, Number(period?.sent) || 0), received: Math.max(0, Number(period?.received) || 0) };
};

const emailQuotaTone = (level, dark = false) => {
  if (level === 'LIMIT' || level === 'CRITICAL') return dark ? 'border-red-500/30 bg-red-500/10' : 'border-red-200 bg-red-50';
  if (level === 'WARNING') return dark ? 'border-amber-500/30 bg-amber-500/10' : 'border-amber-200 bg-amber-50';
  return dark ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-emerald-200 bg-emerald-50/70';
};

const emailQuotaBarTone = (level) => {
  if (level === 'LIMIT' || level === 'CRITICAL') return 'bg-red-500';
  if (level === 'WARNING') return 'bg-amber-500';
  return 'bg-emerald-500';
};

const responseArray = (data, key) => {
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data?.data?.[key])) return data.data[key];
  if (Array.isArray(data)) return data;
  return [];
};

const htmlEscape = (value) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');








// Invoice A4 produk fisik & langganan memakai renderer bersama di utils/orderInvoice.js.

const ADMIN_TAB_PERMISSIONS = Object.freeze({



  users: 'users.view',

  blog: 'blog.view',
  blogCategories: 'blog_categories.view',

  demo: 'demo.view',

  faqs: 'faqs.view',
  settings: 'settings.view',
  roles: 'roles.view',
  emailLogs: 'settings.view',

  partners: 'settings.view',
});

const ADMIN_TAB_ORDER = Object.freeze(['blog','users','emailLogs','blogCategories','faqs','partners','demo','settings','roles']);

const ADMIN_PERMISSION_MODULE_LABELS = Object.freeze({
  jobs: {id:'Lowongan Kerja',en:'Jobs'},
  orders: { id: 'Pesanan', en: 'Orders' },
  products: { id: 'Produk', en: 'Products' },
  promos: { id: 'Promo', en: 'Promos' },
  users: { id: 'Pengguna', en: 'Users' },
  templates: { id: 'Moderasi Template', en: 'Template Moderation' },
  blog: { id: 'Blog', en: 'Blog' },
  blog_categories: { id: 'Kategori Blog', en: 'Blog Categories' },
  changelog: { id: 'Changelog', en: 'Changelog' },
  demo: { id: 'Akun Demo', en: 'Demo Accounts' },
  subscriptions: { id: 'Harga Langganan', en: 'Subscription Pricing' },
  faqs: { id: 'FAQ', en: 'FAQ' },
  settings: { id: 'Pengaturan Sistem', en: 'System Settings' },
  roles: { id: 'Management Role', en: 'Management Roles' },
});

const ADMIN_PERMISSION_ACTION_LABELS = Object.freeze({
  view: { id: 'Lihat', en: 'View' },
  create: { id: 'Tambah', en: 'Create' },
  update: { id: 'Edit / Update', en: 'Edit / Update' },
  delete: { id: 'Hapus', en: 'Delete' },
  assign: { id: 'Tetapkan', en: 'Assign' },
});

// ============================================================
// ADMIN DATATABLE UX
// Native React implementation: no jQuery/DataTables dependency.
// Server-backed tables keep server pagination; smaller master-data lists
// use client-side filtering + pagination after a single fetch.
// ============================================================
const ADMIN_DATATABLE_TABS = Object.freeze([
  'users', 'blog', 'blogCategories', 'demo', 'emailLogs'
]);
const ADMIN_SERVER_DATATABLE_TABS = Object.freeze(['users', 'emailLogs']);
const ADMIN_TABLE_PAGE_SIZES = Object.freeze([10, 20, 50]);

const normalizeAdminTableText = (...values) => values
  .flat(Infinity)
  .filter((value) => value !== null && value !== undefined && value !== '')
  .map((value) => {
    if (typeof value === 'boolean') return value ? 'true aktif active yes' : 'false nonaktif inactive no';
    if (typeof value === 'object') {
      try { return JSON.stringify(value); } catch (_) { return ''; }
    }
    return String(value);
  })
  .join(' ')
  .toLocaleLowerCase('id-ID');

const adminTableMatches = (query, ...values) => {
  const q = String(query || '').trim().toLocaleLowerCase('id-ID');
  return !q || normalizeAdminTableText(...values).includes(q);
};

const buildAdminPageNumbers = (currentPage, totalPages, maxButtons = 5) => {
  const total = Math.max(1, Number(totalPages) || 1);
  const current = Math.min(total, Math.max(1, Number(currentPage) || 1));
  const max = Math.max(3, Number(maxButtons) || 5);
  let start = Math.max(1, current - Math.floor(max / 2));
  let end = Math.min(total, start + max - 1);
  start = Math.max(1, end - max + 1);
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
};

// Pengaturan Sistem: kategori disusun mengikuti alur kerja admin, tidak mengubah API.
// Setiap kategori disimpan terpisah agar field yang tidak sedang diedit tidak tertimpa.
const ADMIN_SETTINGS_CATEGORIES = [
  { id: 'identity', idTitle: 'Identitas & Branding', enTitle: 'Identity & Branding', idDesc: 'Identitas, logo, kontak, dan informasi footer.', enDesc: 'Identity, logos, contacts, and footer content.', icon: Shield },
  { id: 'seo', idTitle: 'SEO & Metadata', enTitle: 'SEO & Metadata', idDesc: 'Judul, deskripsi, kata kunci, canonical, dan gambar OG.', enDesc: 'Page titles, descriptions, keywords, canonical URL, and OG image.', icon: Globe },
  { id: 'social', idTitle: 'Media Sosial', enTitle: 'Social Media', idDesc: 'Tautan media sosial resmi LokerBumiayu untuk website dan email.', enDesc: 'Official LokerBumiayu social links used on the website and emails.', icon: LinkIcon },
  { id: 'analytics', idTitle: 'Google Analytics & Ads', enTitle: 'Google Analytics & Ads', idDesc: 'Status layanan dan ID pengukuran GA4 serta Google Ads.', enDesc: 'GA4 and Google Ads enable switches and measurement IDs.', icon: Eye },


  { id: 'payments', idTitle: 'Pembayaran & Midtrans', enTitle: 'Payments & Midtrans', idDesc: 'Transfer manual, kredensial, dan biaya metode pembayaran.', enDesc: 'Manual transfers, Midtrans credentials, and payment fees.', icon: CreditCard },
  { id: 'legal', idTitle: 'Privasi, Cookie & Ketentuan', enTitle: 'Privacy, Cookies & Terms', idDesc: 'Kelola konten kebijakan bilingual.', enDesc: 'Manage bilingual policy content.', icon: Shield },
  { id: 'security', idTitle: 'Keamanan Akun Demo', enTitle: 'Demo Account Security', idDesc: 'Pengaturan login dan OTP demo.', enDesc: 'Demo login and OTP settings.', icon: Shield },
  { id: 'reports', idTitle: 'Laporan Bisnis Harian', enTitle: 'Daily Business Report', idDesc: 'Pengaturan dan riwayat laporan bisnis harian.', enDesc: 'Daily business report settings and delivery history.', icon: Mail },
  { id: 'operations', idTitle: 'Pemeliharaan & Pengumuman', enTitle: 'Maintenance & Announcements', idDesc: 'Mode maintenance dan pengumuman terjadwal.', enDesc: 'Maintenance mode and scheduled announcements.', icon: Settings },
  { id: 'homepage', idTitle: 'Konten Beranda', enTitle: 'Homepage Content', idDesc: 'Pencarian lowongan, banner beranda, tombol tambahan, dan mitra.', enDesc: 'Job search hero, homepage banners, optional action and partners.', icon: LayoutDashboard },
  { id: 'notifications', idTitle: 'Email & Notifikasi', enTitle: 'Email & Notifications', idDesc: 'Notifikasi proses rekrutmen melalui Resend.', enDesc: 'Recruitment status notifications via Resend.', icon: Mail },


  { id: 'blog', idTitle: 'Blog & Artikel', enTitle: 'Blog & Articles', idDesc: 'Jumlah artikel per halaman.', enDesc: 'Articles displayed per page.', icon: FileText }
];

const ADMIN_SETTINGS_KEYS = {
  identity: ['SITE_BRAND_NAME', 'SITE_COMPANY_NAME', 'SITE_TITLE', 'SITE_PHONE', 'SITE_EMAIL', 'SITE_LOGO_LIGHT', 'SITE_LOGO_DARK', 'SITE_LOGO_ICON', 'SITE_FOOTER_DESCRIPTION_ID', 'SITE_FOOTER_DESCRIPTION_EN', 'SITE_FOOTER_COPYRIGHT_TEXT', 'SITE_COMPANY_URL'],
  seo: ['SITE_SEO_TITLE', 'SITE_SEO_TITLE_EN', 'SITE_SEO_DESCRIPTION', 'SITE_SEO_DESCRIPTION_EN', 'SITE_SEO_KEYWORDS', 'SITE_SEO_KEYWORDS_EN', 'SITE_SEO_IMAGE', 'SITE_CANONICAL_URL'],
  social: ['DIVINESIA_SOCIAL_FACEBOOK', 'DIVINESIA_SOCIAL_X', 'DIVINESIA_SOCIAL_INSTAGRAM', 'DIVINESIA_SOCIAL_TIKTOK', 'DIVINESIA_SOCIAL_LINKEDIN', 'DIVINESIA_SOCIAL_YOUTUBE', 'DIVINESIA_SOCIAL_TELEGRAM'],
  analytics: ['GOOGLE_ANALYTICS_ENABLED', 'GOOGLE_ANALYTICS_MEASUREMENT_ID', 'GOOGLE_ADS_ENABLED', 'GOOGLE_ADS_CONVERSION_ID','GOOGLE_ADS_SIGNUP_LABEL','GOOGLE_ADS_PURCHASE_LABEL','GOOGLE_ADSENSE_ENABLED','GOOGLE_ADSENSE_PUBLISHER_ID','GOOGLE_ADSENSE_JOB_SLOT','GOOGLE_ADSENSE_ARTICLE_SLOT'],


  payments: ['PAYMENT_MANUAL_ACTIVE', 'PAYMENT_MANUAL_BANK', 'PAYMENT_MANUAL_NAME', 'PAYMENT_MANUAL_NUMBER', 'PAYMENT_MANUAL_LOGO', 'PAYMENT_INSTANT_ACTIVE', 'MIDTRANS_MODE', 'MIDTRANS_SANDBOX_SERVER_KEY', 'MIDTRANS_SANDBOX_SIGNATURE_SECRET_KEY', 'MIDTRANS_SANDBOX_CLIENT_KEY', 'MIDTRANS_PRODUCTION_SERVER_KEY', 'MIDTRANS_PRODUCTION_SIGNATURE_SECRET_KEY', 'MIDTRANS_PRODUCTION_CLIENT_KEY', 'MIDTRANS_FEES'],
  security: ['DEMO_LOGIN_ENABLED', 'DEMO_LOGIN_OTP']
};

export default function Admin({children=null,sectionTitle=""}) {
  const { user, logout } = useAuthStore();
  // Refresh replaces the user object even for the same authenticated admin.
  // Depend on identity, not object references, to preserve unsaved form state.
  const adminUserId = user?.id;
  const adminUserRoleValue = user?.role;
  const isEmbeddedAdmin = Boolean(children);
  const { theme, lang, toggleTheme, toggleLang } = useAppStore();
  const networkEnabled = useSiteConfigStore(state=>state.config.networkEnabled===true);
  const siteConfig=useSiteConfigStore(state=>state.config);
  const centralHub=siteConfig.isNetworkHub===true;
  const adminBrand=centralHub?(siteConfig.brandName||'HaloKarir'):'LokerBumiayu';
  const portalUrl='';
  const navigate = useNavigate();
  const location=useLocation();
  const [activeTab, setActiveTab] = useState(()=>{const tab=new URLSearchParams(location.search).get('tab')||location.state?.adminTab;return ADMIN_TAB_ORDER.includes(tab)?tab:'blog';});
  useEffect(()=>{schedulePageScroll();},[activeTab]);
  const [settingsFetchError,setSettingsFetchError]=useState('');
  const [settingsReady,setSettingsReady]=useState(false);
  const [settingsSection, setSettingsSection] = useState(null); // null = shortcut kategori
  const settingsPanelRef = useRef(null);
  const openSettingsSection = useCallback((section) => {
    setSettingsSection(section);
    // Tahan posisi scroll di awal Pengaturan Sistem, bukan di tengah formulir lama.
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(() => settingsPanelRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    }
  }, []);
  const [adminAccess, setAdminAccess] = useState(null);
  const [menuQuery,setMenuQuery]=useState('');
  useEffect(()=>setMenuQuery(''),[location.key]);
  const startOps=!children&&location.pathname.replace(/\/$/,'')==='/admin'&&!new URLSearchParams(location.search).has('tab')&&!location.state?.adminTab&&visibleQueues(adminAccess,user?.isDemo).length>0;
  const [adminAccessLoading, setAdminAccessLoading] = useState(true);
  const [adminRoles, setAdminRoles] = useState([]);
  const [adminPermissions, setAdminPermissions] = useState([]);
  const [showAdminRoleModal, setShowAdminRoleModal] = useState(false);
  const [editingAdminRoleId, setEditingAdminRoleId] = useState(null);
  const [isSavingAdminRole, setIsSavingAdminRole] = useState(false);
  const [adminRoleForm, setAdminRoleForm] = useState({ name: '', code: '', description: '', permissions: [] });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const catalystDrawer=useCatalystDrawer(isMobileMenuOpen,setIsMobileMenuOpen);
  const [lbCollapsed,setLbCollapsed]=useState(()=>{try{return localStorage.getItem("lb-admin-collapsed")==="1"}catch{return false}});
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const [usersList, setUsersList] = useState([]);


  const [blogList, setBlogList] = useState([]);
  const [blogSortByViews, setBlogSortByViews] = useState(false);
  const [blogCategories, setBlogCategories] = useState([]);

  const [demoUsersList, setDemoUsersList] = useState([]);



  const [adminUserRole, setAdminUserRole] = useState('');
  const [adminAccountType,setAdminAccountType]=useState('');
  const [blogStatus,setBlogStatus]=useState('');
  const [blogSiteFilter,setBlogSiteFilter]=useState('');
  const [userRoleCounts, setUserRoleCounts] = useState({});


  const fetchDataRevision = useRef(0);



  // === RESEND EMAIL DELIVERY LOG ===
  const [emailLogsList, setEmailLogsList] = useState([]);
  const [emailLogSummary, setEmailLogSummary] = useState({ windowDays: 30, counts: {}, quota: null });
  const [emailWebhookConfigured, setEmailWebhookConfigured] = useState(false);
  const [emailLogStatus, setEmailLogStatus] = useState('');
  const [emailLogChannel, setEmailLogChannel] = useState('');
  const [emailLogSite,setEmailLogSite]=useState('');
  const [emailLogCategory,setEmailLogCategory]=useState('');
  const [centralEmailEnabled,setCentralEmailEnabled]=useState(false);
  const [selectedEmailLog, setSelectedEmailLog] = useState(null);
  const [emailLogDetailLoading, setEmailLogDetailLoading] = useState(false);



  
  // === STATE SETTINGS PENGATURAN ===
  const [settingsForm, setSettingsForm] = useState({ 

    siteBrandName: 'LokerBumiayu', companyName: 'PT Loker Digital Vision', siteTitle: 'LokerBumiayu',
    seoTitle: '', seoTitleEn: '', seoDescription: '', seoDescriptionEn: '', seoKeywords: '', seoKeywordsEn: '', seoImage: '/og-thumbnail.png', seoImageFile: null,
    logoLight: '/brand/lokerbumiayu-logo-light.png', logoLightFile: null,
    logoDark: '/brand/lokerbumiayu-logo-dark.png', logoDarkFile: null,
    logoIcon: '/brand/lokerbumiayu-icon.png', logoIconFile: null,
    sitePhone: '', siteEmail: '', canonicalUrl: '',
    footerDescriptionId: 'Portal informasi lowongan kerja dan karier Indonesia.',
    footerDescriptionEn: 'Indonesian job and career information portal.',
    footerCopyrightText: 'LokerBumiayu', companyUrl: 'https://divinesia.co.id',
    googleAnalyticsEnabled: true, googleAnalyticsId: '',
    googleAdsEnabled: false, googleAdsId: '', googleAdsSignupLabel:'',googleAdsPurchaseLabel:'',adsenseEnabled:false,adsensePublisherId:'',adsenseJobSlot:'',adsenseArticleSlot:'',
    divinesiaSocialFacebook: '', divinesiaSocialX: '', divinesiaSocialInstagram: '',
    divinesiaSocialTiktok: '', divinesiaSocialLinkedin: '', divinesiaSocialYoutube: '',
    divinesiaSocialTelegram: '',

    manualActive: false, manualBank: '', manualName: '', manualNumber: '', manualLogoUrl: '', manualLogoFile: null,
    instantActive: false,
    midtransMode: '',
    midtransSandboxServerKey: '', midtransSandboxSignatureSecretKey: '', midtransSandboxClientKey: '',
    midtransProductionServerKey: '', midtransProductionSignatureSecretKey: '', midtransProductionClientKey: '',
    demoLoginEnabled: false, demoLoginOtp: '',

    midtransFees: {} 
  });
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [loadedMidtransMode, setLoadedMidtransMode] = useState('');

  // === STATE AKUN DEMO / REVIEWER ===
  const [isSavingDemo, setIsSavingDemo] = useState(false);
  const [demoForm, setDemoForm] = useState(getDefaultDemoForm());
  const [demoDialog,setDemoDialog] = useState(false);
  const [demoError,setDemoError] = useState('');









  const [faqItems, setFaqItems] = useState([]);
  const [faqTableQuery,setFaqTableQuery]=useState(''),[faqTableStatus,setFaqTableStatus]=useState(''),[faqTablePage,setFaqTablePage]=useState(1),[faqEditing,setFaqEditing]=useState(null),[faqError,setFaqError]=useState('');
  const [roleTableQuery,setRoleTableQuery]=useState(''),[roleTableStatus,setRoleTableStatus]=useState(''),[roleTablePage,setRoleTablePage]=useState(1);

  const [savingFaqId, setSavingFaqId] = useState(null);









  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [tablePageSize, setTablePageSize] = useState(20);









  // === STATE MODAL BLOG ===
  const [showBlogModal, setShowBlogModal] = useState(false);
  const [blogCoverCropFile, setBlogCoverCropFile] = useState(null);
  const [blogCoverSourceFile, setBlogCoverSourceFile] = useState(null);
  const [blogCoverError, setBlogCoverError] = useState('');
  // One shared public file manager, including image, audio and document pickers.
  const blogEditorsRef = useRef({ id: null, en: null });
  const [blogPicker,setBlogPicker]=useState(null);
  const blogUploadCountRef=useRef(0);
  const [blogUploadCount,setBlogUploadCount]=useState(0);
  const blogUploadChange=delta=>{blogUploadCountRef.current=Math.max(0,blogUploadCountRef.current+delta);setBlogUploadCount(blogUploadCountRef.current);};
  const uploadBlogMedia=async(file,signal)=>{
    const kind=mediaUploadType(file);if(!kind)throw new Error(lang==='id'?'Format atau ukuran file tidak valid.':'Invalid media type or size.');
    const body=new FormData();body.append('galleryFolder',kind==='image'?'Blog/Gambar':kind==='audio'?'Blog/Audio':kind==='video'?'Blog/Video':'Blog/Dokumen');body.append(kind==='image'?'image':'file',file);
    const response=await api.post(kind==='image'?'/gallery/upload':'/gallery/media',body,{signal,timeout:UPLOAD_REQUEST_TIMEOUT_MS});
    const url=safeRichUrl(kind==='image'?response.data?.imageUrl:response.data?.id||response.data?.url,{media:true});
    if(!url)throw new Error('Invalid uploaded media URL');
    const pathname=new URL(url,window.location.origin).pathname;if(!pathname.startsWith('/uploads/users/'))throw new Error('Invalid uploaded media path');return {kind,url:pathname,name:file.name};
  };
  const [managerOpen,setManagerOpen]=useState(false);
  const [blogEditorFullscreen, setBlogEditorFullscreen] = useState(null);
  useEffect(() => {
    if (!showBlogModal) {
      setBlogPicker(null);
      setBlogCoverCropFile(null);
      setBlogCoverSourceFile(null);
      setBlogCoverError('');
      setBlogEditorFullscreen(null);
      blogEditorsRef.current = { id: null, en: null };
    }
  }, [showBlogModal]);
  const [isSavingBlog, setIsSavingBlog] = useState(false);
  const [editingBlogId, setEditingBlogId] = useState(null);
  const [blogForm, setBlogForm] = useState(getDefaultBlogForm());
  const [articleSites,setArticleSites]=useState([]);
  const [articleSitesError,setArticleSitesError]=useState('');
  const articlePreviewSite=articleSites.find(s=>String(s.id)===String(blogForm.originSiteId))||articleSites.find(s=>(editingBlogId?s.code==='lokerbumiayu':s.kind==='NETWORK'));
  const articlePreviewBrand=articlePreviewSite?.name||siteConfig.brandName||adminBrand;
  const articlePreviewHost=articlePreviewSite?.hostname||window.location.host;
  const articlePreviewDate=blogForm.publishedAt||blogList.find(b=>b.id===editingBlogId&&b.isPublished)?.publishedAt||new Date();
  const articlePortalOrigin=b=>{const host=b.originSite?.domain?.hostname||articleSites.find(s=>String(s.id)===String(b.originSiteId))?.hostname||(!b.originSiteId?articleSites.find(s=>s.code==='lokerbumiayu')?.hostname:'');return networkEnabled&&/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(host||'')?'https://'+host:portalUrl;};
  useEffect(()=>{if(!networkEnabled||!adminAccess?.isSuperAdmin)return;let alive=true;api.get('/admin/network/sites').then(r=>{if(alive)setArticleSites(r.data.sites||[])}).catch(()=>{if(alive)setArticleSitesError('Daftar portal gagal dimuat. Muat ulang halaman.');});return()=>{alive=false};},[networkEnabled,adminAccess?.isSuperAdmin]);
  const blogDraftBaselineRef = useRef('');
  // Keep unsent edits in this browser tab if Vite HMR / token refresh / tab
  // remount happens during authoring. Never write attachments or credentials.
  useEffect(() => {
    if (!showBlogModal) return undefined;
    const key = `lokerbumiayu:admin-blog-draft:${editingBlogId || 'new'}`;
    const timer = window.setTimeout(() => {
      try {
        const { file, ...plain } = blogForm;
        if (JSON.stringify(plain) !== blogDraftBaselineRef.current) {
          window.sessionStorage.setItem(key, JSON.stringify({ version: 1, savedAt: Date.now(), form: plain }));
        }
      } catch (_) { /* quota/private browsing: save remains manual */ }
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [showBlogModal, editingBlogId, blogForm]);
  useEffect(() => {
    if (!showBlogModal) return undefined;
    const warnOnReload = (event) => {
      const { file, ...plain } = blogForm;
      if (!blogForm.file && JSON.stringify(plain) === blogDraftBaselineRef.current) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warnOnReload);
    return () => window.removeEventListener('beforeunload', warnOnReload);
  }, [showBlogModal, blogForm]);

  const [showBlogCategoryModal, setShowBlogCategoryModal] = useState(false);
  const [isSavingBlogCategory, setIsSavingBlogCategory] = useState(false);
  const [editingBlogCategoryId, setEditingBlogCategoryId] = useState(null);
  const [blogCategoryForm, setBlogCategoryForm] = useState(getDefaultBlogCategoryForm());





  const blogDialogRef = useModalA11y(showBlogModal, () => {if(blogPicker||blogCoverCropFile||blogUploadCountRef.current>0)return;if(blogEditorFullscreen)setBlogEditorFullscreen(null);else setShowBlogModal(false);});
  useEffect(() => {
    if (!showBlogModal) return undefined;
    const workspace = blogDialogRef.current;
    if (!workspace) return undefined;
    const bars = Array.from(workspace.querySelectorAll('.pm-blog-editor-actions'));
    const sync = () => bars.forEach(bar => {
      const section = bar.closest('.pm-blog-article-section');
      if (section) section.style.setProperty('--pm-editor-actions-height', `${Math.ceil(bar.getBoundingClientRect().height)}px`);
    });
    sync();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    bars.forEach(bar => observer?.observe(bar));
    window.addEventListener('resize', sync);
    return () => { observer?.disconnect(); window.removeEventListener('resize', sync); };
  }, [showBlogModal, blogEditorFullscreen, blogDialogRef]);
  const blogCategoryDialogRef = useModalA11y(showBlogCategoryModal, () => setShowBlogCategoryModal(false));
  const adminRoleDialogRef = useModalA11y(showAdminRoleModal, () => setShowAdminRoleModal(false));

  const emailLogDialogRef = useModalA11y(Boolean(selectedEmailLog), () => setSelectedEmailLog(null));







  const t = {
    // Menu Sidebar
    adminPanel: lang === 'id' ? 'Panel Admin' : 'Admin Panel',
    menuUsers: lang === 'id' ? 'Pengguna' : 'Users',
    menuBlog: lang === 'id' ? 'Artikel & Berita' : 'Articles & News',
    menuBlogCategories: lang === 'id' ? 'Kategori Blog' : 'Blog Categories',
    menuDemo: lang === 'id' ? 'Akun Demo' : 'Demo Accounts',
    menuFaq: lang === 'id' ? 'Pertanyaan Umum' : 'Website FAQ',
    menuSettings: lang === 'id' ? 'Pengaturan Sistem' : 'System Settings',
    menuEmailLogs: lang === 'id' ? 'Log Pengiriman Email' : 'Email Delivery Logs',
    menuRoles: lang === 'id' ? 'Manajemen Role' : 'Role Management',
    // Navbar
    blogNav: lang === 'id' ? 'Blog' : 'Blog',
    helloAdmin: lang === 'id' ? 'Halo, Admin' : 'Hello, Admin',
    toPublicSite: lang === 'id' ? 'Ke Halaman Publik' : 'To Public Site',
    accountSettings: lang === 'id' ? 'Pengaturan Akun' : 'Account Settings',
    logout: lang === 'id' ? 'Keluar' : 'Log Out',
    // Header View
    titleUsers: lang === 'id' ? 'Pengguna' : 'Users',
    titleBlog: lang === 'id' ? 'Artikel & Berita' : 'Articles & News',
    titleBlogCategories: lang === 'id' ? 'Kategori Blog' : 'Blog Categories',
    titleDemo: lang === 'id' ? 'Akun Demo' : 'Demo Accounts',
    titleFaq: lang === 'id' ? 'Pertanyaan Umum' : 'Website FAQ',
    titleSettings: lang === 'id' ? 'Pengaturan Sistem' : 'System Settings',
    titleEmailLogs: lang === 'id' ? 'Log Pengiriman Email' : 'Email Delivery Logs',
    titleRoles: lang === 'id' ? 'Manajemen Role' : 'Role Management',
    totalData: lang === 'id' ? 'Total Data' : 'Total Data',
    // Actions Buttons
    addBlogBtn: lang === 'id' ? 'Tulis Artikel' : 'Write Article',
    addBlogCategoryBtn: lang === 'id' ? 'Tambah Kategori' : 'Add Category',
    createDemoBtn: lang === 'id' ? 'Buat / Perbarui Akun Demo' : 'Create / Update Demo Account',
    editBtn: lang === 'id' ? 'Edit' : 'Edit',
    delBtn: lang === 'id' ? 'Hapus' : 'Delete',
    cancelBtn: lang === 'id' ? 'Batal' : 'Cancel',
    saveBtn: lang === 'id' ? 'Simpan' : 'Save',
    saving: lang === 'id' ? 'Menyimpan...' : 'Saving...',
    loading: lang === 'id' ? 'Memuat...' : 'Loading...',
    emptyState: lang === 'id' ? 'Kosong' : 'Empty',
    detailBtn: lang === 'id' ? 'Detail' : 'Detail',
    pageOf: (cur, tot) => lang === 'id' ? `Halaman ${cur} dari ${tot}` : `Page ${cur} of ${tot}`,
    successMsg: lang === 'id' ? 'Berhasil' : 'Success',
    errorMsg: lang === 'id' ? 'Permintaan Gagal' : 'Request Failed',
    warningTitle: lang === 'id' ? 'Perhatian' : 'Attention',
    // Orders View
    colStatus: lang === 'id' ? 'Status' : 'Status',
    colAction: lang === 'id' ? 'Aksi' : 'Action',
    // Modal Order Detail
    // Order Update Status
    // Products View
    // Modal Product
    // Users View
    colFullName: lang === 'id' ? 'Nama Lengkap' : 'Full Name',
    colAccInfo: lang === 'id' ? 'Info Akun' : 'Account Info',
    colRoleExp: lang === 'id' ? 'Role & Masa Aktif' : 'Role & Expiry',
    regDate: lang === 'id' ? 'Daftar:' : 'Reg:',
    manageRoleBtn: lang === 'id' ? 'Kelola Akses' : 'Manage Access',
    manageRoleTitle: lang === 'id' ? 'Kelola Langganan' : 'Manage Subscription',
    manageRoleLabel: (name) => lang === 'id' ? `Pilih Role Baru untuk ${name}:` : `Select New Role for ${name}:`,
    roleFree: lang === 'id' ? 'Pengguna' : 'User',
    roleAdmin: lang === 'id' ? 'ADMIN' : 'ADMIN',
    roleUpdated: lang === 'id' ? 'Akses diperbarui.' : 'Access updated.',
    roleFailed: lang === 'id' ? 'Gagal mengubah akses.' : 'Failed to update access.',
    // Promos View
    // Modal Promo
    // Blog View
    colBlogTitle: lang === 'id' ? 'Judul Artikel' : 'Article Title',
    colAuthor: lang === 'id' ? 'Penulis' : 'Author',
    emptyBlog: lang === 'id' ? 'Belum ada artikel.' : 'No articles yet.',
    statPublished: lang === 'id' ? 'Published' : 'Published',
    statScheduled: lang === 'id' ? 'Terjadwal' : 'Scheduled',
    statDraft: lang === 'id' ? 'Draf' : 'Draft',
    // Modal Blog
    blogModalAdd: lang === 'id' ? 'Tulis Artikel Baru' : 'Write New Article',
    blogModalEdit: lang === 'id' ? 'Edit Artikel' : 'Edit Article',
    blogSlugLabel: lang === 'id' ? 'Alamat artikel (slug) * — tanpa spasi' : 'URL Slug * (No spaces)',
    blogCoverLabel: lang === 'id' ? 'Cover Image' : 'Cover Image',
    blogStatusLabel: lang === 'id' ? 'Status publikasi' : 'Publish Status',
    optPubNow: lang === 'id' ? 'Terbitkan sekarang' : 'Publish Now',
    optSaveDraft: lang === 'id' ? 'Simpan sebagai draf' : 'Save as Draft',
    saveBlogBtn: lang === 'id' ? 'Simpan Artikel' : 'Save Article',
    blogSaved: lang === 'id' ? 'Artikel disimpan.' : 'Article saved.',
    delBlogAsk: lang === 'id' ? 'Hapus Artikel?' : 'Delete Article?',
    blogCategoryModalAdd: lang === 'id' ? 'Tambah Kategori Blog' : 'Add Blog Category',
    blogCategoryModalEdit: lang === 'id' ? 'Edit Kategori Blog' : 'Edit Blog Category',
    blogCategorySaved: lang === 'id' ? 'Kategori blog disimpan.' : 'Blog category saved.',
    delBlogCategoryAsk: lang === 'id' ? 'Hapus Kategori Blog?' : 'Delete Blog Category?',
    emptyBlogCategory: lang === 'id' ? 'Belum ada kategori blog.' : 'No blog categories yet.',
    // Settings View
    setFaqTitle: lang === 'id' ? 'Pertanyaan Umum' : 'Website FAQ',
    setPayConfig: lang === 'id' ? 'Konfigurasi Pembayaran' : 'Payment Configuration',
    setManualTitle: lang === 'id' ? 'Transfer Manual' : 'Manual Transfer',
    setManualActive: lang === 'id' ? 'Aktifkan' : 'Enable',
    setBankName: lang === 'id' ? 'Nama Bank (Misal: BCA / Mandiri)' : 'Bank Name (e.g., BCA)',
    setAccName: lang === 'id' ? 'Atas Nama Rekening' : 'Account Holder Name',
    setAccNum: lang === 'id' ? 'Nomor Rekening' : 'Account Number',
    setBankLogo: lang === 'id' ? 'Logo Bank (Opsional)' : 'Bank Logo (Optional)',
    uploadImg: lang === 'id' ? 'Upload Gambar' : 'Upload Image',
    setInstTitle: lang === 'id' ? 'Gateway Instan (Midtrans)' : 'Instant Gateway (Midtrans)',
    setMidMode: lang === 'id' ? 'Mode Midtrans Aktif' : 'Active Midtrans Mode',
    setSandboxKeys: lang === 'id' ? 'Kredensial mode uji coba (Sandbox)' : 'Sandbox Credentials',
    setProductionKeys: lang === 'id' ? 'Credential Production' : 'Production Credentials',
    setMidClient: lang === 'id' ? 'Midtrans Client Key' : 'Midtrans Client Key',
    setMidServer: lang === 'id' ? 'Midtrans Server Key' : 'Midtrans Server Key',
    setSafetyTitle: lang === 'id' ? 'Keamanan Editor & Reviewer' : 'Editor & Reviewer Safety',
    setDemoLogin: lang === 'id' ? 'Aktifkan Login Akun Demo' : 'Enable Demo Account Login',
    setDemoOtp: lang === 'id' ? 'OTP Reviewer (6 digit)' : 'Reviewer OTP (6 digits)',
    setFeeTitle: lang === 'id' ? 'Pengaturan Metode & Biaya Layanan' : 'Method & Service Fee Settings',
    setFeeDesc: lang === 'id' ? 'Centang metode pembayaran yang ingin Anda sediakan ke pembeli. Anda dapat menyesuaikan biaya layanan (fee) yang akan dibebankan secara transparan ke pembeli.' : 'Check the payment methods you want to provide. You can transparently adjust the service fee charged to buyers.',
    savingSetBtn: lang === 'id' ? 'Menyimpan Pengaturan...' : 'Saving Settings...',
    setFailSave: lang === 'id' ? 'Gagal menyimpan' : 'Failed to save',
  };

  const adminPermissionSet = useMemo(() => new Set(Array.isArray(adminAccess?.permissions) ? adminAccess.permissions : []), [adminAccess]);
  const canAdmin = useCallback((permission) => {
    if (!permission) return true;
    if (['roles.create','roles.update','roles.delete','roles.assign'].includes(permission) && adminAccess?.isSuperAdmin !== true) return false;
    return adminAccess?.isSuperAdmin === true || adminPermissionSet.has('*') || adminPermissionSet.has(permission);
  }, [adminAccess?.isSuperAdmin, adminPermissionSet]);
  const pendingProofs = usePendingProofsV16d(!!adminAccess && canAdmin('transactions.view') && canAdmin('payments.review') && !user?.isDemo, adminUserId, location.key);
  const canOpenAdminTab = useCallback((tab) => ADMIN_TAB_ORDER.includes(tab) && canAdmin(ADMIN_TAB_PERMISSIONS[tab]), [canAdmin]);

  const permissionGroups = useMemo(() => {
    const groups = new Map();
    (adminPermissions || []).forEach((permission) => {
      const key = String(permission?.module || 'other');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(permission);
    });
    return Array.from(groups.entries()).map(([module, permissions]) => ({
      module,
      permissions: permissions.slice().sort((a, b) => String(a.action).localeCompare(String(b.action)))
    }));
  }, [adminPermissions]);

  const adminPageTitle = (sectionTitle ? navigationTitle(location.pathname,lang==='en',sectionTitle) : '') || ({
    users: t.titleUsers, blog: t.titleBlog, blogCategories: t.titleBlogCategories,
    demo: t.titleDemo,
    faqs: t.titleFaq, emailLogs: t.titleEmailLogs, partners: lang === 'id' ? 'Kelola Mitra' : 'Manage Partners', settings: t.titleSettings, roles: t.titleRoles
  })[activeTab] || t.adminPanel;
  const metaTitle = `${adminPageTitle} | Admin ${adminBrand}`;

  useEffect(() => {
    if (!user) return;
    if (user.role !== 'ADMIN') return;
    let active = true;
    setAdminAccessLoading(true);
    api.get('/admin/access')
      .then((res) => {
        if (!active) return;
        setAdminAccess(res.data?.access || { role: null, isSuperAdmin: false, permissions: [] });
      })
      .catch((error) => {
        console.error('Gagal memuat permission admin:', error);
        if (active) setAdminAccess({ role: null, isSuperAdmin: false, permissions: [] });
      })
      .finally(() => { if (active) setAdminAccessLoading(false); });
    return () => { active = false; };
  }, [user?.id, user?.role]);

  useEffect(()=>{const tab=new URLSearchParams(location.search).get('tab')||location.state?.adminTab;if(ADMIN_TAB_ORDER.includes(tab))setActiveTab(tab);},[location.key]);

  useEffect(() => {
    if (adminAccessLoading || !adminAccess) return;
    if (canOpenAdminTab(activeTab)) return;
    const firstAllowed = ADMIN_TAB_ORDER.find((tab) => canOpenAdminTab(tab));
    if (firstAllowed) setActiveTab(firstAllowed);
  }, [adminAccessLoading, adminAccess, activeTab, canOpenAdminTab]);

  useEffect(() => { const handler = setTimeout(() => { setDebouncedSearch(searchQuery); setCurrentPage(1); }, 350); return () => clearTimeout(handler); }, [searchQuery]);
  useEffect(() => { setCurrentPage(1); }, [tablePageSize]);

  const activeTabUsesServerDataTable = ADMIN_SERVER_DATATABLE_TABS.includes(activeTab);
  const serverTableSearch = activeTabUsesServerDataTable ? debouncedSearch : '';
  const serverTablePage = activeTabUsesServerDataTable ? currentPage : 1;
  const serverTablePageSize = activeTabUsesServerDataTable ? tablePageSize : 20;

  const fetchData = useCallback(async () => {
    if (startOps) return;
    if (isEmbeddedAdmin || adminUserId == null || adminUserRoleValue !== 'ADMIN' || adminAccessLoading || !adminAccess) return;
    if (!canOpenAdminTab(activeTab)) return;
    const requestRevision = ++fetchDataRevision.current;
    setIsLoading(true);
    try {
      if (activeTab === 'users') {
        const res = await api.get(`/admin/users?page=${serverTablePage}&limit=${serverTablePageSize}&role=${encodeURIComponent(adminUserRole)}&accountType=${encodeURIComponent(adminAccountType)}&search=${encodeURIComponent(serverTableSearch)}`);
        if (requestRevision !== fetchDataRevision.current) return;
        setUserRoleCounts(res.data?.counts || {});
        const users = responseArray(res.data, 'users');
        const pagination = res.data?.pagination || res.data?.data?.pagination || {};
        setUsersList(users);
        if (canAdmin('roles.assign') || canAdmin('roles.view')) {
          try {
            const rolesRes = await api.get('/admin/roles');
            if (requestRevision !== fetchDataRevision.current) return;
            setAdminRoles(Array.isArray(rolesRes.data?.roles) ? rolesRes.data.roles : []);
            setAdminPermissions(Array.isArray(rolesRes.data?.permissions) ? rolesRes.data.permissions : []);
          } catch (roleError) { console.error('Gagal memuat management role:', roleError); }
        }
        if (requestRevision !== fetchDataRevision.current) return;
        setTotalPages(Math.max(1, Number(pagination.totalPages) || 1));
        setTotalItems(Number.isFinite(Number(pagination.total)) ? Number(pagination.total) : users.length);
      }
      else if (activeTab === 'blog') {
        const [postsRes, categoriesRes] = await Promise.all([
          api.get('/admin/blog'),
          api.get('/admin/blog/categories')
        ]);
        if (requestRevision !== fetchDataRevision.current) return;
        const posts = responseArray(postsRes.data, 'posts');
        const categories = responseArray(categoriesRes.data, 'categories');
        setBlogList(posts);
        setBlogCategories(categories);
        setTotalPages(1);
        setTotalItems(posts.length);
      }
      else if (activeTab === 'blogCategories') {
        const res = await api.get('/admin/blog/categories');
        if (requestRevision !== fetchDataRevision.current) return;
        const categories = responseArray(res.data, 'categories');
        setBlogCategories(categories);
        setTotalPages(1);
        setTotalItems(categories.length);
      }
      else if (activeTab === 'demo') {
        const res = await api.get('/admin/demo-users');
        if (requestRevision !== fetchDataRevision.current) return;
        const demoUsers = responseArray(res.data, 'users');
        setDemoUsersList(demoUsers);
        setTotalPages(1);
        setTotalItems(demoUsers.length);
      }
      else if (activeTab === 'faqs') {
         const faqRes = await api.get('/admin/faqs');
        if (requestRevision !== fetchDataRevision.current) return;
         const faqRows = Array.isArray(faqRes.data?.items) ? faqRes.data.items : [];
         setFaqItems(faqRows);
         setTotalPages(1);
         setTotalItems(faqRows.length);
      }
      else if (activeTab === 'roles') {
        const res = await api.get('/admin/roles');
        if (requestRevision !== fetchDataRevision.current) return;
        const roles = Array.isArray(res.data?.roles) ? res.data.roles : [];
        const permissions = Array.isArray(res.data?.permissions) ? res.data.permissions : [];
        setAdminRoles(roles);
        setAdminPermissions(permissions);
        setTotalPages(1);
        setTotalItems(roles.length);
      }
      else if (activeTab === 'emailLogs') {
        const res = await api.get('/admin/email-logs', {
          params: {
            page: serverTablePage,
            limit: serverTablePageSize,
            search: serverTableSearch || undefined,
            status: emailLogStatus || undefined,
            channel: emailLogChannel || undefined,
            siteCode:emailLogSite||undefined,emailCategory:emailLogCategory||undefined
          }
        });
        if (requestRevision !== fetchDataRevision.current) return;
        const logs = Array.isArray(res.data?.logs) ? res.data.logs : [];
        const pagination = res.data?.pagination || {};
        setEmailLogsList(logs);
        setEmailLogSummary(res.data?.summary || { windowDays: 30, counts: {}, quota: null });
        setEmailWebhookConfigured(res.data?.webhookConfigured === true);
        setCentralEmailEnabled(res.data?.centralEmailEnabled===true);
        setTotalPages(Math.max(1, Number(pagination.totalPages) || 1));
        setTotalItems(Number.isFinite(Number(pagination.total)) ? Number(pagination.total) : logs.length);
      }
      else if (activeTab === 'settings') {
         setSettingsReady(false);setSettingsFetchError('');
         const res = await api.get('/admin/settings');
         if(requestRevision!==fetchDataRevision.current)return;
         if(!Array.isArray(res.data?.settings))throw Error('Respons pengaturan tidak valid.');
         setTotalPages(1);
         setTotalItems(0);
         const dbSettings = asSafeArray(res.data?.settings);
         const getVal = (k, def) => { const f = dbSettings.find(x => x.key === k); const value=f?f.value:def; return ['SITE_LOGO_LIGHT','SITE_LOGO_DARK','SITE_LOGO_ICON'].includes(k)?({'/brand/papermob-logo-light.png':'/brand/lokerbumiayu-logo-light.png','/brand/papermob-logo-dark.png':'/brand/lokerbumiayu-logo-dark.png','/brand/papermob-icon.png':'/brand/lokerbumiayu-icon.png'})[value]||value:value; };
         const getBool = (k, def) => getVal(k, def.toString()) === 'true';
         const rawMode = String(getVal('MIDTRANS_MODE', '')).trim().toLowerCase();
         const mode = ['sandbox', 'production'].includes(rawMode) ? rawMode : '';
         setLoadedMidtransMode(mode);
         
         let parsedFees = {};
         try {
           const dbFeesStr = getVal('MIDTRANS_FEES', '{}');
           parsedFees = JSON.parse(dbFeesStr);
           if (Array.isArray(parsedFees)) parsedFees = {}; 
         } catch(e) { parsedFees = {}; }

         // Normalisasi row lama: beberapa database lama hanya menyimpan active/value
         // tanpa type/fixedValue. Jangan biarkan nilai legacy itu membuat Save gagal.
         const finalFees = normalizeAdminPaymentFees(parsedFees);

         setSettingsForm({




            siteBrandName: getVal('SITE_BRAND_NAME', 'LokerBumiayu'),
            companyName: getVal('SITE_COMPANY_NAME', 'PT Loker Digital Vision'),
            siteTitle: getVal('SITE_TITLE', 'LokerBumiayu'),
            seoTitle: getVal('SITE_SEO_TITLE', ''),
            seoTitleEn: getVal('SITE_SEO_TITLE_EN', getVal('SITE_SEO_TITLE', '')),
            seoDescription: getVal('SITE_SEO_DESCRIPTION', ''),
            seoDescriptionEn: getVal('SITE_SEO_DESCRIPTION_EN', getVal('SITE_SEO_DESCRIPTION', '')),
            seoKeywords: getVal('SITE_SEO_KEYWORDS', ''),
            seoKeywordsEn: getVal('SITE_SEO_KEYWORDS_EN', getVal('SITE_SEO_KEYWORDS', '')),
            seoImage: getVal('SITE_SEO_IMAGE', '/og-thumbnail.png'), seoImageFile: null,
            logoLight: getVal('SITE_LOGO_LIGHT', '/brand/lokerbumiayu-logo-light.png'), logoLightFile: null,
            logoDark: getVal('SITE_LOGO_DARK', '/brand/lokerbumiayu-logo-dark.png'), logoDarkFile: null,
            logoIcon: getVal('SITE_LOGO_ICON', '/brand/lokerbumiayu-icon.png'), logoIconFile: null,
            sitePhone: getVal('SITE_PHONE', ''),
            siteEmail: getVal('SITE_EMAIL', ''),
            footerDescriptionId: getVal('SITE_FOOTER_DESCRIPTION_ID', 'Portal informasi lowongan kerja dan karier Indonesia.'),
            footerDescriptionEn: getVal('SITE_FOOTER_DESCRIPTION_EN', 'Indonesian job and career information portal.'),
            footerCopyrightText: getVal('SITE_FOOTER_COPYRIGHT_TEXT', 'LokerBumiayu'),
            companyUrl: getVal('SITE_COMPANY_URL', 'https://divinesia.co.id'),
            divinesiaSocialFacebook: getVal('DIVINESIA_SOCIAL_FACEBOOK', ''),
            divinesiaSocialX: getVal('DIVINESIA_SOCIAL_X', ''),
            divinesiaSocialInstagram: getVal('DIVINESIA_SOCIAL_INSTAGRAM', ''),
            divinesiaSocialTiktok: getVal('DIVINESIA_SOCIAL_TIKTOK', ''),
            divinesiaSocialLinkedin: getVal('DIVINESIA_SOCIAL_LINKEDIN', ''),
            divinesiaSocialYoutube: getVal('DIVINESIA_SOCIAL_YOUTUBE', ''),
            divinesiaSocialTelegram: getVal('DIVINESIA_SOCIAL_TELEGRAM', ''),
            canonicalUrl: getVal('SITE_CANONICAL_URL', ''),
            googleAnalyticsEnabled: getBool('GOOGLE_ANALYTICS_ENABLED', true),
            googleAnalyticsId: getVal('GOOGLE_ANALYTICS_MEASUREMENT_ID', ''),
            googleAdsEnabled: getBool('GOOGLE_ADS_ENABLED', false),
            googleAdsId: getVal('GOOGLE_ADS_CONVERSION_ID', ''),
            googleAdsSignupLabel:getVal('GOOGLE_ADS_SIGNUP_LABEL',''),googleAdsPurchaseLabel:getVal('GOOGLE_ADS_PURCHASE_LABEL',''),adsenseEnabled:getBool('GOOGLE_ADSENSE_ENABLED',false),adsensePublisherId:getVal('GOOGLE_ADSENSE_PUBLISHER_ID',''),adsenseJobSlot:getVal('GOOGLE_ADSENSE_JOB_SLOT',''),adsenseArticleSlot:getVal('GOOGLE_ADSENSE_ARTICLE_SLOT',''),





            manualActive: getBool('PAYMENT_MANUAL_ACTIVE', false),
            manualBank: getVal('PAYMENT_MANUAL_BANK', ''),
            manualName: getVal('PAYMENT_MANUAL_NAME', ''),
            manualNumber: getVal('PAYMENT_MANUAL_NUMBER', ''),
            manualLogoUrl: getVal('PAYMENT_MANUAL_LOGO', ''),
            manualLogoFile: null,
            instantActive: getBool('PAYMENT_INSTANT_ACTIVE', false),
            midtransMode: mode,
            midtransSandboxServerKey: getVal('MIDTRANS_SANDBOX_SERVER_KEY', ''),
            midtransSandboxSignatureSecretKey: getVal('MIDTRANS_SANDBOX_SIGNATURE_SECRET_KEY', ''),
            midtransSandboxClientKey: getVal('MIDTRANS_SANDBOX_CLIENT_KEY', ''),
            midtransProductionServerKey: getVal('MIDTRANS_PRODUCTION_SERVER_KEY', ''),
            midtransProductionSignatureSecretKey: getVal('MIDTRANS_PRODUCTION_SIGNATURE_SECRET_KEY', ''),
            midtransProductionClientKey: getVal('MIDTRANS_PRODUCTION_CLIENT_KEY', ''),
            demoLoginEnabled: getBool('DEMO_LOGIN_ENABLED', false),
            demoLoginOtp: getVal('DEMO_LOGIN_OTP', ''),

            midtransFees: finalFees 
         });
         setSettingsReady(true);
      }
    } catch (err) { console.error(err); if(activeTab==='settings'&&requestRevision===fetchDataRevision.current){setSettingsReady(false);setSettingsFetchError(err.response?.data?.message||err.message||'Gagal memuat pengaturan.');} } finally { if (requestRevision === fetchDataRevision.current) setIsLoading(false); }
  }, [adminUserId, adminUserRoleValue, activeTab, serverTablePage, serverTableSearch, serverTablePageSize, adminUserRole, adminAccountType, emailLogStatus, emailLogChannel, emailLogSite,emailLogCategory, adminAccessLoading, adminAccess, canOpenAdminTab, canAdmin, isEmbeddedAdmin,startOps]);

  useEffect(() => {
    void fetchData();
    // Ignore pending responses after an actual identity, permission, or tab change.
    return () => { fetchDataRevision.current += 1; };
  }, [fetchData]);

  const openEmailLogDetail = async (row) => {
    if (!row?.id || emailLogDetailLoading) return;
    setEmailLogDetailLoading(true);
    try {
      const res = await api.get(`/admin/email-logs/${row.id}`);
      setSelectedEmailLog(res.data?.log || row);
      setEmailWebhookConfigured(res.data?.webhookConfigured === true);
    } catch (error) {
      console.error('Gagal memuat detail email log:', error);
      Swal.fire(t.errorMsg, getApiErrorMessage(error, lang === 'id' ? 'Gagal memuat detail email.' : 'Failed to load email details.'), 'error');
    } finally {
      setEmailLogDetailLoading(false);
    }
  };

  const openNewAdminRole = () => {
    setEditingAdminRoleId(null);
    setAdminRoleForm({ name: '', code: '', description: '', permissions: [] });
    setShowAdminRoleModal(true);
  };

  const openEditAdminRole = (role) => {
    if (!role || role.isSuperAdmin) return;
    setEditingAdminRoleId(role.id);
    setAdminRoleForm({
      name: role.name || '',
      code: role.code || '',
      description: role.description || '',
      permissions: Array.isArray(role.permissions) ? role.permissions : []
    });
    setShowAdminRoleModal(true);
  };

  const toggleAdminRolePermission = (code) => {
    setAdminRoleForm((current) => {
      const set = new Set(current.permissions || []);
      if (set.has(code)) set.delete(code); else set.add(code);
      return { ...current, permissions: Array.from(set) };
    });
  };

  const saveAdminRole = async () => {
    if (isSavingAdminRole) return;
    const name = String(adminRoleForm.name || '').trim();
    if (!name) return Swal.fire({ icon: 'warning', title: lang === 'id' ? 'Nama role wajib diisi' : 'Role name is required' });
    setIsSavingAdminRole(true);
    try {
      const payload = {
        name,
        code: String(adminRoleForm.code || name),
        description: String(adminRoleForm.description || '').trim(),
        permissions: Array.from(new Set(adminRoleForm.permissions || []))
      };
      if (editingAdminRoleId) await api.put(`/admin/roles/${editingAdminRoleId}`, payload);
      else await api.post('/admin/roles', payload);
      setShowAdminRoleModal(false);
      await fetchData();
      Swal.fire({ toast: true, position: 'bottom-end', timer: 1800, showConfirmButton: false, icon: 'success', title: lang === 'id' ? 'Management role disimpan.' : 'Management role saved.' });
    } catch (error) {
      Swal.fire({ icon: 'error', title: lang === 'id' ? 'Gagal menyimpan role' : 'Failed to save role', text: getApiErrorMessage(error) });
    } finally { setIsSavingAdminRole(false); }
  };

  const deleteAdminRole = async (role) => {
    if (!role?.id || role.isSystem) return;
    const result = await Swal.fire({
      icon: 'warning',
      title: lang === 'id' ? `Hapus role ${htmlEscape(role.name)}?` : `Delete ${htmlEscape(role.name)} role?`,
      text: lang === 'id' ? 'Role hanya dapat dihapus jika sudah tidak dipakai admin.' : 'A role can only be deleted after no admin uses it.',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: lang === 'id' ? 'Hapus' : 'Delete'
    });
    if (!result.isConfirmed) return;
    try { await api.delete(`/admin/roles/${role.id}`); await fetchData(); }
    catch (error) { Swal.fire({ icon: 'error', title: lang === 'id' ? 'Permintaan Gagal' : 'Request Failed', text: lang === 'en' ? (error?.response?.data?.messageEn || 'Please try again.') : (error?.response?.data?.message || error.message) }); }
  };

  const assignManagementRole = async (targetUser) => {
    if (!targetUser?.id || targetUser.role !== 'ADMIN') return;
    let latestRoles = adminRoles;
    if (!latestRoles.length) {
      try {
        const roleRes = await api.get('/admin/roles');
        latestRoles = Array.isArray(roleRes.data?.roles) ? roleRes.data.roles : [];
        setAdminRoles(latestRoles);
      } catch (error) { return Swal.fire({ icon: 'error', title: lang === 'id' ? 'Permintaan Gagal' : 'Request Failed', text: lang === 'en' ? (error?.response?.data?.messageEn || 'Please try again.') : (error?.response?.data?.message || error.message) }); }
    }
    const options = Object.fromEntries(latestRoles.map((role) => [String(role.id), `${role.name}${role.isSuperAdmin ? ' • SUPER ADMIN' : ''}`]));
    const result = await Swal.fire({
      title: lang === 'id' ? 'Tetapkan Management Role' : 'Assign Management Role',
      html: `<div style="font-size:13px;color:#64748b;margin-bottom:8px">${htmlEscape(targetUser.namaLengkap || targetUser.email || '')}</div>`,
      input: 'select',
      inputOptions: options,
      inputValue: targetUser.adminRoleId ? String(targetUser.adminRoleId) : '',
      showCancelButton: true,
      confirmButtonColor: '#08076d',
      confirmButtonText: lang === 'id' ? 'Simpan' : 'Save',
      inputValidator: (value) => !value ? (lang === 'id' ? 'Pilih management role.' : 'Select a management role.') : undefined
    });
    if (!result.isConfirmed) return;
    try {
      await api.put(`/admin/users/${targetUser.id}/admin-role`, { adminRoleId: Number(result.value) });
      await fetchData();
    } catch (error) { Swal.fire({ icon: 'error', title: lang === 'id' ? 'Permintaan Gagal' : 'Request Failed', text: lang === 'en' ? (error?.response?.data?.messageEn || 'Please try again.') : (error?.response?.data?.message || error.message) }); }
  };



  

  // === EFEK PENCARIAN ALAMAT GUDANG (ORIGIN) ===
  

  

  

  
  // ============================================

  const swalInputClass = theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-300 text-gray-900';


  const handleSaveSettings = async () => {
    const section = settingsSection;
    if (!settingsReady || !canAdmin('settings.update') || !section || !ADMIN_SETTINGS_KEYS[section]) return;
    const isPaymentSection = section === 'payments';
    const normalizedPaymentFees = normalizeAdminPaymentFees(settingsForm.midtransFees);
    if (isPaymentSection && settingsForm.instantActive && !['sandbox', 'production'].includes(settingsForm.midtransMode)) {
      return Swal.fire(t.warningTitle, lang === 'id' ? 'Pilih mode uji coba atau pembayaran nyata Midtrans sebelum mengaktifkan pembayaran instan.' : 'Choose Midtrans Sandbox or Production before enabling instant payments.', 'warning');
    }
    const activeServerKey = settingsForm.midtransMode === 'production' ? settingsForm.midtransProductionServerKey : settingsForm.midtransSandboxServerKey;
    const activeClientKey = settingsForm.midtransMode === 'production' ? settingsForm.midtransProductionClientKey : settingsForm.midtransSandboxClientKey;
    if (isPaymentSection && settingsForm.instantActive && (!activeServerKey || !activeClientKey)) {
      return Swal.fire(t.warningTitle, lang === 'id' ? `Credential Midtrans ${settingsForm.midtransMode.toUpperCase()} belum lengkap.` : `Midtrans ${settingsForm.midtransMode.toUpperCase()} credentials are incomplete.`, 'warning');
    }
    if (isPaymentSection && settingsForm.manualActive && (!String(settingsForm.manualBank || '').trim() || !String(settingsForm.manualName || '').trim() || !String(settingsForm.manualNumber || '').trim())) {
      return Swal.fire(t.warningTitle, lang === 'id' ? 'Lengkapi nama bank, nama pemilik rekening, dan nomor rekening sebelum mengaktifkan transfer manual.' : 'Complete the bank name, account holder, and account number before enabling manual transfer.', 'warning');
    }
    if (isPaymentSection && settingsForm.instantActive && !Object.values(normalizedPaymentFees).some((rule) => rule?.active === true)) {
      return Swal.fire(t.warningTitle, lang === 'id' ? 'Aktifkan minimal satu metode pembayaran instan beserta aturan fee-nya.' : 'Enable at least one instant payment method and its fee rule.', 'warning');
    }
    if (section === 'security' && settingsForm.demoLoginEnabled && settingsForm.demoLoginOtp !== SECRET_MASK && !/^\d{6}$/.test(String(settingsForm.demoLoginOtp || ''))) {
      return Swal.fire(t.warningTitle, lang === 'id' ? 'OTP Reviewer harus tepat 6 digit sebelum login demo diaktifkan.' : 'Reviewer OTP must be exactly 6 digits before demo login is enabled.', 'warning');
    }
    if (isPaymentSection && loadedMidtransMode !== 'production' && settingsForm.midtransMode === 'production') {
      const confirmProduction = await Swal.fire({
        title: lang === 'id' ? 'Aktifkan Midtrans Production?' : 'Enable Midtrans Production?',
        text: lang === 'id' ? 'Pembayaran pengguna biasa akan menggunakan transaksi nyata. Pastikan Production Client Key dan Server Key sudah benar.' : 'Normal-user checkout will use live transactions. Make sure the Production Client Key and Server Key are correct.',
        icon: 'warning', showCancelButton: true, confirmButtonColor: '#ef4444', confirmButtonText: lang === 'id' ? 'Ya, aktifkan Production' : 'Yes, enable Production'
      });
      if (!confirmProduction.isConfirmed) return;
    }
    const seoPairs = [
      ['SEO Title', settingsForm.seoTitle, settingsForm.seoTitleEn],
      ['SEO Description', settingsForm.seoDescription, settingsForm.seoDescriptionEn],
      ['SEO Keywords', settingsForm.seoKeywords, settingsForm.seoKeywordsEn],
    ];
    const missingSeoPair = seoPairs.find(([, idValue, enValue]) => {
      const idText = String(idValue || '').trim();
      const enText = String(enValue || '').trim();
      return Boolean(idText || enText) && (!idText || !enText);
    });
    if (section === 'seo' && missingSeoPair) {
      return Swal.fire(t.warningTitle, lang === 'id' ? `${missingSeoPair[0]} wajib lengkap dalam Bahasa Indonesia dan Inggris.` : `${missingSeoPair[0]} must be complete in Indonesian and English.`, 'warning');
    }
    // Hindari konfigurasi URL sosial yang keliru sebelum dikirim ke API.
    const socialDomains = [
      ['Facebook', settingsForm.divinesiaSocialFacebook, ['facebook.com', 'fb.com']],
      ['X', settingsForm.divinesiaSocialX, ['x.com', 'twitter.com']],
      ['Instagram', settingsForm.divinesiaSocialInstagram, ['instagram.com']],
      ['TikTok', settingsForm.divinesiaSocialTiktok, ['tiktok.com']],
      ['LinkedIn', settingsForm.divinesiaSocialLinkedin, ['linkedin.com']],
      ['YouTube', settingsForm.divinesiaSocialYoutube, ['youtube.com', 'youtu.be']],
      ['Telegram', settingsForm.divinesiaSocialTelegram, ['t.me', 'telegram.me']]
    ];
    for (const [label, raw, hosts] of (section === 'social' ? socialDomains : [])) {
      if (!String(raw || '').trim()) continue;
      let url;
      try { url = new URL(String(raw).trim()); } catch { url = null; }
      if (!url || url.protocol !== 'https:' || url.username || url.password || url.port ||
          !hosts.some(host => url.hostname.toLowerCase() === host || url.hostname.toLowerCase().endsWith(`.${host}`))) {
        return Swal.fire(t.warningTitle, `${label}: ${lang === 'id' ? 'Gunakan URL HTTPS akun resmi.' : 'Enter an official HTTPS account URL.'}`, 'warning');
      }
    }
    if (section === 'identity') {
      const companyLink = String(settingsForm.companyUrl || '').trim();
      if (companyLink) {
        let safe = false;
        try {
          const parsed = new URL(companyLink);
          safe = parsed.protocol === 'https:' && !parsed.username && !parsed.password && (!parsed.port || parsed.port === '443');
        } catch (_) { /* Invalid URL */ }
        if (!safe) return Swal.fire(t.warningTitle, lang === 'id' ? 'URL perusahaan harus menggunakan HTTPS yang valid.' : 'Company URL must be a valid HTTPS address.', 'warning');
      }
      if ([settingsForm.footerDescriptionId, settingsForm.footerDescriptionEn, settingsForm.footerCopyrightText].some(value => /[<>]/.test(String(value || '')))) {
        return Swal.fire(t.warningTitle, lang === 'id' ? 'Teks footer tidak boleh berisi HTML.' : 'Footer text cannot contain HTML.', 'warning');
      }
    }
    const googleAnalyticsId = String(settingsForm.googleAnalyticsId || '').trim().toUpperCase();
    const googleAdsId = String(settingsForm.googleAdsId || '').trim().toUpperCase();
    if (section === 'analytics' && googleAnalyticsId && !/^G-[A-Z0-9]{6,20}$/.test(googleAnalyticsId)) {
      return Swal.fire(t.warningTitle, lang === 'id' ? 'Measurement ID GA4 harus berformat G-XXXXXXXX.' : 'GA4 Measurement ID must have format G-XXXXXXXX.', 'warning');
    }
    if (section === 'analytics' && googleAdsId && !/^AW-\d{6,20}$/.test(googleAdsId)) {
      return Swal.fire(t.warningTitle, lang === 'id' ? 'Google Ads Conversion ID harus berformat AW-XXXXXXXX.' : 'Google Ads Conversion ID must have format AW-XXXXXXXX.', 'warning');
    }
    if (section === 'analytics' && settingsForm.googleAnalyticsEnabled && !googleAnalyticsId) {
      return Swal.fire(t.warningTitle, lang === 'id' ? 'Isi Measurement ID sebelum mengaktifkan Google Analytics.' : 'Enter the Measurement ID before enabling Google Analytics.', 'warning');
    }
    if (section === 'analytics' && settingsForm.googleAdsEnabled && !googleAdsId) {
      return Swal.fire(t.warningTitle, lang === 'id' ? 'Isi Conversion ID sebelum mengaktifkan Google Ads.' : 'Enter the Conversion ID before enabling Google Ads.', 'warning');
    }
    setIsSavingSettings(true);
    try {
      const uploadImage = async (file, currentUrl) => {
        if (!file) return currentUrl || '';
        const formData = new FormData();
        formData.append('image', file);
        const uploadRes = await api.post('/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
        return uploadRes.data.imageUrl;
      };
      const [finalLogoUrl, finalSeoImage, finalLogoLight, finalLogoDark, finalLogoIcon] = await Promise.all([
        section === 'payments' ? uploadImage(settingsForm.manualLogoFile, settingsForm.manualLogoUrl) : settingsForm.manualLogoUrl,
        section === 'seo' ? uploadImage(settingsForm.seoImageFile, settingsForm.seoImage) : settingsForm.seoImage,
        section === 'identity' ? uploadImage(settingsForm.logoLightFile, settingsForm.logoLight) : settingsForm.logoLight,
        section === 'identity' ? uploadImage(settingsForm.logoDarkFile, settingsForm.logoDark) : settingsForm.logoDark,
        section === 'identity' ? uploadImage(settingsForm.logoIconFile, settingsForm.logoIcon) : settingsForm.logoIcon,
      ]);

      const payload = {
        settings: [




          { key: 'SITE_BRAND_NAME', value: settingsForm.siteBrandName },
          { key: 'SITE_COMPANY_NAME', value: settingsForm.companyName },
          { key: 'SITE_TITLE', value: settingsForm.siteTitle },
          { key: 'SITE_SEO_TITLE', value: settingsForm.seoTitle },
          { key: 'SITE_SEO_TITLE_EN', value: settingsForm.seoTitleEn },
          { key: 'SITE_SEO_DESCRIPTION', value: settingsForm.seoDescription },
          { key: 'SITE_SEO_DESCRIPTION_EN', value: settingsForm.seoDescriptionEn },
          { key: 'SITE_SEO_KEYWORDS', value: settingsForm.seoKeywords },
          { key: 'SITE_SEO_KEYWORDS_EN', value: settingsForm.seoKeywordsEn },
          { key: 'SITE_SEO_IMAGE', value: finalSeoImage },
          { key: 'SITE_LOGO_LIGHT', value: finalLogoLight },
          { key: 'SITE_LOGO_DARK', value: finalLogoDark },
          { key: 'SITE_LOGO_ICON', value: finalLogoIcon },
          { key: 'SITE_PHONE', value: settingsForm.sitePhone },
          { key: 'SITE_EMAIL', value: settingsForm.siteEmail },
          { key: 'SITE_FOOTER_DESCRIPTION_ID', value: settingsForm.footerDescriptionId },
          { key: 'SITE_FOOTER_DESCRIPTION_EN', value: settingsForm.footerDescriptionEn },
          { key: 'SITE_FOOTER_COPYRIGHT_TEXT', value: settingsForm.footerCopyrightText },
          { key: 'SITE_COMPANY_URL', value: String(settingsForm.companyUrl || '').trim() },
          { key: 'DIVINESIA_SOCIAL_FACEBOOK', value: settingsForm.divinesiaSocialFacebook },
          { key: 'DIVINESIA_SOCIAL_X', value: settingsForm.divinesiaSocialX },
          { key: 'DIVINESIA_SOCIAL_INSTAGRAM', value: settingsForm.divinesiaSocialInstagram },
          { key: 'DIVINESIA_SOCIAL_TIKTOK', value: settingsForm.divinesiaSocialTiktok },
          { key: 'DIVINESIA_SOCIAL_LINKEDIN', value: settingsForm.divinesiaSocialLinkedin },
          { key: 'DIVINESIA_SOCIAL_YOUTUBE', value: settingsForm.divinesiaSocialYoutube },
          { key: 'DIVINESIA_SOCIAL_TELEGRAM', value: settingsForm.divinesiaSocialTelegram },
          { key: 'SITE_CANONICAL_URL', value: settingsForm.canonicalUrl },
          { key: 'GOOGLE_ANALYTICS_ENABLED', value: settingsForm.googleAnalyticsEnabled.toString() },
          { key: 'GOOGLE_ANALYTICS_MEASUREMENT_ID', value: googleAnalyticsId },
          { key: 'GOOGLE_ADS_ENABLED', value: settingsForm.googleAdsEnabled.toString() },
          { key: 'GOOGLE_ADS_CONVERSION_ID', value: googleAdsId },
          ...[['GOOGLE_ADS_SIGNUP_LABEL','googleAdsSignupLabel'],['GOOGLE_ADS_PURCHASE_LABEL','googleAdsPurchaseLabel'],['GOOGLE_ADSENSE_ENABLED','adsenseEnabled'],['GOOGLE_ADSENSE_PUBLISHER_ID','adsensePublisherId'],['GOOGLE_ADSENSE_JOB_SLOT','adsenseJobSlot'],['GOOGLE_ADSENSE_ARTICLE_SLOT','adsenseArticleSlot']].map(([key,f])=>({key,value:String(settingsForm[f]??'')})),





          { key: 'PAYMENT_MANUAL_ACTIVE', value: settingsForm.manualActive.toString() },
          { key: 'PAYMENT_MANUAL_BANK', value: settingsForm.manualBank },
          { key: 'PAYMENT_MANUAL_NAME', value: settingsForm.manualName },
          { key: 'PAYMENT_MANUAL_NUMBER', value: settingsForm.manualNumber },
          { key: 'PAYMENT_MANUAL_LOGO', value: finalLogoUrl },
          { key: 'PAYMENT_INSTANT_ACTIVE', value: settingsForm.instantActive.toString() },
          { key: 'MIDTRANS_MODE', value: settingsForm.midtransMode },
          { key: 'MIDTRANS_SANDBOX_SERVER_KEY', value: settingsForm.midtransSandboxServerKey },
          { key: 'MIDTRANS_SANDBOX_SIGNATURE_SECRET_KEY', value: settingsForm.midtransSandboxSignatureSecretKey },
          { key: 'MIDTRANS_SANDBOX_CLIENT_KEY', value: settingsForm.midtransSandboxClientKey },
          { key: 'MIDTRANS_PRODUCTION_SERVER_KEY', value: settingsForm.midtransProductionServerKey },
          { key: 'MIDTRANS_PRODUCTION_SIGNATURE_SECRET_KEY', value: settingsForm.midtransProductionSignatureSecretKey },
          { key: 'MIDTRANS_PRODUCTION_CLIENT_KEY', value: settingsForm.midtransProductionClientKey },
          { key: 'DEMO_LOGIN_ENABLED', value: settingsForm.demoLoginEnabled.toString() },
          { key: 'DEMO_LOGIN_OTP', value: settingsForm.demoLoginOtp },

          { key: 'MIDTRANS_FEES', value: JSON.stringify(normalizedPaymentFees) }
        ]
      };
      const allowedKeys = new Set(ADMIN_SETTINGS_KEYS[section]);
      const sectionPayload = { settings: payload.settings.filter(item => allowedKeys.has(item.key)) };
      if (!sectionPayload.settings.length) return;
      await api.put('/admin/settings', sectionPayload);
      useSiteConfigStore.getState().load({ force: true }).catch(() => {});
      if (isPaymentSection) setLoadedMidtransMode(settingsForm.midtransMode);
      setSettingsForm(prev => ({
        ...prev,
        ...(section === 'payments' ? { midtransFees: normalizedPaymentFees, manualLogoUrl: finalLogoUrl, manualLogoFile: null } : {}),
        ...(section === 'seo' ? { seoImage: finalSeoImage, seoImageFile: null } : {}),
        ...(section === 'identity' ? { logoLight: finalLogoLight, logoLightFile: null, logoDark: finalLogoDark, logoDarkFile: null, logoIcon: finalLogoIcon, logoIconFile: null } : {})
      }));
      Swal.fire({ title: t.successMsg, text: lang === 'id' ? 'Kategori pengaturan berhasil disimpan.' : 'Settings category saved successfully.', icon: 'success', timer: 1500, showConfirmButton: false });
    } catch (e) { Swal.fire(t.errorMsg, (lang === 'en' ? e.response?.data?.messageEn : e.response?.data?.message) || e.message || t.setFailSave, 'error'); }
    finally { setIsSavingSettings(false); }
  };






  const addFaqLocal = () => {setFaqError('');setFaqEditing({id:'new',questionId:'',answerId:'',questionEn:'',answerEn:'',sortOrder:faqItems.length,isActive:true,__new:true});};
  const editFaqLocal = faq => {setFaqError('');setFaqEditing({...faq});};
  const saveFaqItem = async (faq) => {
    if(savingFaqId!==null||!canAdmin(faq.__new?'faqs.create':'faqs.update'))return;
    setSavingFaqId(faq.id);setFaqError('');
    try {
      if (![faq.questionId, faq.answerId, faq.questionEn, faq.answerEn].every(value=>String(value||'').trim())) throw new Error(lang==='id'?'Pertanyaan dan jawaban wajib lengkap dalam kedua bahasa.':'Questions and answers in both languages are required.');
      const payload={questionId:faq.questionId.trim(),answerId:faq.answerId.trim(),questionEn:faq.questionEn.trim(),answerEn:faq.answerEn.trim(),sortOrder:Number(faq.sortOrder||0),isActive:faq.isActive!==false};
      if(faq.__new)await api.post('/admin/faqs',payload);else await api.put(`/admin/faqs/${faq.id}`,payload);
      setFaqEditing(null);setFaqTablePage(1);await fetchData();
      Swal.fire({toast:true,position:'bottom-end',icon:'success',title:lang==='id'?'FAQ disimpan':'FAQ saved',showConfirmButton:false,timer:1400});
    }catch(e){setFaqError((lang==='en'?e.response?.data?.messageEn:e.response?.data?.message)||e.message||t.setFailSave);}
    finally{setSavingFaqId(null);}
  };
  const seedFaqDefaults=async()=>{
    if(savingFaqId!==null||adminAccess?.isSuperAdmin!==true)return;
    const result=await Swal.fire({title:lang==='id'?'Tambahkan FAQ bawaan?':'Add default FAQs?',text:lang==='id'?'Pertanyaan baru akan ditambahkan dalam bahasa Indonesia dan Inggris. FAQ yang sudah ada tidak diubah.':'New questions will be added in Indonesian and English. Existing FAQs will not be changed.',icon:'question',showCancelButton:true});
    if(!result.isConfirmed)return;setSavingFaqId('defaults');
    try{const {data}=await api.post('/admin/faqs/seed-defaults',{confirm:true});setFaqTablePage(1);await fetchData();Swal.fire({icon:'success',title:lang==='id'?`${data.added} FAQ ditambahkan`:`${data.added} FAQs added`,text:lang==='id'?'FAQ yang sudah ada dipertahankan.':'Existing FAQs have been preserved.'});}catch(e){Swal.fire(t.errorMsg,lang==='id'?'FAQ belum dapat ditambahkan. Muat ulang daftar sebelum mencoba lagi.':'Could not add FAQs. Refresh the list before trying again.','error');}finally{setSavingFaqId(null);}
  };
  const deleteFaqItem=async faq=>{
    if(!canAdmin('faqs.delete'))return;
    const result=await Swal.fire({title:lang==='id'?'Hapus FAQ?':'Delete FAQ?',icon:'warning',showCancelButton:true,confirmButtonColor:'#ef4444'});
    if(!result.isConfirmed)return;
    try{await api.delete(`/admin/faqs/${faq.id}`);setFaqTablePage(1);await fetchData();}catch(e){Swal.fire(t.errorMsg,e.response?.data?.message||e.message,'error');}
  };

  const handleMidtransFeeChange = (code, field, val) => {
    setSettingsForm(prev => ({
      ...prev,
      midtransFees: {
        ...prev.midtransFees,
        [code]: {
          ...prev.midtransFees[code],
          [field]: val
        }
      }
    }));
  };


  const handleUpdateRole = (userId, currentName, currentRole = 'FREE') => {
    const safeCurrentRole = ['FREE', 'ADMIN'].includes(currentRole) ? currentRole : 'FREE';
    Swal.fire({
      title: t.manageRoleTitle,
      html: `
        <div class="text-left space-y-4">
          <div>
            <label class="block text-xs font-bold mb-1 text-gray-500">${htmlEscape(t.manageRoleLabel(currentName))}</label>
            <select id="swal-role" class="w-full px-4 py-3 border rounded-lg ${swalInputClass} focus:outline-none">
              <option value="FREE" ${safeCurrentRole === 'FREE' ? 'selected' : ''}>${htmlEscape(t.roleFree)}</option>
              <option value="ADMIN" ${safeCurrentRole === 'ADMIN' ? 'selected' : ''}>${htmlEscape(t.roleAdmin)}</option>
            </select>
          </div>
        </div>`,
      background: theme === 'dark' ? '#1f2937' : '#ffffff',
      color: theme === 'dark' ? '#ffffff' : '#000000',
      showCancelButton: true,
      confirmButtonText: t.saveBtn,
      confirmButtonColor: '#08076d',
      preConfirm: () => {
        const role = document.getElementById('swal-role').value;
        return { role };
      }
    }).then(async (res) => {
      if (res.isConfirmed) {
        Swal.fire({ title: t.saving, allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        try {
          await api.put(`/admin/users/${userId}/role`, res.value);
          Swal.fire(t.successMsg, t.roleUpdated, 'success');
          fetchData();
        } catch (e) {
          Swal.fire(t.errorMsg, (lang === 'en' ? e.response?.data?.messageEn : e.response?.data?.message) || t.roleFailed, 'error');
        }
      }
    });
  };



  // =====================================
  // 2B. LOGIKA AKUN DEMO / REVIEWER
  // =====================================
  const handleSaveDemoUser = async () => {
    if (!demoForm.email || !demoForm.password) {
      return setDemoError(lang === 'id' ? 'Email dan password demo wajib diisi.' : 'Demo email and password are required.');
    }
    if (String(demoForm.password).length < 8 || new TextEncoder().encode(String(demoForm.password)).length > 72) {
      return setDemoError(lang === 'id' ? 'Kata sandi demo minimal 8 karakter. Jika terlalu panjang, gunakan kata sandi yang lebih singkat.' : 'Use at least 8 characters for the demo password. If it is too long, choose a shorter one.');
    }
    setIsSavingDemo(true);setDemoError('');
    try {
      await api.post('/admin/demo-users', {
        namaLengkap: demoForm.namaLengkap.trim() || 'LokerBumiayu Reviewer',
        email: demoForm.email.trim().toLowerCase(),
        password: demoForm.password,
        role: demoForm.role,
        demoExpiresAt: demoForm.demoExpiresAt ? new Date(demoForm.demoExpiresAt).toISOString() : null
      });
      setDemoForm(getDefaultDemoForm());setDemoDialog(false);
      Swal.fire({ title: t.successMsg, text: lang === 'id' ? 'Akun demo siap digunakan reviewer.' : 'Demo account is ready for the reviewer.', icon: 'success', timer: 1600, showConfirmButton: false });
      fetchData();
    } catch (e) {
      setDemoError((lang === 'en' ? e.response?.data?.messageEn : e.response?.data?.message) || (lang === 'id' ? 'Gagal menyimpan akun demo.' : 'Failed to save demo account.'));
    } finally {
      setIsSavingDemo(false);
    }
  };

  const handleDisableDemoUser = (demoUser) => {
    Swal.fire({
      title: lang === 'id' ? 'Nonaktifkan Akun Demo?' : 'Disable Demo Account?',
      html: lang === 'id'
        ? `Akses <b>${htmlEscape(demoUser.email)}</b> akan langsung kedaluwarsa. Data historis tetap disimpan.`
        : `Access for <b>${htmlEscape(demoUser.email)}</b> will expire immediately. Historical data is kept.`,
      icon: 'warning', showCancelButton: true, confirmButtonColor: '#ef4444', confirmButtonText: lang === 'id' ? 'Nonaktifkan' : 'Disable'
    }).then(async (result) => {
      if (!result.isConfirmed) return;
      try {
        await api.delete(`/admin/demo-users/${demoUser.id}`);
        Swal.fire(t.successMsg, lang === 'id' ? 'Akun demo dinonaktifkan.' : 'Demo account disabled.', 'success');
        fetchData();
      } catch (e) {
        Swal.fire(t.errorMsg, (lang === 'en' ? e.response?.data?.messageEn : e.response?.data?.message) || 'Gagal', 'error');
      }
    });
  };






















  // =====================================
  // 5. LOGIKA BLOG & KATEGORI
  // =====================================
  const handleEditBlog = async (b) => {
    const publishTime = b.publishedAt ? new Date(b.publishedAt).getTime() : null;
    const publishMode = !b.isPublished ? 'DRAFT' : (publishTime && publishTime > Date.now() ? 'SCHEDULE' : 'NOW');
    setEditingBlogId(b.id);
    const sourceForm = {
      originSiteId:b.originSiteId||'',shareAllPortals:b.shareAllPortals===true,
      title: b.title || '',
      titleEn: b.titleEn || '',
      slug: b.slug || '',
      excerpt: b.excerpt || '',
      excerptEn: b.excerptEn || '',
      publishMode,
      isPublished: Boolean(b.isPublished),
      publishedAt: publishMode === 'SCHEDULE' ? toLocalDateTimeInput(b.publishedAt) : '',
      categoryId: b.categoryId || b.blogCategory?.id || '',
      tags: csvTags(b.tags),
      tagsEn: csvTags(b.tagsEn),
      content: b.content || '',
      contentEn: b.contentEn || '',
      coverImage: b.coverImage || '',
      coverImageAlt: b.coverImageAlt || '',
      coverImageAltEn: b.coverImageAltEn || '',
      coverImageCaption: b.coverImageCaption || '',
      coverImageCaptionEn: b.coverImageCaptionEn || '',
      seoTitle: b.seoTitle || '',
      seoTitleEn: b.seoTitleEn || '',
      metaDescription: b.metaDescription || '',
      metaDescriptionEn: b.metaDescriptionEn || '',
      canonicalUrl: b.canonicalUrl || '',
      ogImage: b.ogImage || '',
      noIndex: Boolean(b.noIndex),
      isPinned: Boolean(b.isPinned),
      file: null
    };
    blogDraftBaselineRef.current = serializeAdminArticleDraft(sourceForm);
    setBlogForm(await recoverAdminArticleDraft(String(b.id), sourceForm));
    setShowBlogModal(true);
  };

  const openBlogMedia=(locale,purpose='media')=>{
    if(blogUploadCountRef.current>0||!blogEditorsRef.current[locale]?.isEditable)return Swal.fire('Editor',lang==='id'?'Tunggu hingga editor siap.':'Wait until the editor is ready.','info');
    setBlogPicker({locale,purpose});
  };
  const insertBlogMedia=asset=>{
    if(blogPicker?.purpose==='cover'){const url=safeRichUrl(asset?.url,{media:true});if(asset.kind!=='image'||!url)throw new Error('Gambar tidak valid.');setBlogForm(prev=>({...prev,coverImage:url,file:null,coverImageAlt:asset.alt||prev.coverImageAlt}));setBlogCoverSourceFile(null);setBlogPicker(null);return;}
    const editor=blogEditorsRef.current[blogPicker?.locale];
    const url=safeRichUrl(asset?.id||asset?.url,{media:true});
    if(!editor||editor.isDestroyed||!editor.isEditable||!url)throw new Error(lang==='id'?'Editor atau URL tidak tersedia.':'Editor or URL unavailable.');
    const ok=asset.kind==='image'?editor.chain().focus().setImage({src:url,alt:asset.alt||''}).run():editor.chain().focus().insertContent({type:'text',text:asset.title||asset.name,marks:[{type:'link',attrs:{href:url}}]}).run();
    if(!ok)throw new Error(lang==='id'?'Gagal menyisipkan file.':'Could not insert file.');
    setBlogPicker(null);requestAnimationFrame(()=>requestAnimationFrame(()=>!editor.isDestroyed&&editor.commands.focus()));
  };

  const handleSelectBlogCover = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBlogCoverError('');
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      setBlogCoverError(lang === 'id' ? 'Gunakan gambar JPG, PNG, atau WebP.' : 'Use JPG, PNG, or WebP images.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setBlogCoverError(lang === 'id' ? 'Ukuran gambar maksimal 10 MB.' : 'Maximum image size is 10 MB.');
      return;
    }
    setBlogCoverCropFile(file);
  };

  const handleSaveBlog = async () => {
    if (blogCoverCropFile || isSavingBlog) return;
    // Do not save while image or audio uploads are still in progress.
    if (blogPicker || blogUploadCountRef.current>0 || Object.values(blogEditorsRef.current).some(editor=>editor&&!editor.isEditable)) {
      return Swal.fire(
        lang === 'id' ? 'Unggahan masih berlangsung' : 'Upload in progress',
        lang === 'id' ? 'Selesaikan unggahan atau editor rumus dan tutup Pengelola Berkas sebelum menyimpan artikel.' : 'Finish uploads or equation editing and close File Manager before saving.',
        'info'
      );
    }

    if (!blogForm.title.trim() || !blogForm.titleEn.trim() || !blogForm.slug.trim()) {
      return Swal.fire(
        t.warningTitle,
        lang === 'id' ? 'Judul Indonesia, judul Inggris, dan slug wajib diisi.' : 'Indonesian title, English title, and slug are required.',
        'warning'
      );
    }
    if (!String(blogForm.content || '').trim() || !String(blogForm.contentEn || '').trim()) {
      return Swal.fire(
        t.warningTitle,
        lang === 'id' ? 'Konten artikel Indonesia dan Inggris wajib diisi.' : 'Indonesian and English article content are required.',
        'warning'
      );
    }

    const blogPairs = [
      ['Excerpt', blogForm.excerpt, blogForm.excerptEn],
      ['Tags', blogForm.tags, blogForm.tagsEn],
      ['Cover Image Alt', blogForm.coverImageAlt, blogForm.coverImageAltEn],
      [lang === 'id' ? 'Caption gambar sampul' : 'Cover image caption', blogForm.coverImageCaption, blogForm.coverImageCaptionEn],
      ['SEO Title', blogForm.seoTitle, blogForm.seoTitleEn],
      ['Meta Description', blogForm.metaDescription, blogForm.metaDescriptionEn],
    ];
    const missingBlogPair = blogPairs.find(([, idValue, enValue]) => {
      const idText = String(idValue || '').trim();
      const enText = String(enValue || '').trim();
      return Boolean(idText || enText) && (!idText || !enText);
    });
    if (missingBlogPair) {
      return Swal.fire(
        t.warningTitle,
        lang === 'id'
          ? `${missingBlogPair[0]} wajib lengkap dalam Bahasa Indonesia dan Inggris.`
          : `${missingBlogPair[0]} must be complete in Indonesian and English.`,
        'warning'
      );
    }

    if (blogForm.publishMode === 'SCHEDULE') {
      if (!blogForm.publishedAt) {
        return Swal.fire(
          t.warningTitle,
          lang === 'id' ? 'Tanggal & waktu jadwal publikasi wajib diisi.' : 'Scheduled publish date & time is required.',
          'warning'
        );
      }
      const scheduledMs = new Date(blogForm.publishedAt).getTime();
      if (!Number.isFinite(scheduledMs) || scheduledMs <= Date.now()) {
        return Swal.fire(
          t.warningTitle,
          lang === 'id' ? 'Jadwal publikasi harus berada di masa depan.' : 'Scheduled publication must be in the future.',
          'warning'
        );
      }
    }

    setIsSavingBlog(true);
    try {
      if(networkEnabled&&adminAccess?.isSuperAdmin&&!articleSites.some(s=>String(s.id)===String(blogForm.originSiteId||articleSites.find(s=>(editingBlogId?s.code==='lokerbumiayu':s.kind==='NETWORK'))?.id)))throw new Error('Pilih portal asal yang valid.');
      let coverImageUrl = blogForm.coverImage || '';
      if (blogForm.file) {
        const formData = new FormData();
        formData.append('galleryFolder','Blog/Sampul');
        formData.append('image', blogForm.file);
        const uploadRes = await api.post('/gallery/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: UPLOAD_REQUEST_TIMEOUT_MS });
        coverImageUrl = uploadRes.data.imageUrl;
      }

      const payload = {
        ...(networkEnabled&&adminAccess?.isSuperAdmin?{originSiteId:Number(blogForm.originSiteId||articleSites.find(s=>(editingBlogId?s.code==='lokerbumiayu':s.kind==='NETWORK'))?.id),shareAllPortals:blogForm.shareAllPortals===true}:{}),
        title: blogForm.title.trim(),
        titleEn: blogForm.titleEn.trim(),
        slug: blogForm.slug.trim(),
        excerpt: blogForm.excerpt.trim(),
        excerptEn: blogForm.excerptEn.trim(),
        publishMode: blogForm.publishMode,
        isPublished: blogForm.publishMode !== 'DRAFT',
        publishedAt: blogForm.publishMode === 'SCHEDULE' ? new Date(blogForm.publishedAt).toISOString() : null,
        categoryId: blogForm.categoryId ? Number(blogForm.categoryId) : null,
        tags: blogForm.tags.split(',').map(x => x.trim()).filter(Boolean),
        tagsEn: blogForm.tagsEn.split(',').map(x => x.trim()).filter(Boolean),
        content: blogForm.content,
        contentEn: blogForm.contentEn,
        coverImage: coverImageUrl || null,
        coverImageAlt: blogForm.coverImageAlt.trim(),
        coverImageAltEn: blogForm.coverImageAltEn.trim(),
        coverImageCaption: blogForm.coverImageCaption.trim(),
        coverImageCaptionEn: blogForm.coverImageCaptionEn.trim(),
        seoTitle: blogForm.seoTitle.trim(),
        seoTitleEn: blogForm.seoTitleEn.trim(),
        metaDescription: blogForm.metaDescription.trim(),
        metaDescriptionEn: blogForm.metaDescriptionEn.trim(),
        canonicalUrl: blogForm.canonicalUrl.trim(),
        ogImage: blogForm.ogImage.trim(),
        noIndex: Boolean(blogForm.noIndex),
        isPinned: Boolean(blogForm.isPinned)
      };

      if (editingBlogId) await api.put(`/admin/blog/${editingBlogId}`, payload);
      else await api.post('/admin/blog', payload);

      Swal.fire({ title: t.successMsg, text: t.blogSaved, icon: 'success', timer: 1500, showConfirmButton: false });
      try { window.sessionStorage.removeItem(`lokerbumiayu:admin-blog-draft:${editingBlogId || 'new'}`); } catch (_) {}
      setShowBlogModal(false);
      await fetchData();
    } catch (e) {
      Swal.fire(
        t.errorMsg,
        (lang === 'en' ? e.response?.data?.messageEn : e.response?.data?.message) || (lang === 'id' ? 'Gagal menyimpan artikel.' : 'Failed to save article.'),
        'error'
      );
    } finally {
      setIsSavingBlog(false);
    }
  };

  const handleDeletePost = (id) => {
    Swal.fire({
      title: t.delBlogAsk,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444'
    }).then(async (res) => {
      if (!res.isConfirmed) return;
      try {
        await api.delete(`/admin/blog/${id}`);
        await fetchData();
      } catch (e) {
        Swal.fire(t.errorMsg, e.response?.data?.message || (lang === 'id' ? 'Gagal menghapus artikel.' : 'Failed to delete article.'), 'error');
      }
    });
  };

  const openNewBlogCategory = () => {
    setEditingBlogCategoryId(null);
    setBlogCategoryForm(getDefaultBlogCategoryForm());
    setShowBlogCategoryModal(true);
  };

  const handleEditBlogCategory = (category) => {
    setEditingBlogCategoryId(category.id);
    setBlogCategoryForm({
      name: category.name || '',
      nameEn: category.nameEn || '',
      slug: category.slug || '',
      description: category.description || '',
      descriptionEn: category.descriptionEn || '',
      isActive: category.isActive !== false,
      sortOrder: Number(category.sortOrder) || 0
    });
    setShowBlogCategoryModal(true);
  };

  const handleSaveBlogCategory = async () => {
    if (!blogCategoryForm.name.trim() || !blogCategoryForm.nameEn.trim()) {
      return Swal.fire(
        t.warningTitle,
        lang === 'id' ? 'Nama kategori Indonesia dan English wajib diisi.' : 'Indonesian and English category names are required.',
        'warning'
      );
    }
    if (Boolean(blogCategoryForm.description.trim()) !== Boolean(blogCategoryForm.descriptionEn.trim())) {
      return Swal.fire(
        t.warningTitle,
        lang === 'id' ? 'Deskripsi kategori harus lengkap dalam Indonesia dan English.' : 'Category descriptions must be complete in Indonesian and English.',
        'warning'
      );
    }

    setIsSavingBlogCategory(true);
    try {
      const payload = {
        name: blogCategoryForm.name.trim(),
        nameEn: blogCategoryForm.nameEn.trim(),
        slug: blogCategoryForm.slug.trim(),
        description: blogCategoryForm.description.trim(),
        descriptionEn: blogCategoryForm.descriptionEn.trim(),
        isActive: Boolean(blogCategoryForm.isActive),
        sortOrder: Math.max(0, Number(blogCategoryForm.sortOrder) || 0)
      };
      if (editingBlogCategoryId) await api.put(`/admin/blog/categories/${editingBlogCategoryId}`, payload);
      else await api.post('/admin/blog/categories', payload);

      Swal.fire({ title: t.successMsg, text: t.blogCategorySaved, icon: 'success', timer: 1500, showConfirmButton: false });
      setShowBlogCategoryModal(false);
      await fetchData();
    } catch (e) {
      Swal.fire(
        t.errorMsg,
        e.response?.data?.message || (lang === 'id' ? 'Gagal menyimpan kategori blog.' : 'Failed to save blog category.'),
        'error'
      );
    } finally {
      setIsSavingBlogCategory(false);
    }
  };

  const handleDeleteBlogCategory = async (category) => {
    const result = await Swal.fire({
      title: t.delBlogCategoryAsk,
      text: Number(category?._count?.posts || 0) > 0
        ? (lang === 'id'
          ? `Kategori ini masih digunakan oleh ${category._count.posts} artikel dan tidak dapat dihapus sebelum artikel dipindahkan.`
          : `This category is still used by ${category._count.posts} articles and cannot be deleted until those articles are moved.`)
        : (lang === 'id' ? 'Kategori yang tidak digunakan akan dihapus permanen.' : 'Unused categories will be permanently deleted.'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: lang === 'id' ? 'Hapus' : 'Delete'
    });
    if (!result.isConfirmed) return;
    try {
      await api.delete(`/admin/blog/categories/${category.id}`);
      await fetchData();
    } catch (e) {
      Swal.fire(
        t.errorMsg,
        e.response?.data?.message || (lang === 'id' ? 'Gagal menghapus kategori blog.' : 'Failed to delete blog category.'),
        'error'
      );
    }
  };




  const bgMain = theme === 'dark' ? 'bg-[#111827] text-white' : 'bg-gray-50 text-gray-900';

  const textMuted = theme === 'dark' ? 'text-gray-400' : 'text-gray-500';
  const bgSidebar = theme === 'dark' ? 'bg-[#111827] border-gray-700' : 'bg-white border-gray-200';
  const inputClass = 'hk-clean-admin-input ' + (theme === 'dark' ? 'bg-[#122238] border-gray-600 text-white focus:border-cyan-500' : 'bg-white border-gray-300 text-black focus:border-cyan-500');


  const selectedEmailDiagnostic = selectedEmailLog ? getEmailDiagnosticCopy(selectedEmailLog, lang) : null;
  const emailQuota = emailLogSummary?.quota && typeof emailLogSummary.quota === 'object' ? emailLogSummary.quota : null;
  const dailyEmailQuota = getEmailQuotaMetrics(emailQuota?.daily);
  const monthlyEmailQuota = getEmailQuotaMetrics(emailQuota?.monthly);
  const emailQuotaIsExact = emailQuota?.exact === true && emailQuota?.source === 'RESEND_USAGE_API';

  // Guard terakhir agar UI Admin tidak pernah crash jika response endpoint kosong/malformed
  // atau saat HMR menyisakan state lama yang bukan array.
  const faqRows=faqItems.filter(x=>adminTableMatches(faqTableQuery.toLowerCase(),x.questionId,x.questionEn,x.answerId,x.answerEn)&&(!faqTableStatus||(x.isActive!==false)===(faqTableStatus==='active')));
  const roleRows=adminRoles.filter(x=>adminTableMatches(roleTableQuery.toLowerCase(),x.name,x.code,x.description)&&(!roleTableStatus||(roleTableStatus==='system'?x.isSystem||x.isSuperAdmin:!x.isSystem&&!x.isSuperAdmin)));
  const safeUsersList = asSafeArray(usersList);

  const safeEmailLogsList = asSafeArray(emailLogsList);

  const safeBlogList = asSafeArray(blogList);
  const safeBlogCategories = asSafeArray(blogCategories);

  const safeDemoUsersList = asSafeArray(demoUsersList);



  const isAdminDataTableTab = ADMIN_DATATABLE_TABS.includes(activeTab);
  const normalizedAdminTableQuery = String(debouncedSearch || '').trim().toLocaleLowerCase('id-ID');

  const localAdminTableRows = useMemo(() => {
    const q = normalizedAdminTableQuery;


    if (activeTab === 'blog') {
      return [...safeBlogList].filter((row) => (!blogSiteFilter||String(row.originSiteId||articleSites.find(s=>s.code==='lokerbumiayu')?.id)===blogSiteFilter)&&(!blogStatus||(blogStatus==='pinned'?row.isPinned:!!row.isPublished===(blogStatus==='published'))) && adminTableMatches(q,
        row?.id, row?.title, row?.titleEn, row?.slug, row?.excerpt, row?.excerptEn,
        row?.author?.namaLengkap, row?.author?.email,
        row?.category?.name, row?.category?.nameEn, row?.category?.slug,
        row?.isPublished, row?.isPinned, row?.publishedAt, row?.tags, row?.tagsEn
      )).sort((a, b) => blogSortByViews ? (Number(b.viewCount || 0) - Number(a.viewCount || 0) || b.id - a.id) : 0);
    }
    if (activeTab === 'blogCategories') {
      return safeBlogCategories.filter((row) => adminTableMatches(q,
        row?.id, row?.name, row?.nameEn, row?.slug, row?.description,
        row?.descriptionEn, row?.isActive, row?.sortOrder, row?._count?.posts
      ));
    }
    if (activeTab === 'demo') {
      return safeDemoUsersList.filter((row) => adminTableMatches(q,
        row?.id, row?.namaLengkap, row?.email, row?.role, row?.demoExpiresAt, row?.createdAt
      ));
    }

    return [];
  }, [ 
    activeTab, normalizedAdminTableQuery, safeBlogList,
    safeBlogCategories, safeDemoUsersList, blogSortByViews, blogStatus,blogSiteFilter,articleSites
  ]);

  const localAdminTableTotalPages = Math.max(1, Math.ceil(localAdminTableRows.length / Math.max(1, tablePageSize)));
  const localAdminTableRowsPage = useMemo(() => {
    const start = (Math.max(1, currentPage) - 1) * Math.max(1, tablePageSize);
    return localAdminTableRows.slice(start, start + Math.max(1, tablePageSize));
  }, [localAdminTableRows, currentPage, tablePageSize]);

  const adminTableRows = activeTabUsesServerDataTable
    ? (activeTab === 'users'
      ? safeUsersList
      : activeTab === 'emailLogs'
          ? safeEmailLogsList
          : [])
    : localAdminTableRowsPage;
  const effectiveAdminTableTotalPages = activeTabUsesServerDataTable ? Math.max(1, totalPages) : localAdminTableTotalPages;
  const effectiveAdminTableTotalItems = activeTabUsesServerDataTable ? Math.max(0, Number(totalItems) || 0) : localAdminTableRows.length;
  const visibleAdminTableCount = adminTableRows.length;
  const adminTableFrom = effectiveAdminTableTotalItems > 0 ? ((Math.max(1, currentPage) - 1) * tablePageSize) + 1 : 0;
  const adminTableTo = effectiveAdminTableTotalItems > 0
    ? Math.min(effectiveAdminTableTotalItems, adminTableFrom + Math.max(0, visibleAdminTableCount - 1))
    : 0;
  const adminPageNumbers = buildAdminPageNumbers(currentPage, effectiveAdminTableTotalPages);

  useEffect(() => {
    if (!isAdminDataTableTab) return;
    if (currentPage > effectiveAdminTableTotalPages) setCurrentPage(effectiveAdminTableTotalPages);
  }, [isAdminDataTableTab, currentPage, effectiveAdminTableTotalPages]);



  if (!user || user.role !== 'ADMIN') return null;
  if (adminAccessLoading) return <PageSkeleton pathname="/admin" />;
  if (!adminAccess || (!adminAccess.isSuperAdmin && !(adminAccess.permissions || []).length)) return <div data-pm-page="admin" data-pm-theme={theme} className={`min-h-screen flex items-center justify-center p-6 ${bgMain}`}><div className={`max-w-lg w-full rounded-3xl border p-8 text-center ${theme === 'dark' ? 'bg-[#0d1a2b] border-[#24364d]' : 'bg-white border-gray-200'}`}><Shield size={42} className="mx-auto text-amber-500"/><h1 className="mt-4 text-2xl font-black">{lang === 'id' ? 'Akses Admin Belum Ditugaskan' : 'Admin Access Not Assigned'}</h1><p className={`mt-3 text-sm leading-relaxed ${textMuted}`}>{lang === 'id' ? 'Akun administrator ini belum memiliki hak akses pengelolaan. Hubungi administrator utama untuk mendapatkan akses.' : 'This account has the ADMIN role but does not yet have a Management Role or permissions. Ask a Super Admin to assign access.'}</p><a href="/" className="mt-6 inline-flex px-5 py-3 rounded-xl bg-cyan-500 text-gray-950 font-black">{lang==='id'?'Kembali ke beranda':'Return home'}</a></div></div>;

  if(startOps)return <Navigate replace to="/admin/operasional"/>;
  const restrictedModule=!canAdmin(moduleCode(location.pathname))||user?.isDemo&&moduleCode(location.pathname)==='transactions.view';
  const restrictedCentralPage=['/admin/network','/admin/keamanan','/admin/pertumbuhan-bisnis','/admin/analitik-jaringan','/admin/analitik-seo','/admin/marketing-crm','/admin/invoice-manual'].includes(location.pathname.replace(/\/$/,''))&&adminAccess?.isSuperAdmin!==true;

  return (
    <div data-pm-page="admin" data-pm-theme={theme} className={`pm-admin hk-admin-shell hk-catalyst-shell ${lbCollapsed?"lb-admin-collapsed":""} flex h-[100dvh] w-full min-w-0 overflow-hidden ${bgMain} font-sans`}>
      {!isMobileMenuOpen&&<WorkspaceSkipLink en={lang==='en'} targetId="hk-admin-content"/>}
      <Helmet>
        <title>{metaTitle}</title>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>

      <style>{`
        /* Article workspace: keep editor surfaces and parent layout fluid. */
        .pm-blog-workspace,.pm-blog-workspace .pm-blog-article-body,.pm-blog-workspace .pm-blog-article-section,.pm-blog-workspace .lb-rich-editor-wrap {min-width:0;max-width:100%;box-sizing:border-box;}
        .pm-blog-workspace[data-authoring-theme="dark"] {
          --pm-authoring-bg: #0b1724;
          --pm-authoring-surface: #112235;
          --pm-authoring-line: #2a4359;
          --pm-authoring-text: #edf5fb;
          --pm-authoring-muted: #b3c8d8;
          --pm-authoring-accent: #72d7ff;
          --pm-authoring-hover: #20384d;
        }
        .pm-blog-workspace[data-authoring-theme="light"] {
          --pm-authoring-bg: #f6f8fb;
          --pm-authoring-surface: #ffffff;
          --pm-authoring-line: #d5e0e9;
          --pm-authoring-text: #172b3c;
          --pm-authoring-muted: #465e73;
          --pm-authoring-accent: #075c7c;
          --pm-authoring-hover: #edf5fa;
        }
        .pm-blog-workspace[data-authoring-theme] {
          background: var(--pm-authoring-bg) !important;
          color: var(--pm-authoring-text) !important;
        }
        .pm-blog-workspace[data-authoring-theme] :is(.pm-authoring-header,.pm-authoring-footer) {
          background: var(--pm-authoring-bg) !important;
          border-color: var(--pm-authoring-line) !important;
        }
        .pm-blog-workspace[data-authoring-theme] .pm-authoring-card {
          background: var(--pm-authoring-surface) !important;
          border-color: var(--pm-authoring-line) !important;
        }
        .pm-blog-workspace[data-authoring-theme] .pm-authoring-card label.text-gray-500 {
          color: var(--pm-authoring-muted) !important;
        }
        .pm-blog-workspace[data-authoring-theme] .pm-authoring-card > h3 {
          color: var(--pm-authoring-accent) !important;
        }
        .pm-blog-workspace[data-authoring-theme] .pm-authoring-save {
          background: #0755b6 !important;
          color: #fff !important;
        }
        .pm-blog-workspace[data-authoring-theme] .pm-authoring-save:hover:not(:disabled) { background: #03418e !important; }
        .pm-blog-workspace[data-authoring-theme] .pm-blog-editor-actions {
          background: var(--pm-authoring-surface) !important;
          color: var(--pm-authoring-text) !important;
          box-shadow: 0 2px 0 var(--pm-authoring-surface);
          isolation: isolate;
        }
        .pm-blog-workspace[data-authoring-theme] .pm-blog-editor-actions label {
          color: var(--pm-authoring-muted) !important;
        }
        .pm-blog-workspace[data-authoring-theme] .pm-blog-editor-actions button {
          color: var(--pm-authoring-text) !important;
          background: transparent !important;
          border-color: var(--pm-authoring-line) !important;
        }
        .pm-blog-workspace[data-authoring-theme] .pm-blog-editor-actions .pm-authoring-gallery-action {
          color: var(--pm-authoring-accent) !important;
          border-color: var(--pm-authoring-accent) !important;
        }
        .pm-blog-workspace[data-authoring-theme] .pm-blog-editor-actions button:hover,
        .pm-blog-workspace[data-authoring-theme] .pm-blog-editor-actions button:focus-visible {
          background: var(--pm-authoring-hover) !important;
        }
        .pm-blog-workspace[data-authoring-theme] .pm-blog-editor-actions button svg { color: inherit !important; }
        .pm-blog-editor-fullscreen {
          position: fixed !important; inset: 0 !important; z-index: 60 !important;
          display: flex !important; flex-direction: column !important;
          overflow: hidden !important; padding: 12px !important;
          margin: 0 !important; border-radius: 0 !important;
          width: 100vw !important; max-width: none !important;
          height: 100dvh !important;
        }
        .pm-blog-editor-fullscreen > .lb-rich-editor-wrap { min-height:0;flex:1;overflow:auto; }
        .pm-blog-editor-fullscreen .pm-blog-editor-actions { top:0; }
        @media (max-width:640px) {
          .pm-blog-workspace .pm-authoring-body { padding: 12px; }
          .pm-blog-workspace .pm-authoring-card { padding: 12px; }
        }
      `}</style>

      {/* SIDEBAR */}
      <aside id="hk-admin-navigation" ref={catalystDrawer.sidebarRef} role={isMobileMenuOpen?'dialog':undefined} aria-modal={isMobileMenuOpen?true:undefined} tabIndex={isMobileMenuOpen?-1:undefined} data-lb-admin-sidebar="true" data-mobile-open={isMobileMenuOpen?"true":"false"} aria-label={lang === 'id' ? 'Navigasi administrator' : 'Administrator navigation'} className={`fixed md:relative inset-y-0 left-0 z-[100] w-64 max-w-[85vw] md:max-w-none h-[100dvh] md:h-full ${bgSidebar} border-r transition-transform duration-300 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'} shrink-0 flex flex-col`}>
        <div className="hk-cat-sidebar-head h-16 sm:h-20 flex items-center justify-between px-6 border-b border-inherit">
          <Link to="/admin" onClick={()=>setIsMobileMenuOpen(false)} aria-label={`${adminBrand} Admin`} className="hk-cat-admin-brand flex items-center min-w-0 gap-2"><Shield className="hk-cat-admin-mark shrink-0" size={23}/><div className="hk-cat-admin-brand-copy"><HaloBrandLogo config={siteConfig} theme={theme}/><small>{lang==='id'?'Panel administrator':'Administration'}</small></div></Link>
          <button type="button" data-hk-drawer-close data-autofocus="true" aria-label={lang === 'id' ? 'Tutup navigasi' : 'Close navigation'} className="pm-touch-target lb-admin-mobile-toggle md:hidden text-gray-500" onClick={() => setIsMobileMenuOpen(false)}><X size={24}/></button>
        </div>
        <nav className="hk-cat-sidebar-body flex-1 overflow-y-auto custom-scrollbar" aria-label={lang==='id'?'Menu administrator':'Administrator menu'}>
        <div className="ops-search"><input type="search" aria-label={lang==='id'?'Cari menu':'Find a menu'} placeholder={lang==='id'?'Cari menu…':'Find a menu…'} value={menuQuery} onChange={e=>setMenuQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Escape'&&menuQuery){e.stopPropagation();setMenuQuery('')}}}/></div>{[
{title:lang==='id'?'Operasional':'Operations',items:[
{path:'/admin/operasional',label:lang==='id'?'Ringkasan Operasional':'Operations overview',icon:Briefcase},
{path:'/admin/lowongan',permission:'jobs.view',label:lang==='id'?'Kelola Lowongan':'Manage Jobs',icon:Briefcase},
{path:'/admin/perusahaan',permission:'companies.view',label:lang==='id'?'Verifikasi Perusahaan':'Company Verification',icon:Building2},
{path:'/admin/transaksi',permission:'transactions.view',label:lang==='id'?'Transaksi':'Transactions',icon:CreditCard},
{path:'/admin/invoice-manual',superOnly:true,label:lang==='id'?'Invoice Manual':'Manual Invoices',icon:FileText},
{id:'users',label:t.menuUsers,icon:Users}
]},
{title:lang==='id'?'Konten & layanan':'Content & services',items:[
{id:'blog',label:t.menuBlog,icon:FileText},
{id:'blogCategories',label:t.menuBlogCategories,icon:Layers},
{path:'/admin/paket',permission:'settings.view',label:lang==='id'?'Paket':'Packages',icon:Layers},
{path:'/admin/promo',permission:'settings.view',label:lang==='id'?'Promo':'Promotions',icon:Megaphone},
{path:'/admin/dokumen',permission:'settings.view',label:lang==='id'?'Template Dokumen':'Document Templates',icon:FileText},
{id:'faqs',label:t.menuFaq,icon:HelpCircle},
{path:'/admin/iklan',permission:'settings.view',label:lang==='id'?'Manajemen Iklan':'Advertising',icon:Megaphone},
{id:'partners',label:lang==='id'?'Kelola Mitra':'Manage Partners',icon:Users}
]},
{title:lang==='id'?'Marketing & analitik':'Marketing & analytics',items:[
{path:'/admin/marketing-crm',superOnly:true,label:'Marketing & CRM',icon:Globe},
{path:'/admin/analitik-seo',superOnly:true,label:lang==='id'?'Analitik SEO':'SEO Analytics',icon:Globe},
{path:'/admin/analitik-jaringan',superOnly:true,label:lang==='id'?'Analitik Jaringan':'Network Intelligence',icon:Globe},
{path:'/admin/pertumbuhan-bisnis',superOnly:true,label:lang==='id'?'Pertumbuhan Bisnis':'Business Growth',icon:Briefcase}
]},
{title:lang==='id'?'Sistem & akses':'System & access',items:[
{path:'/admin/keamanan',superOnly:true,label:lang==='id'?'Pusat Kepercayaan & Keamanan':'Trust & Safety Center',icon:Shield},
{path:'/admin/network',superOnly:true,label:lang==='id'?'Manajemen Website':'Network Management',icon:Globe},
{path:'/admin/master-lowongan',permission:'regions.view',label:lang==='id'?'Master Wilayah & Kategori':'Regions & Categories',icon:MapPin},
{id:'settings',label:t.menuSettings,icon:Settings},
{id:'roles',label:t.menuRoles,icon:Shield},
{id:'emailLogs',label:t.menuEmailLogs,icon:Mail},
{id:'demo',label:t.menuDemo,icon:Eye},
{path:'/admin/panduan',label:lang==='id'?'Panduan Administrator':'Administrator Guide',icon:HelpCircle}
]},
] .map(group=>{const visible=group.items.filter(tab=>tab.superOnly?adminAccess?.isSuperAdmin===true:tab.path?canAdmin(tab.permission):canOpenAdminTab(tab.id)).filter(tab=>!(user?.isDemo&&tab.permission==='transactions.view')).filter(tab=>menuMatches(menuQuery,(tab.path?navigationTitle(tab.path,lang==='en',tab.label):tab.label)+' '+tab.label,group.title));return visible.length?<CatalystNavSection key={group.title} title={group.title}>{visible.map(tab=>{const Icon=tab.icon;const label=tab.path?navigationTitle(tab.path,lang==='en',tab.label):tab.label;if(tab.path){const active=location.pathname===tab.path||location.pathname.startsWith(tab.path+'/');return <Link key={tab.path} title={label} aria-label={label} to={tab.path} aria-current={active?'page':undefined} onClick={()=>setIsMobileMenuOpen(false)} className={'lb-admin-nav '+(active?'lb-admin-nav-active':'')}><Icon size={18} className="shrink-0"/><span>{label}</span>{tab.path==='/admin/transaksi'&&pendingProofs>0&&<span className="hk-proof-badge" aria-label={lang==='id'?`${pendingProofs} bukti menunggu pemeriksaan`:`${pendingProofs} proofs awaiting review`}>{pendingProofs>99?'99+':pendingProofs}</span>}</Link>;}const active=!children&&activeTab===tab.id;return <button key={tab.id} type="button" title={label} aria-label={label} aria-current={active?'page':undefined} onClick={()=>{navigate('/admin?tab='+tab.id,{state:{adminTab:tab.id}});if(tab.id==='settings')setSettingsSection(null);setActiveTab(tab.id);setIsMobileMenuOpen(false);setCurrentPage(1);setSearchQuery('');}} className={`lb-admin-menu-item w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${active?'lb-admin-nav-active':`hover:bg-gray-500/10 ${textMuted}`}`}><Icon size={18}/><span>{label}</span></button>;})}</CatalystNavSection>:null;})}{menuQuery&&<p className="ops-no-match" role="status">{lang==='id'?'Menu tidak ditemukan.':'No matching menus.'}</p>}</nav>
        <div className="hk-cat-sidebar-footer"><HaloPwaInstall en={lang==='en'} sidebar/><Link to="/" reloadDocument={centralHub} onClick={()=>setIsMobileMenuOpen(false)} className="lb-admin-nav" title={lang==='id'?'Lihat Website':'Visit website'} aria-label={lang==='id'?'Lihat Website':'Visit website'}><ExternalLink size={18}/><span>{lang==='id'?'Lihat Website':'Visit website'}</span></Link><div className="hk-cat-profile"><span className="hk-cat-avatar" aria-hidden="true">{(user.namaLengkap||user.email||'A').slice(0,1).toUpperCase()}</span><div className="hk-cat-profile-copy"><strong>{user.namaLengkap||'Administrator'}</strong><small>{adminAccess?.isSuperAdmin?'Super Admin':'Administrator'}</small></div></div></div>
        {/* Pada smartphone, aksi sekunder tetap dapat diakses tanpa memenuhi navbar. */}
        <div className={`sm:hidden shrink-0 border-t px-3 py-3 ${theme === 'dark' ? 'border-[#1e3855]' : 'border-gray-200'}`}>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={toggleTheme} className={`min-w-0 rounded-xl p-2 flex flex-col items-center gap-1 text-[11px] font-semibold ${textMuted} hover:bg-gray-500/10`} aria-label={lang === 'id' ? 'Ubah tema' : 'Change theme'}>{theme === 'dark' ? <Sun size={18}/> : <Moon size={18}/>}<span>{lang === 'id' ? 'Tema' : 'Theme'}</span></button>
            <button type="button" onClick={toggleLang} className={`min-w-0 rounded-xl p-2 flex flex-col items-center gap-1 text-[11px] font-semibold ${textMuted} hover:bg-gray-500/10`} aria-label={lang === 'id' ? 'Ubah bahasa' : 'Change language'}><Globe size={18}/><span>{lang.toUpperCase()}</span></button>
          </div>
        </div>
      </aside>

      {isMobileMenuOpen && <div className="lb-admin-mobile-overlay fixed inset-0 bg-black/50 z-[90] md:hidden backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)}></div>}

      

      {/* ========================================== */}
      
      {/* ========================================== */}
      

      {/* ========================================== */}
      
      {/* ========================================== */}
      
      

      {/* ========================================== */}
      {/* MODAL DETAIL EMAIL DELIVERY */}
      {/* ========================================== */}
      {selectedEmailLog && (
        <div className="fixed inset-0 bg-black/60 z-[130] flex items-center justify-center p-4 sm:p-6 backdrop-blur-sm overflow-y-auto">
          <div ref={emailLogDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="admin-email-log-title" className={`hk-clean-admin-dialog relative w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${theme === 'dark' ? 'bg-[#07111f] border border-gray-700' : 'bg-white'}`}>
            <div className={`px-6 py-4 border-b flex justify-between items-center shrink-0 ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
              <div><h2 id="admin-email-log-title" className="text-xl font-black flex items-center gap-2"><Mail className="text-cyan-500"/> {lang==='id'?'Detail Pengiriman Email':'Email Delivery Detail'}</h2><p className={`text-xs mt-1 ${textMuted}`}>{selectedEmailLog.providerMessageId || selectedEmailLog.logKey}</p></div>
              <button type="button" aria-label={lang==='id'?'Tutup detail email':'Close email detail'} onClick={() => setSelectedEmailLog(null)} className="pm-touch-target text-gray-500 hover:text-red-500"><X size={24}/></button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 custom-scrollbar space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  [lang==='id'?'Penerima':'Recipient', selectedEmailLog.recipient],
                  [lang==='id'?'Pengirim':'From', selectedEmailLog.fromAddress],
                  ['Reply-To', selectedEmailLog.replyTo || '-'],
                  [lang==='id'?'Saluran':'Channel', mailLabel(selectedEmailLog.channel || 'DEFAULT',lang)],
                  ['Portal',selectedEmailLog.siteCode||(lang==='en'?'Unassigned':'Tanpa portal')],
                  ['Site ID',selectedEmailLog.siteId??'-'],
                  ['User ID',selectedEmailLog.userId??'-'],
                  [lang==='id'?'Kategori':'Category',mailLabel(selectedEmailLog.emailCategory,lang)],
                  ['Template',selectedEmailLog.templateKey||'-'],
                  ['Sender domain',selectedEmailLog.senderDomain||'-'],
                  ['Status', mailLabel(selectedEmailLog.status,lang)],
                  ['Provider ID', selectedEmailLog.providerMessageId || '-'],
                  ['Idempotency Key', selectedEmailLog.idempotencyKey || '-'],
                  [lang==='id'?'Dibuat':'Created', selectedEmailLog.createdAt ? new Date(selectedEmailLog.createdAt).toLocaleString(lang==='id'?'id-ID':'en-US') : '-']
                ].map(([label,value]) => <div key={label} className={`rounded-xl border p-3 ${theme==='dark'?'border-white/10 bg-white/[0.03]':'border-gray-200 bg-gray-50'}`}><p className={`text-[10px] uppercase font-black ${textMuted}`}>{label}</p><p className="mt-1 text-xs font-bold break-all">{value}</p></div>)}
              </div>
              <div className={`rounded-xl border p-4 ${theme==='dark'?'border-white/10':'border-gray-200'}`}><p className={`text-[10px] uppercase font-black ${textMuted}`}>Subject</p><p className="mt-1 font-black">{selectedEmailLog.subject || '-'}</p></div>
              {selectedEmailDiagnostic && (
                <div className={`rounded-xl border p-4 ${theme==='dark'?'border-red-500/25 bg-red-500/[0.06]':'border-red-200 bg-red-50'}`}>
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div>
                      <p className="text-[10px] uppercase font-black text-red-500">{lang==='id'?'Penyebab / Diagnostik':'Cause / Diagnostic'}</p>
                      <p className="mt-1 font-black text-sm">{selectedEmailDiagnostic.title}</p>
                    </div>
                    {selectedEmailDiagnostic.originLabel && <span className="self-start px-2.5 py-1 rounded-lg bg-red-500/10 text-red-500 text-[10px] font-black">Origin: {selectedEmailDiagnostic.originLabel}</span>}
                  </div>
                  {selectedEmailDiagnostic.providerMessage && <p className={`mt-3 text-xs leading-relaxed ${textMuted}`}><b>Resend:</b> {selectedEmailDiagnostic.providerMessage}</p>}
                  {(selectedEmailDiagnostic.bounceType || selectedEmailDiagnostic.bounceSubType || selectedEmailDiagnostic.suppressionType) && <div className={`mt-3 text-[10px] ${textMuted} space-y-1`}>
                    {selectedEmailDiagnostic.suppressionType && <p><b>Suppression type:</b> {selectedEmailDiagnostic.suppressionType}</p>}
                    {String(selectedEmailLog.status || '').toUpperCase() === 'SUPPRESSED' && <p><b>{lang==='id'?'Status suppression':'Suppression status'}:</b> {selectedEmailDiagnostic.suppressionActive ? (lang==='id'?'Aktif':'Active') : (lang==='id'?'Sudah dihapus':'Removed')}</p>}
                    {selectedEmailDiagnostic.bounceType && <p><b>Bounce type:</b> {selectedEmailDiagnostic.bounceType}</p>}
                    {selectedEmailDiagnostic.bounceSubType && <p><b>Bounce subtype:</b> {selectedEmailDiagnostic.bounceSubType}</p>}
                    {selectedEmailDiagnostic.suppressionSourceId && <p className="break-all"><b>Suppression source:</b> {selectedEmailDiagnostic.suppressionSourceId}</p>}
                  </div>}
                  {selectedEmailDiagnostic.action && <div className="mt-3 rounded-lg bg-amber-500/10 p-3 text-xs text-amber-600 dark:text-amber-400"><b>{lang==='id'?'Saran tindakan':'Recommended action'}:</b> {selectedEmailDiagnostic.action}</div>}
                </div>
              )}
              {!selectedEmailDiagnostic && selectedEmailLog.errorMessage && <div className="rounded-xl bg-red-500/10 p-4 text-xs text-red-500"><b>{lang==='id'?'Diagnostik':'Diagnostic'}:</b> {selectedEmailLog.errorMessage}</div>}
              <div>
                <h3 className="font-black mb-3">{lang==='id'?'Riwayat Event Webhook':'Webhook Event History'}</h3>
                <div className="space-y-2">{Array.isArray(selectedEmailLog.events) && selectedEmailLog.events.length ? selectedEmailLog.events.map(event => <div key={event.id} className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${theme==='dark'?'border-white/10':'border-gray-200'}`}><div><p className="font-black text-sm text-cyan-500">{event.eventType}</p><p className={`text-[10px] mt-1 ${textMuted}`}>{event.webhookEventId}</p></div><p className="text-xs font-bold whitespace-nowrap">{event.eventAt ? new Date(event.eventAt).toLocaleString(lang==='id'?'id-ID':'en-US') : '-'}</p></div>) : <p className={`text-sm ${textMuted}`}>{lang==='id'?'Belum ada event webhook. Status ACCEPTED berasal dari respons API pengiriman.':'No webhook events yet. ACCEPTED comes from the send API response.'}</p>}</div>
              </div>
              <p className={`text-[10px] ${textMuted}`}>{lang==='id'?'Isi HTML email dan kode OTP tidak disimpan di Email Log. Log hanya menyimpan metadata delivery untuk troubleshooting. Origin suppression (bounce/complaint/manual) akan tampil jika webhook suppression.added/suppression.removed diaktifkan.':'Email HTML and OTP codes are not stored in Email Log. Only delivery metadata is retained for troubleshooting. Suppression origin (bounce/complaint/manual) appears when suppression.added/suppression.removed webhooks are enabled.'}</p>
            </div>
            <div className={`p-4 border-t flex justify-end ${theme === 'dark' ? 'border-gray-700 bg-gray-900/50' : 'border-gray-200 bg-gray-50'}`}><button onClick={() => setSelectedEmailLog(null)} className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white font-black text-sm">{lang==='id'?'Tutup':'Close'}</button></div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      
      {/* ========================================== */}
      

      {/* ========================================== */}
      
      

      {/* Blog article authoring workspace: full viewport, isolated from Admin navigation. */}
      {showBlogModal && (
        <div className="fixed inset-0 z-[150] overflow-hidden">
          <div ref={blogDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="admin-blog-title" data-authoring-theme={theme} className={`pm-blog-workspace relative flex h-full w-full flex-col overflow-hidden ${theme === 'dark' ? 'bg-[#07111f] text-slate-100' : 'bg-[#f6f8fb] text-slate-900'}`}>
            <header className={`pm-authoring-header px-4 sm:px-7 py-4 border-b flex justify-between items-center gap-3 shrink-0 ${theme==='dark'?'border-gray-700':'border-gray-200'}`}>
              <div className="min-w-0"><h2 id="admin-blog-title" className="text-xl font-black flex items-center gap-2"><FileText className="text-blue-500 shrink-0"/> {editingBlogId ? t.blogModalEdit : t.blogModalAdd}</h2><p className={`text-xs mt-1 ${textMuted}`}>{lang === 'id' ? 'Ruang kerja artikel · Indonesia & English' : 'Article workspace · Indonesian & English'}</p></div>
              <div className="flex shrink-0 items-center gap-3">
                <span className={`hidden rounded-full border px-3 py-1.5 text-xs font-bold sm:inline-flex ${theme === 'dark' ? 'border-slate-600 text-slate-300' : 'border-slate-200 text-slate-600'}`}>
                  {blogForm.publishMode === 'DRAFT' ? (lang === 'id' ? 'Draf' : 'Draft') : blogForm.publishMode === 'SCHEDULE' ? (lang === 'id' ? 'Terjadwal' : 'Scheduled') : (lang === 'id' ? 'Publikasikan' : 'Publish')}
                </span>
                <button type="button" aria-label={lang==='id'?'Tutup editor blog':'Close blog editor'} disabled={isSavingBlog||blogUploadCount>0} onClick={()=>setShowBlogModal(false)} className="pm-touch-target p-2 text-gray-500 hover:text-red-500 disabled:opacity-40 disabled:cursor-not-allowed"><X size={24}/></button>
              </div>
            </header>
            <div className="pm-blog-article-body min-h-0 min-w-0 overflow-x-hidden overflow-y-auto flex-1 overscroll-contain custom-scrollbar"><div className="pm-authoring-body mx-auto w-full min-w-0 max-w-[1500px] p-4 sm:p-7 space-y-5 sm:space-y-7">
                  <section id="pm-blog-info" className={`pm-authoring-card pm-blog-article-section min-w-0 max-w-full rounded-2xl border p-5 ${theme === 'dark' ? 'border-[#24354a] bg-[#0c1b2d]' : 'border-slate-200 bg-white'}`}>
                    <div className="mb-6 flex items-start gap-3 border-b border-gray-500/15 pb-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-sm font-black text-cyan-500">01</span>
                      <div className="min-w-0">
                        <h3 className="text-lg font-black">{lang === 'id' ? 'Informasi Artikel' : 'Article Details'}</h3>
                        <p className={`mt-1 text-sm ${textMuted}`}>{lang === 'id' ? 'Mulai dari judul, alamat URL, kategori, dan kata kunci.' : 'Start with titles, URL slug, category, and tags.'}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div><label className="block text-xs font-bold mb-1 text-gray-500">Judul Artikel (ID) *</label><input type="text" value={blogForm.title} onChange={(e) => setBlogForm({...blogForm, title: e.target.value})} className={`w-full p-2.5 rounded-lg border outline-none ${inputClass}`} placeholder="Judul besar..." /></div>
                    <div><label className="block text-xs font-bold mb-1 text-gray-500">Article Title (EN) *</label><input type="text" value={blogForm.titleEn} onChange={(e) => setBlogForm({...blogForm, titleEn: e.target.value})} className={`w-full p-2.5 rounded-lg border outline-none ${inputClass}`} placeholder="Main article title..." /></div>
                    <div className="md:col-span-2"><label className="block text-xs font-bold mb-1 text-gray-500">{t.blogSlugLabel}</label><input type="text" value={blogForm.slug} onChange={(e) => setBlogForm({...blogForm, slug: e.target.value})} className={`w-full p-2.5 rounded-lg border outline-none ${inputClass}`} placeholder="contoh-artikel" /></div>
                   <div className="md:col-span-2">
                     <label className="block text-xs font-bold mb-1 text-gray-500">{lang==='id'?'Kategori Blog':'Blog Category'}</label>
                     <select value={blogForm.categoryId} onChange={e=>setBlogForm({...blogForm,categoryId:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`}>
                       <option value="">{lang==='id'?'Tanpa kategori':'No category'}</option>
                       {blogCategories.map(category=><option key={category.id} value={category.id}>{lang==='en'?(category.nameEn||category.name):category.name}{category.isActive===false?' · INACTIVE':''}</option>)}
                     </select>
                     <p className={`text-[10px] mt-1 ${textMuted}`}>{lang==='id'?'Kategori dikelola dari menu Kategori Blog; artikel tidak lagi membuat kategori bebas.':'Categories are managed from Blog Categories; articles no longer create free-form categories.'}</p>
                   </div>
                   <div><label className="block text-xs font-bold mb-1 text-gray-500">Tags (ID)</label><input value={blogForm.tags} onChange={e=>setBlogForm({...blogForm,tags:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`} placeholder="karier, lowongan kerja, tips"/><p className={`text-[10px] mt-1 ${textMuted}`}>Pisahkan dengan koma.</p></div>
                   <div><label className="block text-xs font-bold mb-1 text-gray-500">Tags (EN)</label><input value={blogForm.tagsEn} onChange={e=>setBlogForm({...blogForm,tagsEn:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`} placeholder="career, jobs, tips"/><p className={`text-[10px] mt-1 ${textMuted}`}>Separate with commas.</p></div>
                    </div>
                  </section>
                  <section id="pm-blog-summary" className={`pm-authoring-card pm-blog-article-section min-w-0 max-w-full rounded-2xl border p-5 ${theme === 'dark' ? 'border-[#24354a] bg-[#0c1b2d]' : 'border-slate-200 bg-white'}`}>
                    <div className="mb-6 flex items-start gap-3 border-b border-gray-500/15 pb-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-sm font-black text-cyan-500">02</span>
                      <div className="min-w-0">
                        <h3 className="text-lg font-black">{lang === 'id' ? 'Ringkasan Artikel' : 'Article Summary'}</h3>
                        <p className={`mt-1 text-sm ${textMuted}`}>{lang === 'id' ? 'Ringkasan tampil pada kartu artikel dan menjadi deskripsi pencarian jika deskripsi SEO belum diisi.' : 'Excerpts appear on blog cards and may be used as fallback descriptions.'}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                   <div><label className="block text-xs font-bold mb-1 text-gray-500">Ringkasan / Excerpt (ID)</label><textarea rows="3" value={blogForm.excerpt} onChange={e=>setBlogForm({...blogForm,excerpt:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`} placeholder="Ringkasan artikel untuk daftar artikel dan deskripsi pencarian."/></div>
                   <div><label className="block text-xs font-bold mb-1 text-gray-500">Summary / Excerpt (EN)</label><textarea rows="3" value={blogForm.excerptEn} onChange={e=>setBlogForm({...blogForm,excerptEn:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`} placeholder="Article summary for blog cards and metadata fallback."/></div>
                    </div>
                  </section>
                  <section id="pm-blog-content-id" className={`pm-authoring-card pm-blog-article-section min-w-0 max-w-full rounded-2xl border p-5 ${blogEditorFullscreen === 'id' ? 'pm-blog-editor-fullscreen' : ''} ${theme === 'dark' ? 'border-[#24354a] bg-[#0c1b2d]' : 'border-slate-200 bg-white'}`}>
                    <div className="mb-6 flex items-start gap-3 border-b border-gray-500/15 pb-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-sm font-black text-cyan-500">03</span>
                      <div className="min-w-0">
                        <h3 className="text-lg font-black">{lang === 'id' ? 'Tulis Konten Bahasa Indonesia' : 'Write Indonesian Content'}</h3>
                        <p className={`mt-1 text-sm ${textMuted}`}>{lang === 'id' ? 'Ruang menulis lebar untuk artikel lengkap. Gunakan toolbar untuk menyisipkan media, rumus dan format teks.' : 'A full-width writing area. Use the toolbar for media, equations and text formatting.'}</p>
                      </div>
                    </div>
                     <div className="pm-blog-editor-actions sticky top-0 z-20 mb-2 flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-2">
                       <label className="block text-xs font-bold text-gray-500">Konten Artikel (ID) *</label>
                     </div>
                     <div className="lb-rich-editor-wrap min-w-0 w-full max-w-full">
                       <LokerRichTextEditor
                         mode="article" language={lang}
                         config={{placeholder:'Tulis artikel dalam Bahasa Indonesia…'}}
                         data={blogForm.content}
                         onReady={editor => { blogEditorsRef.current.id=editor; }}
                         onBrowseMedia={()=>openBlogMedia('id','media')}
                         onUploadMedia={uploadBlogMedia} onUploadChange={blogUploadChange}
                         disabled={isSavingBlog} articleFullscreen={blogEditorFullscreen==='id'} onToggleFullscreen={()=>setBlogEditorFullscreen(v=>v==='id'?null:'id')}
                         onChange={(event, editor) => setBlogForm(prev => ({ ...prev, content: editor.getData() }))}
                       />
                     </div>
                  </section>
                  <section id="pm-blog-content-en" className={`pm-authoring-card pm-blog-article-section min-w-0 max-w-full rounded-2xl border p-5 ${blogEditorFullscreen === 'en' ? 'pm-blog-editor-fullscreen' : ''} ${theme === 'dark' ? 'border-[#24354a] bg-[#0c1b2d]' : 'border-slate-200 bg-white'}`}>
                    <div className="mb-6 flex items-start gap-3 border-b border-gray-500/15 pb-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-sm font-black text-cyan-500">04</span>
                      <div className="min-w-0">
                        <h3 className="text-lg font-black">{lang === 'id' ? 'Tulis Konten Bahasa Inggris' : 'Write English Content'}</h3>
                        <p className={`mt-1 text-sm ${textMuted}`}>{lang === 'id' ? 'Tulis versi Inggris dengan ruang editor tersendiri dan ukuran yang sama.' : 'Write the English version with the same full-width editing area.'}</p>
                      </div>
                    </div>
                     <div className="pm-blog-editor-actions sticky top-0 z-20 mb-2 flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-2">
                       <label className="block text-xs font-bold text-gray-500">Article Content (EN) *</label>
                     </div>
                     <div className="lb-rich-editor-wrap min-w-0 w-full max-w-full">
                       <LokerRichTextEditor
                         mode="article" language={lang}
                         config={{placeholder:'Write your article in English…'}}
                         data={blogForm.contentEn}
                         onReady={editor => { blogEditorsRef.current.en=editor; }}
                         onBrowseMedia={()=>openBlogMedia('en','media')}
                         onUploadMedia={uploadBlogMedia} onUploadChange={blogUploadChange}
                         disabled={isSavingBlog} articleFullscreen={blogEditorFullscreen==='en'} onToggleFullscreen={()=>setBlogEditorFullscreen(v=>v==='en'?null:'en')}
                         onChange={(event, editor) => setBlogForm(prev => ({ ...prev, contentEn: editor.getData() }))}
                       />
                     </div>
                  </section>
                  <section id="pm-blog-media" className={`pm-authoring-card pm-blog-article-section min-w-0 max-w-full rounded-2xl border p-5 ${theme === 'dark' ? 'border-[#24354a] bg-[#0c1b2d]' : 'border-slate-200 bg-white'}`}>
                    <div className="mb-6 flex items-start gap-3 border-b border-gray-500/15 pb-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-sm font-black text-cyan-500">05</span>
                      <div className="min-w-0">
                        <h3 className="text-lg font-black">{lang === 'id' ? 'Gambar Sampul & Aksesibilitas' : 'Cover Image & Accessibility'}</h3>
                        <p className={`mt-1 text-sm ${textMuted}`}>{lang === 'id' ? 'Gambar utama untuk kartu blog dan detail artikel. Lengkapi teks alternatif dan caption bilingual.' : 'The main image for blog cards and article pages. Add alt text and bilingual captions.'}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      <div className="md:col-span-2">
                        <label className="mb-2 block text-sm font-bold">{t.blogCoverLabel}</label>
                        <p className={`mb-3 text-xs ${textMuted}`}>{lang === 'id' ? 'Standar 16:9 · 1600 × 900 px · JPG, PNG, WebP · Maks. 10 MB. Sesuaikan gambar sebelum digunakan.' : 'Standard 16:9 · 1600 × 900 px · JPG, PNG, WebP · Max. 10 MB. Adjust the image before use.'}</p>
                        <input type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" disabled={isSavingBlog || Boolean(blogCoverCropFile)} onChange={handleSelectBlogCover} className={`w-full rounded-xl border p-3 text-sm ${inputClass} file:mr-4 file:rounded-lg file:border-0 file:bg-cyan-500/10 file:px-4 file:py-2 file:font-bold file:text-cyan-600`} />
                        <button type="button" disabled={isSavingBlog||Boolean(blogCoverCropFile)} className="mt-2 inline-flex items-center gap-2 rounded-lg border border-gray-500/40 px-3 py-2 text-sm font-bold" onClick={()=>setBlogPicker({purpose:'cover'})}><Folder size={16}/>{lang==='id'?'Pilih sampul dari Pengelola Berkas':'Choose cover from File Manager'}</button>
                        {blogCoverError && <p role="alert" className="mt-2 text-xs text-red-500">{blogCoverError}</p>}
                        {(blogForm.file || blogForm.coverImage) && <div className="mt-3 max-w-[480px]">
                          <div className={`aspect-[16/9] overflow-hidden rounded-xl border border-gray-500/20 ${theme === 'dark' ? 'bg-[#111f31]' : 'bg-slate-100'}`}>
                            {blogForm.file ? <LocalFilePreviewImage file={blogForm.file} alt={lang === 'id' ? 'Pratinjau gambar sampul baru' : 'New cover image preview'} className="h-full w-full object-contain"/> : <img src={mediaSrc(blogForm.coverImage)} alt={lang === 'id' ? 'Sampul saat ini' : 'Current cover'} className="h-full w-full object-contain"/>}
                          </div>
                          {blogForm.file && <div className="mt-2 flex flex-wrap items-center gap-3 text-xs"><span className="inline-flex items-center gap-1 font-bold text-emerald-500"><CheckCircle size={14}/>1600 × 900 px · 16:9</span><button type="button" disabled={isSavingBlog} onClick={() => setBlogCoverCropFile(blogCoverSourceFile || blogForm.file)} className="inline-flex items-center gap-1 font-bold text-cyan-500"><Scissors size={14}/>{lang === 'id' ? 'Sesuaikan ulang' : 'Adjust again'}</button><button type="button" disabled={isSavingBlog} onClick={() => { setBlogForm(prev => ({...prev, file: null})); setBlogCoverSourceFile(null); }} className="font-bold text-red-500">{lang === 'id' ? 'Batalkan gambar baru' : 'Discard new image'}</button></div>}
                        </div>}
                      </div>
                     <div><label className="block text-xs font-bold mb-1">Alt Cover (ID)</label><input placeholder={lang==='id'?"Deskripsi alternatif gambar":"Image alternative text"} value={blogForm.coverImageAlt} onChange={e=>setBlogForm({...blogForm,coverImageAlt:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`}/></div>
                     <div><label className="block text-xs font-bold mb-1">Cover Alt (EN)</label><input placeholder={lang==='id'?"English image alternative text":"English image alternative text"} value={blogForm.coverImageAltEn} onChange={e=>setBlogForm({...blogForm,coverImageAltEn:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`}/></div>
                   <div><label className="block text-xs font-bold mb-1 text-gray-500">{lang==='id'?'Caption Gambar Sampul (ID)':'Cover Image Caption (ID)'}</label><textarea rows="2" value={blogForm.coverImageCaption} onChange={e=>setBlogForm({...blogForm,coverImageCaption:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`} placeholder={lang==='id'?'Contoh: Dokumentasi Seminar Motivasi UBSI 2026.':'Example: Documentation of UBSI Motivation Seminar 2026.'}/></div>
                   <div><label className="block text-xs font-bold mb-1 text-gray-500">Cover Image Caption (EN)</label><textarea rows="2" value={blogForm.coverImageCaptionEn} onChange={e=>setBlogForm({...blogForm,coverImageCaptionEn:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`} placeholder="Example: Documentation of UBSI Motivation Seminar 2026."/></div>
                    </div>
                  </section>
                  <section id="pm-blog-seo" className={`pm-authoring-card pm-blog-article-section min-w-0 max-w-full rounded-2xl border p-5 ${theme === 'dark' ? 'border-[#24354a] bg-[#0c1b2d]' : 'border-slate-200 bg-white'}`}>
                    <div className="mb-6 flex items-start gap-3 border-b border-gray-500/15 pb-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-sm font-black text-cyan-500">06</span>
                      <div className="min-w-0">
                        <h3 className="text-lg font-black">{lang === 'id' ? 'SEO & Tampilan Pencarian' : 'SEO & Search Appearance'}</h3>
                        <p className={`mt-1 text-sm ${textMuted}`}>{lang === 'id' ? 'Atur judul dan deskripsi mesin pencari. Kolom lanjutan boleh dibiarkan kosong untuk memakai nilai otomatis.' : 'Configure search titles and descriptions. Advanced fields can be left blank to use defaults.'}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                     <div><label className="block text-xs font-bold mb-1">SEO Title (ID) <span className="text-gray-400">({blogForm.seoTitle.length})</span></label><input value={blogForm.seoTitle} onChange={e=>setBlogForm({...blogForm,seoTitle:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`} placeholder={`${blogForm.title||'Judul Artikel'} | ${articlePreviewBrand}`}/></div>
                     <div><label className="block text-xs font-bold mb-1">SEO Title (EN) <span className="text-gray-400">({blogForm.seoTitleEn.length})</span></label><input value={blogForm.seoTitleEn} onChange={e=>setBlogForm({...blogForm,seoTitleEn:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`} placeholder={`${blogForm.titleEn||'Article Title'} | ${articlePreviewBrand}`}/></div>
                     <div><label className="block text-xs font-bold mb-1">Meta Description (ID) <span className="text-gray-400">({blogForm.metaDescription.length})</span></label><textarea placeholder={lang==='id'?"Ringkasan untuk mesin pencari":"Search engine summary"} rows="3" value={blogForm.metaDescription} onChange={e=>setBlogForm({...blogForm,metaDescription:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`}/></div>
                     <div><label className="block text-xs font-bold mb-1">Meta Description (EN) <span className="text-gray-400">({blogForm.metaDescriptionEn.length})</span></label><textarea placeholder={lang==='id'?"English search engine summary":"English search engine summary"} rows="3" value={blogForm.metaDescriptionEn} onChange={e=>setBlogForm({...blogForm,metaDescriptionEn:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`}/></div>
                      <div className="md:col-span-2 mt-2"><h4 className="text-sm font-black">{lang === 'id' ? 'Pratinjau hasil pencarian' : 'Search preview'}</h4></div>
                     <div className="min-w-0 break-words p-4 rounded-xl border border-gray-500/20"><p className="text-[10px] uppercase tracking-wider text-gray-500 font-black">Google Preview · ID</p><p className="mt-2 text-blue-600 dark:text-blue-400 font-medium">{blogForm.seoTitle||`${blogForm.title||'Judul Artikel'} | ${articlePreviewBrand}`}</p><p className="text-xs text-green-700 dark:text-green-400">{articlePreviewHost}{articlePath({slug:blogForm.slug||'slug-artikel',publishedAt:articlePreviewDate})}</p><p className={`mt-1 text-xs ${textMuted}`}>{blogForm.metaDescription||blogForm.excerpt||'Jika kosong, deskripsi pencarian diambil dari ringkasan atau isi artikel.'}</p></div>
                     <div className="min-w-0 break-words p-4 rounded-xl border border-gray-500/20"><p className="text-[10px] uppercase tracking-wider text-gray-500 font-black">Google Preview · EN</p><p className="mt-2 text-blue-600 dark:text-blue-400 font-medium">{blogForm.seoTitleEn||`${blogForm.titleEn||'Article Title'} | ${articlePreviewBrand}`}</p><p className="text-xs text-green-700 dark:text-green-400">{articlePreviewHost}/en{articlePath({slug:blogForm.slug||'article-slug',publishedAt:articlePreviewDate})}</p><p className={`mt-1 text-xs ${textMuted}`}>{blogForm.metaDescriptionEn||blogForm.excerptEn||'Meta description falls back to the excerpt/content.'}</p></div>
                      <div className="md:col-span-2 mt-3"><h4 className="text-sm font-black">{lang === 'id' ? 'Pengaturan SEO lanjutan' : 'Advanced SEO'}</h4><p className={`mt-1 text-xs ${textMuted}`}>{lang === 'id' ? 'Kosongkan URL Canonical dan OG jika menggunakan nilai bawaan artikel.' : 'Leave Canonical and OG URLs blank to use the article defaults.'}</p></div>
                     <div><label className="block text-xs font-bold mb-1">Canonical URL <span className="text-gray-400">(advanced)</span></label><input value={blogForm.canonicalUrl} onChange={e=>setBlogForm({...blogForm,canonicalUrl:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`} placeholder="Kosongkan untuk menggunakan alamat artikel otomatis."/></div>
                     <div><label className="block text-xs font-bold mb-1">OG / Social Image URL</label><input value={blogForm.ogImage} onChange={e=>setBlogForm({...blogForm,ogImage:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`} placeholder={lang==='id'?'Kosong = cover artikel.':'Blank = article cover.'}/></div>
                     {networkEnabled&&adminAccess?.isSuperAdmin&&<section className="md:col-span-2 hk-v7-editor-scope"><h3>Distribusi artikel</h3>{articleSitesError&&<p role="alert" className="text-red-500">{articleSitesError}</p>}<label>Portal asal<select required value={blogForm.originSiteId||articleSites.find(s=>(editingBlogId?s.code==='lokerbumiayu':s.kind==='NETWORK'))?.id||''} onChange={e=>setBlogForm(f=>({...f,originSiteId:e.target.value}))}><option value="">Pilih portal</option>{articleSites.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label className="hk-v7-checkbox"><input type="checkbox" checked={blogForm.shareAllPortals} onChange={e=>setBlogForm(f=>({...f,shareAllPortals:e.target.checked}))}/> Bagikan ke semua portal</label><p>Jika tidak dicentang, artikel hanya tampil di portal asal.</p></section>}<label className="md:col-span-2 flex items-center gap-3 p-3 rounded-xl border border-red-500/20 bg-red-500/5"><input type="checkbox" checked={blogForm.noIndex} onChange={e=>setBlogForm({...blogForm,noIndex:e.target.checked})} className="w-4 h-4 accent-red-500"/><span><span className="block text-sm font-black text-red-500">Noindex</span><span className={`block text-xs ${textMuted}`}>{lang==='id'?'Artikel tetap bisa dibuka, tetapi diminta tidak diindeks mesin pencari.':'Article remains accessible but is requested not to be indexed.'}</span></span></label>
                    </div>
                  </section>
                  <section id="pm-blog-publish" className={`pm-authoring-card pm-blog-article-section min-w-0 max-w-full rounded-2xl border p-5 ${theme === 'dark' ? 'border-[#24354a] bg-[#0c1b2d]' : 'border-slate-200 bg-white'}`}>
                    <div className="mb-6 flex items-start gap-3 border-b border-gray-500/15 pb-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-sm font-black text-cyan-500">07</span>
                      <div className="min-w-0">
                        <h3 className="text-lg font-black">{lang === 'id' ? 'Pengaturan Publikasi' : 'Publication Settings'}</h3>
                        <p className={`mt-1 text-sm ${textMuted}`}>{lang === 'id' ? 'Pilih draf, publikasi langsung, atau jadwal terbit. Periksa kembali sebelum menyimpan.' : 'Choose draft, publish now, or schedule. Review your article before saving.'}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      <div>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold mb-1 text-gray-500">{t.blogStatusLabel}</label>
                        <select
                          value={blogForm.publishMode}
                          onChange={(e) => {
                            const mode = e.target.value;
                            setBlogForm(prev => ({ ...prev, publishMode: mode, isPublished: mode !== 'DRAFT', publishedAt: mode === 'SCHEDULE' ? prev.publishedAt : '' }));
                          }}
                          className={`w-full p-2.5 rounded-lg border outline-none ${inputClass}`}
                        >
                          <option value="DRAFT">{t.optSaveDraft}</option>
                          <option value="NOW">{t.optPubNow}</option>
                          <option value="SCHEDULE">{lang === 'id' ? 'Jadwalkan Publikasi' : 'Schedule Publication'}</option>
                        </select>
                      </div>
                      {blogForm.publishMode === 'SCHEDULE' && (
                        <div>
                          <label className="block text-xs font-bold mb-1 text-gray-500">{lang==='id'?'Tanggal & Waktu Publikasi':'Publish Date & Time'}</label>
                          <input type="datetime-local" value={blogForm.publishedAt} onChange={e=>setBlogForm({...blogForm,publishedAt:e.target.value})} className={`w-full p-2.5 rounded-lg border outline-none ${inputClass}`}/>
                          <p className={`text-[10px] mt-1 ${textMuted}`}>{lang==='id'?'Waktu ini mengikuti zona waktu browser Anda. Artikel baru tampil setelah waktu tersebut tercapai.':'This uses your browser timezone. The article appears only after the scheduled time is reached.'}</p>
                        </div>
                      )}
                      {blogForm.publishMode === 'NOW' && (
                        <p className={`text-[10px] ${textMuted}`}>{lang==='id'?'Terbitkan sekarang memakai waktu server saat disimpan. Artikel langsung tersedia di halaman Blog.':'Publish Now uses server time when saved. The article becomes immediately available on Blog.'}</p>
                      )}
                    </div>
                      </div>
                      <div>
                   <label className="md:col-span-2 flex items-center gap-3 p-3 rounded-xl border border-amber-500/30 bg-amber-500/5 cursor-pointer"><input type="checkbox" checked={blogForm.isPinned} onChange={e=>setBlogForm({...blogForm,isPinned:e.target.checked})} className="w-4 h-4 accent-amber-500"/><Pin size={17} className="text-amber-500"/><span><span className="block text-sm font-black">{lang==='id'?'Sematkan Artikel':'Pin Article'}</span><span className={`block text-xs ${textMuted}`}>{lang==='id'?'Artikel disematkan selalu ditempatkan sebelum artikel biasa pada halaman Blog.':'Pinned articles are always placed before regular articles on the Blog page.'}</span></span></label>
                      </div>
                    </div>
                  </section>
              </div>
            </div>
            <footer className={`pm-authoring-footer p-4 sm:px-7 border-t flex justify-end gap-3 shrink-0 ${theme==='dark'?'border-gray-700 bg-gray-900/50':'border-gray-200 bg-gray-50'}`}>
              <p className={`hidden mr-auto self-center text-xs sm:block ${textMuted}`}>{lang === 'id' ? 'Perubahan disimpan saat Anda menekan Simpan Artikel.' : 'Changes are saved when you click Save Article.'}</p>
              <button type="button" disabled={isSavingBlog||blogUploadCount>0} onClick={()=>setShowBlogModal(false)} className="px-5 py-2.5 rounded-xl font-bold text-sm disabled:opacity-40 disabled:cursor-not-allowed">{t.cancelBtn}</button>
              <button type="button" onClick={handleSaveBlog} disabled={isSavingBlog || blogUploadCount>0 || Boolean(blogCoverCropFile)} className="pm-authoring-save px-6 py-2.5 text-white font-bold rounded-xl text-sm disabled:opacity-50 flex items-center gap-2">{isSavingBlog ? <><RefreshCw size={16} className="animate-spin"/>{t.saving}</> : <><CheckCircle size={16}/>{t.saveBlogBtn}</>}</button>
            </footer>
            {blogCoverCropFile && <BlogCoverCropModal file={blogCoverCropFile} lang={lang} theme={theme} onCancel={() => setBlogCoverCropFile(null)} onApply={(croppedFile) => { setBlogCoverSourceFile(blogCoverCropFile); setBlogForm(prev => ({ ...prev, file: croppedFile })); setBlogCoverCropFile(null); }} />}
            {blogPicker&&<AdminGalleryPicker open lang={lang} theme={theme} purpose={blogPicker.purpose} onClose={()=>setBlogPicker(null)} onSelect={insertBlogMedia}/>}
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* MODAL KATEGORI BLOG */}
      {/* ========================================== */}
      {showBlogCategoryModal && (
        <div className="fixed inset-0 bg-black/60 z-[120] flex items-center justify-center p-4 sm:p-6 backdrop-blur-sm overflow-y-auto">
          <div ref={blogCategoryDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="admin-blog-category-title" className={`hk-clean-admin-dialog relative w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${theme === 'dark' ? 'bg-[#07111f] border border-gray-700' : 'bg-white'}`}>
            <div className={`px-6 py-4 border-b flex justify-between items-center shrink-0 ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
              <div>
                <h2 id="admin-blog-category-title" className="text-xl font-black flex items-center gap-2"><Layers className="text-blue-500"/> {editingBlogCategoryId ? t.blogCategoryModalEdit : t.blogCategoryModalAdd}</h2>
                <p className={`text-xs mt-1 ${textMuted}`}>{lang==='id'?'Kategori menjadi master terstruktur untuk filter dan navigasi Blog.':'Categories are structured master data for Blog filtering and navigation.'}</p>
              </div>
              <button type="button" aria-label={lang==='id'?'Tutup kategori blog':'Close blog category'} onClick={() => setShowBlogCategoryModal(false)} className="pm-touch-target text-gray-500 hover:text-red-500"><X size={24}/></button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 space-y-4 custom-scrollbar">
              <div className="hk-clean-admin-form-grid grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><label className="block text-xs font-bold mb-1 text-gray-500">Nama Kategori (ID) *</label><input value={blogCategoryForm.name} onChange={e=>setBlogCategoryForm({...blogCategoryForm,name:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`} placeholder="Tutorial"/></div>
                <div><label className="block text-xs font-bold mb-1 text-gray-500">Category Name (EN) *</label><input value={blogCategoryForm.nameEn} onChange={e=>setBlogCategoryForm({...blogCategoryForm,nameEn:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`} placeholder="Tutorial"/></div>
                <div className="md:col-span-2"><label className="block text-xs font-bold mb-1 text-gray-500">Slug</label><input value={blogCategoryForm.slug} onChange={e=>setBlogCategoryForm({...blogCategoryForm,slug:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`} placeholder={lang==='id'?'Kosong = otomatis dari nama kategori':'Blank = generated from category name'}/></div>
                <div><label className="block text-xs font-bold mb-1 text-gray-500">Deskripsi (ID)</label><textarea rows="4" value={blogCategoryForm.description} onChange={e=>setBlogCategoryForm({...blogCategoryForm,description:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`} placeholder="Deskripsi singkat kategori..."/></div>
                <div><label className="block text-xs font-bold mb-1 text-gray-500">Description (EN)</label><textarea rows="4" value={blogCategoryForm.descriptionEn} onChange={e=>setBlogCategoryForm({...blogCategoryForm,descriptionEn:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`} placeholder="Short category description..."/></div>
                <div><label className="block text-xs font-bold mb-1 text-gray-500">{lang==='id'?'Urutan':'Sort Order'}</label><input placeholder={lang==='id'?"0":"0"} type="number" min="0" value={blogCategoryForm.sortOrder} onChange={e=>setBlogCategoryForm({...blogCategoryForm,sortOrder:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`}/></div>
                <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer ${blogCategoryForm.isActive?'border-green-500/30 bg-green-500/5':'border-gray-500/30'}`}><input type="checkbox" checked={blogCategoryForm.isActive} onChange={e=>setBlogCategoryForm({...blogCategoryForm,isActive:e.target.checked})} className="w-4 h-4 accent-green-500"/><span><span className="block text-sm font-black">{lang==='id'?'Kategori Aktif':'Active Category'}</span><span className={`block text-[10px] ${textMuted}`}>{lang==='id'?'Kategori aktif tampil di navigasi Blog publik.':'Active categories appear in public Blog navigation.'}</span></span></label>
              </div>
            </div>
            <div className={`p-4 border-t flex justify-end gap-3 shrink-0 ${theme === 'dark' ? 'border-gray-700 bg-gray-900/50' : 'border-gray-200 bg-gray-50'}`}>
              <button onClick={() => setShowBlogCategoryModal(false)} className="lb-button lb-outline">{t.cancelBtn}</button>
              <button onClick={handleSaveBlogCategory} disabled={isSavingBlogCategory} className="lb-button disabled:opacity-50">{isSavingBlogCategory?t.saving:<><CheckCircle size={16}/>{t.saveBtn}</>}</button>
            </div>
          </div>
        </div>
      )}

      <main ref={catalystDrawer.mainRef} className="hk-cat-main flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* UNIFIED TOP NAVBAR */}
        <header className={`hk-admin-uat-header h-16 sm:h-20 border-b ${theme==='dark'?'border-[#1e3855] bg-[#07111f]/80':'border-gray-200 bg-white/80'} backdrop-blur-md flex items-center justify-between px-3 sm:px-6 shadow-sm shrink-0 gap-2 sm:gap-4 z-40 sticky top-0`}>
          
          <div className="hk-admin-uat-left flex items-center gap-2 flex-1 min-w-0 max-w-[500px]">
            <button type="button" className="lb-admin-collapse-toggle" aria-expanded={!lbCollapsed} aria-label={lang==='id'?'Ciutkan / perluas sidebar':'Toggle sidebar'} title={lang==='id'?'Ciutkan / perluas sidebar':'Toggle sidebar'} onClick={()=>setLbCollapsed(v=>{try{localStorage.setItem("lb-admin-collapsed",v?"0":"1")}catch{}return !v})}><Menu size={20}/></button><button type="button" aria-label={lang === 'id' ? 'Buka menu administrasi' : 'Open administration menu'} aria-expanded={isMobileMenuOpen} aria-controls="hk-admin-navigation" ref={catalystDrawer.triggerRef} onClick={(e) => { e.stopPropagation(); setIsMobileMenuOpen(true); }} className={`lb-admin-mobile-toggle pm-touch-target p-2 rounded-lg md:hidden ${textMuted} hover:text-cyan-500 hover:bg-gray-500/10 shrink-0`}>
              <Menu size={22} />
            </button>
            <div className="hk-admin-uat-title flex-1 min-w-0 overflow-hidden" title={adminPageTitle}>
              <p className="block w-full text-sm sm:text-base font-black truncate">{adminPageTitle}</p>
              <p className={`ops-caption text-[11px] sm:text-xs truncate ${textMuted}`}>
                {!children && isAdminDataTableTab
                  ? (lang === 'id' ? `${effectiveAdminTableTotalItems.toLocaleString('id-ID')} hasil` : `${effectiveAdminTableTotalItems.toLocaleString('en-US')} filtered records`)
                  : (lang === 'id' ? `Panel administrasi ${adminBrand}` : `${adminBrand} administration`)}
              </p>
            </div>
          </div>
          
          <div className="hk-admin-uat-tools flex items-center gap-1 sm:gap-4 md:gap-6 shrink-0">
            <HaloNotificationCenterV17b key={adminUserId} en={lang==='en'} pendingProofs={pendingProofs}/>{pendingProofs>0&&<Link to="/admin/transaksi?status=MANUAL_REVIEW" className="hk-proof-header-link" aria-label={lang==='id'?`${pendingProofs} bukti transfer menunggu pemeriksaan`:`${pendingProofs} transfer proofs awaiting review`} title={lang==='id'?'Bukti transfer menunggu pemeriksaan':'Transfer proofs awaiting review'}><CreditCard size={19} aria-hidden="true"/><span className="hk-proof-badge" aria-hidden="true">{pendingProofs>99?'99+':pendingProofs}</span></Link>}
            <div className={`hidden lg:flex items-center gap-6 font-bold text-sm ${textMuted} mr-2`}>
               <a href={portalUrl+"/lowongan-kerja"} className={`hover:text-cyan-500 transition-colors flex items-center gap-1`}><ShoppingBag size={16}/> {lang==='id'?'Lowongan':'Jobs'}</a>
               <a href={portalUrl+"/artikel"} className={`hover:text-cyan-500 transition-colors`}>{t.blogNav}</a>
            </div>

            <div className={`lb-admin-theme-tools flex items-center gap-0.5 sm:gap-2 border-r ${theme==='dark'?'border-gray-700':'border-gray-300'} pr-1 sm:pr-4 md:pr-6`}>
              <button type="button" aria-label={lang==='id'?'Ubah tema':'Change theme'} onClick={toggleTheme} className={`pm-touch-target p-1.5 sm:p-2 rounded-full transition-colors ${textMuted} hover:text-cyan-500 hover:bg-gray-500/10`}>
                 <Moon className={`w-[18px] h-[18px] sm:w-5 sm:h-5 ${theme === 'dark' ? 'hidden' : 'block'}`} />
                 <Sun className={`w-[18px] h-[18px] sm:w-5 sm:h-5 ${theme === 'light' ? 'hidden' : 'block'}`} />
              </button>
              <button type="button" aria-label={lang==='id'?'Ubah bahasa':'Change language'} onClick={toggleLang} className={`pm-touch-target p-1.5 sm:p-2 rounded-full transition-colors flex items-center gap-1 font-bold uppercase text-[10px] sm:text-sm ${textMuted} hover:text-cyan-500 hover:bg-gray-500/10`}>
                 <Globe className="w-[16px] h-[16px] sm:w-5 sm:h-5"/> <span className="hidden sm:inline">{lang}</span>
              </button>
            </div>

            <div className="relative flex items-center gap-2 sm:gap-4">
              <div className="text-right hidden lg:block">
                 <p className="text-sm font-bold flex items-center gap-1">{t.helloAdmin}</p>
                 <p onClick={() => centralHub?window.location.assign('/'):navigate('/')} className="text-[10px] text-cyan-500 cursor-pointer font-bold hover:underline">{t.toPublicSite}</p>
              </div>
              <button type="button" aria-haspopup="menu" aria-expanded={isUserMenuOpen} aria-label={lang==='id'?'Buka menu administrator':'Open administrator menu'} onClick={(e) => { e.stopPropagation(); setIsUserMenuOpen(!isUserMenuOpen); }} className={`pm-touch-target w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-tr from-blue-400 to-indigo-500 flex items-center justify-center font-bold text-white text-sm sm:text-base shadow-sm hover:ring-2 hover:ring-blue-500 transition-all focus:outline-none shrink-0`}>
                A
              </button>

              {/* DROPDOWN USER MENU */}
              {isUserMenuOpen && (
                <div role="menu" aria-label={lang==='id'?'Menu administrator':'Administrator menu'} onClick={(e) => e.stopPropagation()} className={`absolute top-12 right-0 w-56 max-w-[calc(100vw-1.5rem)] sm:w-64 ${theme === 'dark' ? 'bg-[#0d1a2b] border-[#1e3855]' : 'bg-white border-gray-200'} border rounded-xl shadow-2xl py-2 z-[999]`}>
                  <div className={`px-4 py-4 border-b ${theme==='dark'?'border-gray-700':'border-gray-100'} flex items-center gap-3`}>
                    <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-tr from-blue-400 to-indigo-500 flex items-center justify-center font-bold text-base sm:text-lg text-white shrink-0`}>A</div>
                    <div className="overflow-hidden"><p className="text-sm font-bold truncate">Administrator</p><p className={`text-xs ${textMuted} truncate`}>{user.email}</p></div>
                  </div>
                  <div className="py-2 px-2">
                    <button onClick={() => { setIsUserMenuOpen(false); if(centralHub)window.location.assign('/');else navigate('/'); }} className={`w-full text-left px-3 py-2 text-sm rounded-lg flex items-center gap-3 transition-colors ${theme==='dark'?'hover:bg-[#122238]':'hover:bg-gray-100'} text-cyan-500 font-bold border-b ${theme==='dark'?'border-gray-700':'border-gray-200'} mb-1 pb-3`}>
                      <LayoutDashboard size={18} /> {lang==='id'?'Lihat Website':'Visit Website'}
                    </button>
                    <button onClick={() => { setIsUserMenuOpen(false); navigate('/account-settings'); }} className={`w-full text-left px-3 py-2 text-sm rounded-lg flex items-center gap-3 transition-colors ${theme==='dark'?'hover:bg-[#122238]':'hover:bg-gray-100'}`}><Settings size={18} className={textMuted} /> {t.accountSettings}</button>
                    <button onClick={logout} className={`w-full text-left px-3 py-2 text-sm rounded-lg flex items-center gap-3 transition-colors mt-1 text-red-500 ${theme==='dark'?'hover:bg-red-500/10':'hover:bg-red-50'}`}><LogOut size={18} /> {t.logout}</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <div id="hk-admin-content" tabIndex={-1} className="hk-cat-content hk-clean-content flex-1 overflow-y-auto p-4 md:p-8">
          {children ? <div className="lb-admin-embedded">{restrictedModule?<section className="lb-panel"><p>{lang==='id'?'Anda tidak memiliki akses ke modul ini.':'You do not have access to this module.'}</p><Link to="/admin/operasional">{lang==='id'?'Kembali ke ringkasan':'Back to overview'}</Link></section>:restrictedCentralPage?<section className="lb-panel"><h2>{lang==='id'?'Akses terbatas':'Restricted access'}</h2><p>{lang==='id'?'Menu ini hanya tersedia untuk Super Admin.':'This menu is only available to Super Admins.'}</p><Link to="/admin/panduan" className="lb-button lb-outline">{lang==='id'?'Buka panduan':'Open guide'}</Link></section>:<AdminRights.Provider value={adminAccess}>{children}</AdminRights.Provider>}</div> : <>
          <div className={`hk-cat-admin-body p-4 md:p-6 rounded-2xl border shadow-sm ${theme === 'dark' ? 'bg-[#0d1a2b] border-[#1e3855]' : 'bg-white border-gray-200'} min-h-full`}>
            
            {/* Header Konten Sesuai Tab */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 border-b border-gray-200 dark:border-gray-700 pb-4">
               <div>
                  <h2 className="lb-admin-page-title">{adminPageTitle}</h2>
                  {activeTab!=='settings'&&<p className={`text-sm ${textMuted}`}>{t.totalData}: {Math.max(0, Number(isAdminDataTableTab ? effectiveAdminTableTotalItems : totalItems) || 0)}</p>}
                  {activeTab==='settings'&&!settingsSection&&<p className={`text-sm leading-relaxed mt-1 ${textMuted}`}>{networkEnabled?(lang==='id'?'Kelola identitas setiap portal serta pengaturan layanan bersama jaringan HaloKarir.':'Manage each portal’s identity and shared HaloKarir network services.'):(lang==='id'?'Kelola pengaturan website dan layanan.':'Manage website and service settings.')}</p>}
               </div>
               <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                 
                 
                 
                 
                 
                 {activeTab==='blog'&&(canAdmin('blog.create')||canAdmin('blog.update'))&&<><button type="button" className="px-4 py-2 rounded-lg border border-gray-500/40 text-sm font-bold flex items-center gap-2" onClick={()=>setManagerOpen(true)}><Folder size={16}/>{lang==='id'?'Pengelola Berkas':'File Manager'}</button>{managerOpen&&<AdminGalleryPicker open lang={lang} theme={theme} purpose="manager" onClose={()=>setManagerOpen(false)}/>}</>}
                 {activeTab === 'blog' && canAdmin('blog.create') && (<button onClick={async () => { setEditingBlogId(null); blogDraftBaselineRef.current = serializeAdminArticleDraft(getDefaultBlogForm()); setBlogForm(await recoverAdminArticleDraft('new', getDefaultBlogForm())); setShowBlogModal(true); }} className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-white font-bold rounded-lg text-sm flex items-center gap-2 shadow-lg whitespace-nowrap"><Plus size={16}/> {t.addBlogBtn}</button>)}
                 {activeTab === 'blogCategories' && canAdmin('blog_categories.create') && (<button onClick={openNewBlogCategory} className="px-4 py-2 bg-blue-500 hover:bg-blue-400 text-white font-bold rounded-lg text-sm flex items-center gap-2 shadow-lg whitespace-nowrap"><Plus size={16}/> {t.addBlogCategoryBtn}</button>)}
                 
                 {activeTab === 'roles' && canAdmin('roles.create') && (<button onClick={openNewAdminRole} className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-white font-bold rounded-lg text-sm flex items-center gap-2 shadow-lg whitespace-nowrap"><Plus size={16}/> {lang === 'id' ? 'Tambah Role' : 'Add Role'}</button>)}
               </div>
            </div>

            {activeTab === 'users' && adminAccess?.isSuperAdmin && <HaloAdminRecoveryV15 en={lang==='en'}/>}
            {activeTab === 'users' && (
              <div role="group" aria-label={lang === 'id' ? 'Filter kelompok data' : 'Data group filters'} className="flex flex-wrap gap-2 mb-4">
                {(['', 'FREE','ADMIN']).map(key => {
                  const selected = key === adminUserRole;
                  const counts = userRoleCounts;
                  const label = key === 'FREE' ? t.roleFree : key === 'ADMIN' ? t.roleAdmin : (lang === 'id' ? 'Semua Pengguna' : 'All Users');
                  return <button key={key || 'all'} type="button" aria-pressed={selected} onClick={()=>{setAdminUserRole(key); setCurrentPage(1);}} className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${selected ? 'bg-blue-700 border-blue-700 text-white' : theme === 'dark' ? 'bg-[#0d1a2b] border-[#30475d] text-slate-200 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'}`}><span>{label}</span><span className={`px-1.5 py-0.5 rounded tabular-nums ${selected ? 'bg-white/20 text-white' : theme==='dark' ? 'bg-slate-700 text-slate-100' : 'bg-slate-100 text-slate-800'}`}>{counts[key || 'ALL'] ?? '—'}</span></button>;
                })}
              </div>
            )}
            {activeTab==='users'&&<div className="lb-table-toolbar"><TableFilter label={lang==='id'?'Jenis akun':'Account type'} value={adminAccountType} en={lang==='en'} onChange={v=>{setAdminAccountType(v);setCurrentPage(1)}} options={[["PERSONAL",lang==='id'?'Personal':'Personal'],['COMPANY',lang==='id'?'Perusahaan':'Company']]}/></div>}
            {activeTab==='blog'&&<div className="lb-table-toolbar">{articleSites.length>0&&<TableFilter label="Portal" value={blogSiteFilter} en={lang==='en'} onChange={v=>{setBlogSiteFilter(v);setCurrentPage(1)}} options={articleSites.map(s=>[String(s.id),s.name])}/>}<TableFilter label="Status" value={blogStatus} en={lang==='en'} onChange={v=>{setBlogStatus(v);setCurrentPage(1)}} options={[["published",lang==='id'?'Terbit':'Published'],['draft',lang==='id'?'Draf':'Draft'],['pinned',lang==='id'?'Disematkan':'Pinned']]}/></div>}
            {isAdminDataTableTab && (
              <div className={`mb-5 rounded-2xl border p-3 sm:p-4 ${theme === 'dark' ? 'border-[#24364d] bg-[#07111f]/70' : 'border-gray-200 bg-gray-50/80'}`}>
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-2xl">
                    <Search className={`absolute left-3 top-1/2 -translate-y-1/2 ${textMuted}`} size={17} />
                    <input
                      id="admin-datatable-search"
                      type="search"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder={lang === 'id' ? 'Cari pada tabel ini...' : 'Search this table...'}
                      className={`w-full rounded-xl border py-2.5 pl-10 pr-10 text-sm outline-none transition focus:ring-2 focus:ring-cyan-500/30 ${inputClass}`}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className={`absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg hover:bg-gray-500/10 ${textMuted}`}
                        aria-label={lang === 'id' ? 'Hapus pencarian' : 'Clear search'}
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
                    <label className={`inline-flex items-center gap-2 font-bold ${textMuted}`}>
                      <span>{lang === 'id' ? 'Tampilkan' : 'Show'}</span>
                      <select
                        value={tablePageSize}
                        onChange={(event) => setTablePageSize(Number(event.target.value) || 20)}
                        className={`rounded-lg border px-2.5 py-2 text-xs font-black outline-none ${inputClass}`}
                      >
                        {ADMIN_TABLE_PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
                      </select>
                      <span>{lang === 'id' ? 'baris' : 'rows'}</span>
                    </label>
                    <span className={`rounded-lg px-3 py-2 font-bold ${theme === 'dark' ? 'bg-white/5 text-gray-300' : 'bg-white text-gray-600 border border-gray-200'}`}>
                      {lang === 'id'
                        ? `${adminTableFrom.toLocaleString('id-ID')}–${adminTableTo.toLocaleString('id-ID')} dari ${effectiveAdminTableTotalItems.toLocaleString('id-ID')}`
                        : `${adminTableFrom.toLocaleString('en-US')}–${adminTableTo.toLocaleString('en-US')} of ${effectiveAdminTableTotalItems.toLocaleString('en-US')}`}
                    </span>
                  </div>
                </div>
                {normalizedAdminTableQuery && (
                  <p className={`mt-2 text-[10px] ${textMuted}`}>
                    {lang === 'id' ? `Filter aktif: “${debouncedSearch}”` : `Active filter: “${debouncedSearch}”`}
                  </p>
                )}
              </div>
            )}

            
            {activeTab === 'partners' && <AdminPartnersPanel lang={lang} theme={theme} canEdit={canAdmin('settings.update')} />}
            {activeTab === 'emailLogs' && (
              <div className={`mb-5 rounded-2xl border p-4 ${theme === 'dark' ? 'border-cyan-500/20 bg-cyan-500/5' : 'border-cyan-200 bg-cyan-50/60'}`}>
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <p className="font-black text-sm flex items-center gap-2"><Mail size={17} className="text-cyan-500" />{lang === 'id' ? 'Status webhook Resend' : 'Resend webhook status'}</p><p className={`text-xs mt-1 ${textMuted}`}>{centralEmailEnabled?'HaloKarir Central Email · AUTH / NOTIFY / NEWS':(lang==='en'?'Standard email sender':'Pengirim email standar')}</p>
                    <p className={`text-xs mt-1 ${textMuted}`}>{emailWebhookConfigured
                      ? (lang === 'id' ? 'Status pengiriman diperbarui otomatis melalui webhook Resend.' : 'Signing secret is active. Delivery status is synchronized through verified webhooks.')
                      : (lang === 'id' ? 'Webhook Resend belum aktif. Status penerimaan atau penolakan email belum diperbarui otomatis.' : 'RESEND_WEBHOOK_SECRET is not active. Emails still send, but Delivered/Bounced will not sync.')}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {adminAccess?.isSuperAdmin && <select aria-label="Portal" value={emailLogSite} onChange={e=>{setEmailLogSite(e.target.value);setCurrentPage(1)}} className={`rounded-xl border px-3 py-2 text-xs font-bold ${inputClass}`}><option value="">{lang==='id'?'Semua portal':'All portals'}</option><option value="halokarir">HaloKarir</option><option value="lokerbumiayu">LokerBumiayu</option><option value="legacy">{lang==='en'?'Unassigned':'Tanpa portal'}</option></select>}
                    <select aria-label={lang==='id'?'Kategori email':'Email category'} value={emailLogCategory} onChange={e=>{setEmailLogCategory(e.target.value);setCurrentPage(1)}} className={`rounded-xl border px-3 py-2 text-xs font-bold ${inputClass}`}><option value="">{lang==='id'?'Semua kategori':'All categories'}</option>{['AUTH','NOTIFY','NEWS'].map(code=><option key={code} value={code}>{mailLabel(code,lang)}</option>)}</select>
                    <select aria-label={lang==='id'?'Status pengiriman':'Delivery status'} value={emailLogStatus} onChange={e => { setEmailLogStatus(e.target.value); setCurrentPage(1); }} className={`rounded-xl border px-3 py-2 text-xs font-bold ${inputClass}`}>
                      <option value="">{lang === 'id' ? 'Semua status' : 'All statuses'}</option>
                      {['ACCEPTED','SENT','DELIVERED','DELIVERY_DELAYED','BOUNCED','COMPLAINED','FAILED','SEND_FAILED','SUPPRESSED'].map(status => <option key={status} value={status}>{mailLabel(status,lang)}</option>)}
                    </select>
                    <select aria-label={lang==='id'?'Saluran email':'Email channel'} value={emailLogChannel} onChange={e => { setEmailLogChannel(e.target.value); setCurrentPage(1); }} className={`rounded-xl border px-3 py-2 text-xs font-bold ${inputClass}`}>
                      <option value="">{lang === 'id' ? 'Semua saluran' : 'All channels'}</option>
                      {['SECURITY','BILLING','ORDERS','DEFAULT','DAILY_REPORT','APPLICATION_NEW','WEEKLY_JOBS','COMPANY_VERIFY'].map(channel => <option key={channel} value={channel}>{mailLabel(channel,lang)}</option>)}
                    </select>
                    <HaloIconButton icon="refresh" label={lang === 'id' ? 'Segarkan' : 'Refresh'} type="button" onClick={() => fetchData()} className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-3 py-2 text-xs font-black text-white hover:bg-cyan-400" />
                  </div>
                </div>
                {emailQuota ? <>
<div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {[
                    { key: 'daily', label: lang === 'id' ? 'Pemakaian Hari Ini' : 'Today Usage', metrics: dailyEmailQuota },
                    { key: 'monthly', label: lang === 'id' ? 'Pemakaian Bulan Ini' : 'This Month Usage', metrics: monthlyEmailQuota }
                  ].map(({ key, label, metrics }) => {
                    const isUnlimited = metrics.limit === null;
                    const locale = lang === 'id' ? 'id-ID' : 'en-US';
                    const statusLabel = metrics.level === 'LIMIT'
                      ? (lang === 'id' ? 'LIMIT TERCAPAI' : 'LIMIT REACHED')
                      : metrics.level === 'CRITICAL'
                        ? (lang === 'id' ? 'HAMPIR PENUH' : 'NEAR LIMIT')
                        : metrics.level === 'WARNING'
                          ? (lang === 'id' ? 'PERHATIAN' : 'WATCH')
                          : isUnlimited
                            ? (lang === 'id' ? 'TANPA BATAS' : 'UNLIMITED')
                            : (lang === 'id' ? 'AMAN' : 'OK');
                    return (
                      <div key={key} className={`rounded-2xl border p-4 ${emailQuotaTone(metrics.level, theme === 'dark')}`}>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className={`text-[10px] font-black uppercase tracking-[0.14em] ${textMuted}`}>{label}</p>
                            <div className="mt-1 flex items-end gap-2">
                              <p className="text-2xl sm:text-3xl font-black">{metrics.used.toLocaleString(locale)}</p>
                              <p className={`pb-1 text-xs font-bold ${textMuted}`}>/ {isUnlimited ? '∞' : metrics.limit.toLocaleString(locale)}</p>
                            </div>
                          </div>
                          <span className={`rounded-full px-2.5 py-1 text-[9px] font-black tracking-wide ${metrics.level === 'LIMIT' || metrics.level === 'CRITICAL' ? 'bg-red-500/15 text-red-500' : metrics.level === 'WARNING' ? 'bg-amber-500/15 text-amber-600' : 'bg-emerald-500/15 text-emerald-600'}`}>{statusLabel}</span>
                        </div>
                        {!isUnlimited && <>
                          <div className={`mt-3 h-2 overflow-hidden rounded-full ${theme === 'dark' ? 'bg-white/10' : 'bg-black/10'}`}>
                            <div className={`h-full rounded-full transition-all ${emailQuotaBarTone(metrics.level)}`} style={{ width: `${Math.max(0, Math.min(100, metrics.percent || 0))}%` }} />
                          </div>
                          <div className={`mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold ${textMuted}`}>
                            <span>{Math.round(metrics.rawPercent || 0)}% {lang === 'id' ? 'terpakai' : 'used'}</span>
                            <span>{lang === 'id' ? 'Sisa' : 'Remaining'}: {metrics.remaining.toLocaleString(locale)}</span>
                          </div>
                        </>}
                        <div className={`mt-2 text-[10px] ${textMuted}`}>
                          {emailQuotaIsExact && <span>{lang === 'id' ? `Sent ${metrics.sent.toLocaleString(locale)} • Received ${metrics.received.toLocaleString(locale)}` : `Sent ${metrics.sent.toLocaleString(locale)} • Received ${metrics.received.toLocaleString(locale)}`}</span>}
                          {metrics.resetsAt && <span>{emailQuotaIsExact ? ' • ' : ''}{lang === 'id' ? 'Reset' : 'Resets'}: {new Date(metrics.resetsAt).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })}</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className={`mt-3 rounded-xl border px-3 py-2 text-[10px] ${emailQuotaIsExact ? (theme === 'dark' ? 'border-emerald-500/20 bg-emerald-500/5 text-emerald-300' : 'border-emerald-200 bg-emerald-50 text-emerald-700') : (theme === 'dark' ? 'border-amber-500/20 bg-amber-500/5 text-amber-300' : 'border-amber-200 bg-amber-50 text-amber-700')}`}>
                  <b>{emailQuotaIsExact ? (lang === 'id' ? 'Sumber: Resend Usage API (akurat).' : 'Source: Resend Usage API (exact).') : (lang === 'id' ? 'Sumber: estimasi log email lokal.' : 'Source: local email log estimate.')}</b>{' '}
                  {emailQuotaIsExact
                    ? (lang === 'id' ? 'Angka mengikuti kuota akun Resend termasuk sent/received.' : 'Numbers follow the Resend account quota including sent/received email.')
                    : (lang === 'id' ? 'Tambahkan RESEND_USAGE_API_KEY (Full Access, khusus backend) agar limit dan pemakaian dibaca langsung dari Resend.' : 'Add RESEND_USAGE_API_KEY (Full Access, backend only) to read usage and limits directly from Resend.')}
                  {emailQuota?.apiError && <span className="block mt-1">{lang === 'id' ? 'Usage API fallback' : 'Usage API fallback'}: {emailQuota.apiError}</span>}
                </div>

                </> : <p className={`mt-3 text-xs ${textMuted}`}>{lang==='id'?'Kuota akun Resend jaringan hanya tersedia bagi Super Admin.':'Network Resend quota is available to Super Admin only.'}</p>}
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
                  {[
                    ['DELIVERED', lang === 'id' ? 'Delivered' : 'Delivered'],
                    ['SENT', lang === 'id' ? 'Sent' : 'Sent'],
                    ['DELIVERY_DELAYED', lang === 'id' ? 'Tertunda' : 'Delayed'],
                    ['BOUNCED', 'Bounced'],
                    ['FAILED', 'Failed'],
                    ['COMPLAINED', lang === 'id' ? 'Komplain' : 'Complained']
                  ].map(([key,label]) => <div key={key} className={`rounded-xl border px-3 py-2 ${theme === 'dark' ? 'border-white/10 bg-black/10' : 'border-white bg-white/80'}`}><p className={`text-[10px] font-black uppercase tracking-wide ${textMuted}`}>{label}</p><p className="text-lg font-black">{Number(emailLogSummary?.counts?.[key] || 0).toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}</p></div>)}
                </div>
                <p className={`mt-2 text-[10px] ${textMuted}`}>{lang === 'id' ? `Ringkasan ${emailLogSummary?.windowDays || 30} hari terakhir.` : `Summary for the last ${emailLogSummary?.windowDays || 30} days.`}</p>
              </div>
            )}

            {/* TAB: SUBSCRIPTION PRICING */}
            

            {/* TAB: FAQ */}
            {activeTab==='faqs'&&<div className="w-full min-w-0 max-w-none space-y-6 lb-faq-table">
              {isLoading?<LoadingSkeleton kind="rows" count={4} label={t.loading}/>:<>
                <div className="flex items-center justify-between flex-wrap gap-3 border-b border-inherit pb-3"><h3 className="font-bold text-lg flex items-center gap-2"><HelpCircle size={20}/> {t.setFaqTitle}</h3><div className="flex flex-wrap gap-2">{adminAccess?.isSuperAdmin&&<button type="button" className="lb-button lb-outline" disabled={savingFaqId!==null} onClick={seedFaqDefaults}>{lang==='id'?'Isi FAQ bawaan':'Add default FAQs'}</button>}{canAdmin('faqs.create')&&<button type="button" onClick={addFaqLocal} disabled={savingFaqId!==null} className="lb-button"><Plus size={16}/> {lang==='id'?'Tambah FAQ':'Add FAQ'}</button>}</div></div>
                <div className="lb-table-toolbar"><TableSearch en={lang==='en'} value={faqTableQuery} onChange={v=>{setFaqTableQuery(v);setFaqTablePage(1)}}/><TableFilter label="Status" en={lang==='en'} value={faqTableStatus} onChange={v=>{setFaqTableStatus(v);setFaqTablePage(1)}} options={[["active",lang==='id'?'Aktif':'Active'],['inactive',lang==='id'?'Nonaktif':'Inactive']]}/></div>
                <div className="lb-panel lb-table-wrap" tabIndex={0} role="region" aria-label={lang==='en'?'Data table':'Tabel data'}><table><thead><tr><th>No.</th><th>FAQ</th><th>Status</th><th>{lang==='id'?'Urutan':'Order'}</th><th>{lang==='id'?'Aksi':'Action'}</th></tr></thead><tbody>{faqRows.slice((faqTablePage-1)*20,faqTablePage*20).map((faq,i)=><tr key={faq.id}><td>{(faqTablePage-1)*20+i+1}</td><td>{(lang==='en'?faq.questionEn:faq.questionId)||faq.questionId||faq.questionEn}</td><td><span className={'lb-state '+(faq.isActive!==false?'lb-state-success':'')}>{faq.isActive!==false?(lang==='id'?'Aktif':'Active'):(lang==='id'?'Nonaktif':'Inactive')}</span></td><td>{faq.sortOrder||0}</td><td><div className="lb-row lb-actions"><button type="button" className="lb-button lb-outline" onClick={()=>editFaqLocal(faq)}>{canAdmin('faqs.update')?<Edit size={15}/>:<Eye size={15}/>} {canAdmin('faqs.update')?'Edit':(lang==='id'?'Lihat':'View')}</button>{canAdmin('faqs.delete')&&<button type="button" className="lb-button lb-outline lb-danger-action" aria-label={lang==='id'?'Hapus FAQ':'Delete FAQ'} onClick={()=>deleteFaqItem(faq)}><Trash2 size={15}/></button>}</div></td></tr>)}</tbody></table>{!faqRows.length&&<p className="lb-muted">{lang==='id'?'Belum ada data.':'No records.'}</p>}</div>
                <TablePager en={lang==='en'} page={faqTablePage} total={faqRows.length} onChange={setFaqTablePage}/>
              </>}
              {faqEditing&&<AdminFaqDialog faq={faqEditing} en={lang==='en'} busy={savingFaqId!==null} error={faqError} editable={canAdmin(faqEditing.__new?'faqs.create':'faqs.update')} onChange={patch=>setFaqEditing(old=>old?{...old,...patch}:old)} onClose={()=>{setFaqEditing(null);setFaqError('')}} onSave={saveFaqItem}/>}
            </div>}

            {/* TAB: SETTINGS (PENGATURAN) */}
            {activeTab === 'settings' && (
              <div ref={settingsPanelRef} className="w-full max-w-6xl min-w-0 space-y-6 scroll-mt-24">
                 {isLoading ? <LoadingSkeleton kind="rows" count={4} label={t.loading} /> : settingsFetchError ? <div role="alert" className="space-y-3"><p className="text-red-800 dark:text-red-200">{settingsFetchError}</p><button type="button" className="lb-button lb-outline" onClick={fetchData}>{lang==='id'?'Coba lagi':'Retry'}</button></div> : !settingsReady ? <LoadingSkeleton kind="rows" count={4} label={t.loading}/> : (
                   <>
                   {!settingsSection ? (
                     <>
                       {networkEnabled&&<AdminPortalSettings en={lang==='en'} superAdmin={adminAccess?.isSuperAdmin===true}/>}
                       { (networkEnabled?['shared']:['all']).map(group=>{
                         const categories=ADMIN_SETTINGS_CATEGORIES.filter(c=>group==='all'||settingsScopes[c.id]?.group===group);
                         const cards=<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">{categories.map(category=>{const SectionIcon=category.icon,scope=networkEnabled?settingsScopes[category.id]:null;return <button key={category.id} type="button" onClick={()=>openSettingsSection(category.id)} className={`group w-full min-w-0 rounded-lg border p-4 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-500 ${theme==='dark'?'bg-gray-900 border-gray-700 hover:border-cyan-500':'bg-white border-gray-200 hover:border-cyan-500'}`}><div className="flex items-center justify-between gap-3"><SectionIcon size={20} className="text-cyan-600"/><ChevronRight size={16} className={textMuted}/></div><h3 className="mt-3 text-sm font-semibold">{lang==='id'?(scope?.id||category.idTitle):(scope?.en||category.enTitle)}</h3><p className={`mt-1 text-xs leading-relaxed ${textMuted}`}>{lang==='id'?(scope?.noteId||category.idDesc):(scope?.noteEn||category.enDesc)}</p></button>})}</div>;
                         return <section key={group} className="space-y-3"><h3 className="text-lg font-semibold">{lang==='id'?'Pengaturan induk HaloKarir — layanan bersama':'HaloKarir network — shared service settings'}</h3>{networkEnabled&&<p className={`text-sm ${textMuted}`}>{lang==='id'?'Berlaku pada layanan bersama yang tersedia. Portal yang belum aktif penuh memiliki fitur terbatas.':'Applies to supported services. Preview portals do not run every feature.'}</p>}{cards}</section>;
                       })}
                     </>
                   ) : (
                     <>
                       <div className={`flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 rounded-2xl border p-4 sm:p-5 ${theme === 'dark' ? 'bg-[#0d1a2b] border-[#29405d]' : 'bg-white border-gray-200'}`}>
                         <div className="min-w-0 flex-1">
                           <button type="button" onClick={() => openSettingsSection(null)} className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-500 hover:underline mb-3"><ChevronLeft size={15}/>{lang === 'id' ? 'Kembali ke daftar pengaturan' : 'Back to settings categories'}</button>
                           <h2 className="text-lg sm:text-xl font-black break-words">{networkEnabled&&settingsScopes[settingsSection]?(lang==='id'?settingsScopes[settingsSection].id:settingsScopes[settingsSection].en):(lang==='id'?ADMIN_SETTINGS_CATEGORIES.find(item=>item.id===settingsSection)?.idTitle:ADMIN_SETTINGS_CATEGORIES.find(item=>item.id===settingsSection)?.enTitle)}</h2>
                           <p className={`mt-1 text-xs leading-relaxed ${textMuted}`}>{networkEnabled&&settingsScopes[settingsSection]?(lang==='id'?settingsScopes[settingsSection].noteId:settingsScopes[settingsSection].noteEn):(lang==='id'?ADMIN_SETTINGS_CATEGORIES.find(item=>item.id===settingsSection)?.idDesc:ADMIN_SETTINGS_CATEGORIES.find(item=>item.id===settingsSection)?.enDesc)}</p>
                         </div>
                       </div>
                   {/* Halaman pengaturan dipisahkan menjadi grup serumpun. */}
                   {settingsSection==='legal'&&networkEnabled&&<AdminLegalPolicy lang={lang} superAdmin={adminAccess?.isSuperAdmin===true}/>}
                   {(['operations', 'homepage', 'notifications', 'blog', ...(!networkEnabled?['legal']:[])].includes(settingsSection)||(networkEnabled&&settingsSection==='identity')) && (
                     <AdminOperationalSettings key={settingsSection} networkEnabled={networkEnabled} section={settingsSection} lang={lang} theme={theme} canEdit={canAdmin('settings.update')} onOpenPartners={() => {setSettingsSection(null);setActiveTab('partners')}} />
                   )}
                   {settingsSection === 'reports' && (
                     <AdminDailyReportPanel lang={lang} theme={theme} canEdit={canAdmin('settings.update')} />
                   )}
                   {!networkEnabled && settingsSection === 'identity' && (
                     <>
                     <div className="space-y-4 pb-4">
                       <h3 className="font-bold text-lg text-cyan-500 border-b border-inherit pb-2 flex items-center gap-2"><Globe size={20}/> {lang === 'id' ? 'Identitas Website & Logo' : 'Website Identity & Logos'}</h3>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>Brand</label><input placeholder={lang==='id'?"Contoh: LokerBumiayu":"Example: LokerBumiayu"} value={settingsForm.siteBrandName} onChange={e=>setSettingsForm({...settingsForm,siteBrandName:e.target.value})} className={`w-full p-3 rounded-xl border outline-none ${inputClass}`}/></div>
                         <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>{lang==='id'?'Nama Perusahaan':'Company Name'}</label><input placeholder={lang==='id'?"Nama perusahaan":"Company name"} value={settingsForm.companyName} onChange={e=>setSettingsForm({...settingsForm,companyName:e.target.value})} className={`w-full p-3 rounded-xl border outline-none ${inputClass}`}/></div>
                         <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>Website Title</label><input placeholder={lang==='id'?"Judul website":"Website title"} value={settingsForm.siteTitle} onChange={e=>setSettingsForm({...settingsForm,siteTitle:e.target.value})} className={`w-full p-3 rounded-xl border outline-none ${inputClass}`}/></div>
                         <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}><Phone size={13} className="inline mr-1"/>{lang==='id'?'No HP Perusahaan':'Company Phone'}</label><input placeholder={lang==='id'?"6281234567890":"6281234567890"} value={settingsForm.sitePhone} onChange={e=>setSettingsForm({...settingsForm,sitePhone:e.target.value})} className={`w-full p-3 rounded-xl border outline-none ${inputClass}`}/></div>
                         <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}><Mail size={13} className="inline mr-1"/>{lang==='id'?'Email Perusahaan':'Company Email'}</label><input placeholder={lang==='id'?"support@example.com":"support@example.com"} type="email" value={settingsForm.siteEmail} onChange={e=>setSettingsForm({...settingsForm,siteEmail:e.target.value})} className={`w-full p-3 rounded-xl border outline-none ${inputClass}`}/></div>
                       </div>
                       <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                         {[
                           ['logoLight','logoLightFile','Logo Light'],
                           ['logoDark','logoDarkFile','Logo Dark'],
                           ['logoIcon','logoIconFile','Logo Icon']
                         ].map(([urlKey,fileKey,label])=><label key={urlKey} className={`rounded-xl border p-3 cursor-pointer ${theme==='dark'?'border-gray-700':'border-gray-200'}`}>
                           <span className={`block text-[10px] font-black mb-2 ${textMuted}`}>{label}</span>
                           <div className="h-20 rounded-lg bg-white/90 flex items-center justify-center overflow-hidden border border-gray-500/10">{settingsForm[fileKey]?<LocalFilePreviewImage file={settingsForm[fileKey]} alt={lang === 'id' ? 'Pratinjau gambar situs' : 'Site image preview'} className="max-h-full max-w-full object-contain" />:settingsForm[urlKey]?<img src={settingsForm[urlKey]} className="max-h-full max-w-full object-contain"/>:<ImageIcon className="text-gray-400"/>}</div>
                           <input type="file" accept="image/*" className="hidden" onChange={e=>e.target.files?.[0]&&setSettingsForm(prev=>({...prev,[fileKey]:e.target.files[0]}))}/>
                           <span className="mt-2 block text-center text-[10px] font-bold text-cyan-500">{t.uploadImg}</span>
                         </label>)}
                       </div>

                     </div>
                     {/* Footer konten mengikuti branding yang sama; tidak menggandakan nama perusahaan. */}
                     <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${theme==='dark'?'bg-[#07111f] border-[#1e3855]':'bg-white border-gray-200'}`}>
                       <div>
                         <h3 className="font-bold text-lg text-cyan-500">{lang === 'id' ? 'Identitas Footer' : 'Footer Identity'}</h3>
                         <p className={`text-xs mt-1 leading-relaxed ${textMuted}`}>
                           {lang === 'id' ? 'Deskripsi di bawah logo dan teks copyright website. Nama perusahaan mengikuti kolom Nama Perusahaan di atas. Media sosial tetap menggunakan pengaturan Media Sosial.' : 'Description below the logo and website copyright. Company name follows the Company Name above; social links use Social Media settings.'}
                         </p>
                       </div>
                       <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                         <div>
                           <label className={`block text-xs font-bold mb-1 ${textMuted}`} htmlFor="site-footer-desc-id">{lang === 'id' ? 'Deskripsi Footer (Bahasa Indonesia)' : 'Footer Description (Indonesian)'}</label>
                           <textarea placeholder={lang==='id'?"Tulis deskripsi footer":"Tulis deskripsi footer"} id="site-footer-desc-id" rows={4} maxLength={300} value={settingsForm.footerDescriptionId} onChange={e => setSettingsForm(prev => ({...prev, footerDescriptionId: e.target.value}))} className={`w-full p-3 rounded-xl border outline-none resize-y ${inputClass}`} />
                           <p className={`text-right mt-1 text-[11px] ${textMuted}`}>{settingsForm.footerDescriptionId.length}/300</p>
                         </div>
                         <div>
                           <label className={`block text-xs font-bold mb-1 ${textMuted}`} htmlFor="site-footer-desc-en">{lang === 'id' ? 'Deskripsi Footer (English)' : 'Footer Description (English)'}</label>
                           <textarea placeholder={lang==='id'?"Write the footer description":"Write the footer description"} id="site-footer-desc-en" rows={4} maxLength={300} value={settingsForm.footerDescriptionEn} onChange={e => setSettingsForm(prev => ({...prev, footerDescriptionEn: e.target.value}))} className={`w-full p-3 rounded-xl border outline-none resize-y ${inputClass}`} />
                           <p className={`text-right mt-1 text-[11px] ${textMuted}`}>{settingsForm.footerDescriptionEn.length}/300</p>
                         </div>
                         <div>
                           <label className={`block text-xs font-bold mb-1 ${textMuted}`} htmlFor="site-footer-copyright">{lang === 'id' ? 'Teks Copyright (setelah tahun)' : 'Copyright Text (after the year)'}</label>
                           <input id="site-footer-copyright" type="text" maxLength={120} value={settingsForm.footerCopyrightText} onChange={e => setSettingsForm(prev => ({...prev, footerCopyrightText: e.target.value}))} className={`w-full p-3 rounded-xl border outline-none ${inputClass}`} placeholder="LokerBumiayu" />
                         </div>
                         <div>
                           <label className={`block text-xs font-bold mb-1 ${textMuted}`} htmlFor="site-footer-company-url">{lang === 'id' ? 'Tautan Perusahaan (HTTPS)' : 'Company Website URL (HTTPS)'}</label>
                           <input id="site-footer-company-url" type="url" maxLength={400} value={settingsForm.companyUrl} onChange={e => setSettingsForm(prev => ({...prev, companyUrl: e.target.value}))} className={`w-full p-3 rounded-xl border outline-none ${inputClass}`} placeholder="https://divinesia.co.id" />
                           <p className={`text-[11px] mt-1 ${textMuted}`}>{lang === 'id' ? 'Kosongkan untuk menampilkan nama perusahaan tanpa tautan.' : 'Leave empty to display the company name without a link.'}</p>
                         </div>
                       </div>
                       <div className={`rounded-xl border p-3 sm:p-4 ${theme==='dark'?'bg-[#0b1929] border-[#253951]':'bg-slate-50 border-slate-200'}`}>
                         <p className={`mb-2 text-[10px] uppercase tracking-wider font-bold ${textMuted}`}>{lang === 'id' ? 'Pratinjau Footer' : 'Footer Preview'}</p>
                         <p className={`text-sm whitespace-pre-line break-words ${textMuted}`}>
                           {(lang === 'id' ? settingsForm.footerDescriptionId : settingsForm.footerDescriptionEn) || (lang === 'id' ? 'Portal informasi lowongan kerja dan karier Indonesia.' : 'Indonesian job and career information portal.')}
                         </p>
                         <p className={`mt-3 text-xs break-words ${textMuted}`}>
                           © {new Date().getFullYear()} {settingsForm.footerCopyrightText.trim() || 'LokerBumiayu'} Powered by{' '}
                           <span className="font-semibold">{settingsForm.companyName.trim() || 'PT Loker Digital Vision'}</span>.
                         </p>
                       </div>
                     </div>
                     </>
                   )}

                   {!networkEnabled && settingsSection === 'seo' && (
                     <div className="space-y-4 pb-4">
                       <h3 className="font-bold text-lg text-cyan-500 border-b border-inherit pb-2 flex items-center gap-2"><Globe size={20}/> {lang === 'id' ? 'SEO & Metadata Website' : 'Website SEO & Metadata'}</h3>
                       <p className={`text-xs leading-relaxed ${textMuted}`}>{lang === 'id' ? 'Metadata Bahasa Indonesia dan Inggris dikelola bersama untuk hasil pencarian dan saat link dibagikan.' : 'Manage Indonesian and English metadata for search engines and shared links.'}</p>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>SEO Title (ID)</label><input placeholder={lang==='id'?"Judul SEO Indonesia":"Indonesian SEO title"} value={settingsForm.seoTitle} onChange={e=>setSettingsForm({...settingsForm,seoTitle:e.target.value})} className={`w-full p-3 rounded-xl border outline-none ${inputClass}`}/></div>
                         <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>SEO Title (EN)</label><input placeholder={lang==='id'?"English SEO title":"English SEO title"} value={settingsForm.seoTitleEn} onChange={e=>setSettingsForm({...settingsForm,seoTitleEn:e.target.value})} className={`w-full p-3 rounded-xl border outline-none ${inputClass}`}/></div>
                         <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>SEO Description (ID)</label><textarea placeholder={lang==='id'?"Deskripsi SEO Indonesia":"Indonesian SEO description"} rows={3} value={settingsForm.seoDescription} onChange={e=>setSettingsForm({...settingsForm,seoDescription:e.target.value})} className={`w-full p-3 rounded-xl border outline-none ${inputClass}`}/></div>
                         <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>SEO Description (EN)</label><textarea placeholder={lang==='id'?"English SEO description":"English SEO description"} rows={3} value={settingsForm.seoDescriptionEn} onChange={e=>setSettingsForm({...settingsForm,seoDescriptionEn:e.target.value})} className={`w-full p-3 rounded-xl border outline-none ${inputClass}`}/></div>
                         <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>SEO Keywords (ID)</label><input value={settingsForm.seoKeywords} onChange={e=>setSettingsForm({...settingsForm,seoKeywords:e.target.value})} className={`w-full p-3 rounded-xl border outline-none ${inputClass}`} placeholder="lokerbumiayu, formasi, event"/></div>
                         <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>SEO Keywords (EN)</label><input value={settingsForm.seoKeywordsEn} onChange={e=>setSettingsForm({...settingsForm,seoKeywordsEn:e.target.value})} className={`w-full p-3 rounded-xl border outline-none ${inputClass}`} placeholder="lokerbumiayu, formation, event"/></div>
                         <div className="md:col-span-2"><label className={`block text-xs font-bold mb-1 ${textMuted}`}><LinkIcon size={13} className="inline mr-1"/>Canonical URL</label><input value={settingsForm.canonicalUrl} onChange={e=>setSettingsForm({...settingsForm,canonicalUrl:e.target.value})} className={`w-full p-3 rounded-xl border outline-none ${inputClass}`} placeholder="http://localhost:5173"/></div>
                       </div>
                       <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                         {[
                           ['seoImage','seoImageFile',lang==='id'?'Thumbnail SEO / OG':'SEO / OG Thumbnail']

                         ].map(([urlKey,fileKey,label])=><label key={urlKey} className={`rounded-xl border p-3 cursor-pointer ${theme==='dark'?'border-gray-700':'border-gray-200'}`}>
                           <span className={`block text-[10px] font-black mb-2 ${textMuted}`}>{label}</span>
                           <div className="h-20 rounded-lg bg-white/90 flex items-center justify-center overflow-hidden border border-gray-500/10">{settingsForm[fileKey]?<LocalFilePreviewImage file={settingsForm[fileKey]} alt={lang === 'id' ? 'Pratinjau gambar situs' : 'Site image preview'} className="max-h-full max-w-full object-contain" />:settingsForm[urlKey]?<img src={settingsForm[urlKey]} className="max-h-full max-w-full object-contain"/>:<ImageIcon className="text-gray-400"/>}</div>
                           <input type="file" accept="image/*" className="hidden" onChange={e=>e.target.files?.[0]&&setSettingsForm(prev=>({...prev,[fileKey]:e.target.files[0]}))}/>
                           <span className="mt-2 block text-center text-[10px] font-bold text-cyan-500">{t.uploadImg}</span>
                         </label>)}
                       </div>

                     </div>
                   )}

                   {settingsSection === 'social' && (
                     <>
                     {/* MEDIA SOSIAL DIVINESIA - digunakan di footer email transaksional */}
                     <div className={`rounded-2xl border p-4 sm:p-5 ${theme==='dark'?'bg-[#07111f] border-[#1e3855]':'bg-white border-gray-200'}`}>
                       <h3 className="text-base font-bold mb-1">{lang==='id'?'Media Sosial Divinesia':'Divinesia Social Media'}</h3>
                       <p className={`mb-4 text-xs leading-relaxed ${textMuted}`}>{lang==='id'
                         ? 'Tautan yang diisi akan muncul pada footer seluruh email LokerBumiayu (OTP, pesanan, dan notifikasi). Kosongkan kanal yang tidak digunakan. Hanya URL HTTPS resmi yang diterima.'
                         : 'Configured links appear in all LokerBumiayu emails (OTP, orders, notifications). Leave unused channels blank. Only official HTTPS URLs are accepted.'}</p>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                         {[
                           ['divinesiaSocialFacebook', 'Facebook', 'https://www.facebook.com/...'],
                           ['divinesiaSocialX', 'X / Twitter', 'https://x.com/...'],
                           ['divinesiaSocialInstagram', 'Instagram', 'https://www.instagram.com/...'],
                           ['divinesiaSocialTiktok', 'TikTok', 'https://www.tiktok.com/@...'],
                           ['divinesiaSocialLinkedin', 'LinkedIn', 'https://www.linkedin.com/company/...'],
                           ['divinesiaSocialYoutube', 'YouTube', 'https://www.youtube.com/@...'],
                           ['divinesiaSocialTelegram', 'Telegram', 'https://t.me/...']
                         ].map(([key, label, placeholder]) => (
                           <label key={key} className="block">
                             <span className={`block text-xs font-semibold mb-1 ${textMuted}`}>{label}</span>
                             <input type="url" inputMode="url" value={settingsForm[key] || ''}
                               onChange={event => setSettingsForm(previous => ({ ...previous, [key]: event.target.value }))}
                               className={`w-full p-3 rounded-xl border outline-none text-sm ${inputClass}`}
                               placeholder={placeholder} autoComplete="off" maxLength={500} />
                           </label>
                         ))}
                       </div>
                     </div>

                     </>
                   )}

                   {!networkEnabled && settingsSection === 'analytics' && (
                     <>
                     {/* GOOGLE ANALYTICS & ADS: ID dari AppSetting, label konversi tetap di frontend */}
                     <section className={`rounded-2xl border p-4 sm:p-5 space-y-5 ${theme==='dark' ? 'bg-[#07111f] border-[#1e3855]' : 'bg-sky-50/40 border-sky-100'}`}>
                       <div className="flex items-start gap-3">
                         <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-500"><Globe size={19}/></div>
                         <div className="min-w-0">
                           <h3 className="font-black text-base sm:text-lg">Google Analytics & Ads</h3>
                           <p className={`text-xs leading-relaxed mt-1 ${textMuted}`}>{lang === 'id' ? 'Kelola ID pengukuran. Pilihan cookie pengunjung tetap berlaku.' : 'Manage measurement IDs. Visitor cookie preferences still apply.'}</p>
                         </div>
                       </div>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div className="rounded-xl border border-gray-500/15 p-3 sm:p-4 space-y-3 min-w-0">
                           <label className="flex items-center justify-between gap-3 cursor-pointer">
                             <span className="font-bold text-sm">Google Analytics 4</span>
                             <span className="flex items-center gap-2 text-xs font-semibold">
                               <input type="checkbox" checked={settingsForm.googleAnalyticsEnabled} onChange={e=>setSettingsForm(prev=>({...prev,googleAnalyticsEnabled:e.target.checked}))} className="w-4 h-4 accent-cyan-500" />
                               {lang === 'id' ? 'Aktif' : 'Enabled'}
                             </span>
                           </label>
                           <div>
                             <label htmlFor="pm-setting-ga4-id" className={`block text-xs font-bold mb-1 ${textMuted}`}>GA4 Measurement ID</label>
                             <input id="pm-setting-ga4-id" type="text" value={settingsForm.googleAnalyticsId} onChange={e=>setSettingsForm(prev=>({...prev,googleAnalyticsId:e.target.value.toUpperCase()}))} placeholder="G-XXXXXXXXXX" autoComplete="off" spellCheck={false} maxLength={22} className={`w-full min-w-0 p-2.5 rounded-xl border outline-none font-mono text-sm ${inputClass}`} />
                           </div>
                           <p className={`text-xs leading-relaxed ${textMuted}`}>{lang === 'id' ? 'Mengukur kunjungan dan event GA4 sesuai persetujuan analitik.' : 'Measure GA4 visits and events according to analytics consent.'}</p>
                         </div>
                         <div className="rounded-xl border border-gray-500/15 p-3 sm:p-4 space-y-3 min-w-0">
                           <label className="flex items-center justify-between gap-3 cursor-pointer">
                             <span className="font-bold text-sm">Google Ads</span>
                             <span className="flex items-center gap-2 text-xs font-semibold">
                               <input type="checkbox" checked={settingsForm.googleAdsEnabled} onChange={e=>setSettingsForm(prev=>({...prev,googleAdsEnabled:e.target.checked}))} className="w-4 h-4 accent-cyan-500" />
                               {lang === 'id' ? 'Aktif' : 'Enabled'}
                             </span>
                           </label>
                           <div>
                             <label htmlFor="pm-setting-ads-id" className={`block text-xs font-bold mb-1 ${textMuted}`}>Google Ads Conversion ID</label>
                             <input id="pm-setting-ads-id" type="text" value={settingsForm.googleAdsId} onChange={e=>setSettingsForm(prev=>({...prev,googleAdsId:e.target.value.toUpperCase()}))} placeholder="AW-XXXXXXXXXX" autoComplete="off" spellCheck={false} maxLength={23} className={`w-full min-w-0 p-2.5 rounded-xl border outline-none font-mono text-sm ${inputClass}`} />
                           </div>
                           <p className={`text-xs leading-relaxed ${textMuted}`}>{lang === 'id' ? 'Conversion Label di bawah ini digunakan untuk sign_up dan purchase. GPC tetap membatasi cookie iklan.' : 'Conversion labels below are used for sign_up and purchase. GPC restricts advertising cookies.'}</p>
                         </div>
                       </div>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{[['googleAdsSignupLabel','Google Ads Sign-up Label','AbCdEf123'],['googleAdsPurchaseLabel','Google Ads Purchase Label','AbCdEf456']].map(([k,t,p])=><label key={k} className="block text-sm font-bold">{t}<input className={`w-full p-2.5 rounded-xl border ${inputClass}`} value={settingsForm[k]||''} onChange={e=>setSettingsForm(v=>({...v,[k]:e.target.value}))} placeholder={p}/></label>)}</div>
                       <div className="rounded-xl border border-gray-500/20 p-4 space-y-3"><h3 className="font-bold">Google AdSense</h3><label className="flex items-center gap-2"><input type="checkbox" checked={settingsForm.adsenseEnabled} onChange={e=>setSettingsForm(v=>({...v,adsenseEnabled:e.target.checked}))}/>{lang==='id'?'Aktifkan monetisasi iklan':'Enable ad monetization'}</label>{[['adsensePublisherId','Client ID (ca-pub-)','ca-pub-1234567890123456'],['adsenseJobSlot','Ad unit ID — Lowongan / Jobs (opsional / optional)','1234567890'],['adsenseArticleSlot','Ad unit ID — Artikel / Articles (opsional / optional)','1234567890']].map(([k,t,p])=><label key={k} className="block text-sm font-bold">{t}<input className={`w-full p-2.5 rounded-xl border ${inputClass}`} value={settingsForm[k]||''} onChange={e=>setSettingsForm(v=>({...v,[k]:e.target.value}))} placeholder={p}/></label>)}<p className={textMuted}>{lang==='id'?'Iklan hanya dimuat pada halaman konten publik setelah persetujuan iklan dan sinyal CMP TCF. Pasang CMP bersertifikasi Google terlebih dahulu. Untuk Auto Ads, kosongkan slot dan aktifkan Iklan Otomatis untuk domain ini di Google AdSense. ID pub- juga diterima. ads.txt dibuat otomatis.':'Ads load only on public content pages after advertising consent and a CMP TCF signal. Install a Google-certified CMP first. For Auto ads, leave slots empty and enable Auto ads for this domain in Google AdSense. A pub- ID is also accepted. ads.txt is generated automatically.'}</p></div>
                     </section>

                     </>
                   )}

                   

                   

                   {settingsSection === 'payments' && (
                     <>
                     {/* KONFIGURASI PEMBAYARAN */}
                     <div className="space-y-6">
                        <h3 className="font-bold text-lg text-green-500 border-b border-inherit pb-2 flex items-center gap-2"><Wallet size={20}/> {t.setPayConfig}</h3>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                           {/* BOX: PEMBAYARAN MANUAL */}
                           <div className={`p-5 rounded-2xl border ${theme==='dark'?'bg-gray-800/50 border-gray-700':'bg-gray-50 border-gray-200'}`}>
                              <div className="flex items-center justify-between mb-4">
                                <h4 className="font-black flex items-center gap-2"><Landmark size={18} className="text-blue-500"/> {t.setManualTitle}</h4>
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input type="checkbox" checked={settingsForm.manualActive} onChange={(e) => setSettingsForm({...settingsForm, manualActive: e.target.checked})} className="w-5 h-5 accent-blue-500" />
                                  <span className="text-xs font-bold text-gray-500">{t.setManualActive}</span>
                                </label>
                              </div>

                              <div className={`space-y-4 transition-all ${!settingsForm.manualActive ? 'opacity-40 pointer-events-none' : ''}`}>
                                 <div>
                                   <label className={`block text-xs font-bold mb-1 ${textMuted}`}>{t.setBankName}</label>
                                   <input placeholder={lang==='id'?"Contoh: BCA":"Example: BCA"} type="text" value={settingsForm.manualBank} onChange={(e) => setSettingsForm({...settingsForm, manualBank: e.target.value})} className={`w-full p-2.5 rounded-lg border outline-none text-sm ${inputClass}`} />
                                 </div>
                                 <div>
                                   <label className={`block text-xs font-bold mb-1 ${textMuted}`}>{t.setAccName}</label>
                                   <input placeholder={lang==='id'?"Nama pemilik rekening":"Account holder name"} type="text" value={settingsForm.manualName} onChange={(e) => setSettingsForm({...settingsForm, manualName: e.target.value})} className={`w-full p-2.5 rounded-lg border outline-none text-sm ${inputClass}`} />
                                 </div>
                                 <div>
                                   <label className={`block text-xs font-bold mb-1 ${textMuted}`}>{t.setAccNum}</label>
                                   <input placeholder={lang==='id'?"Nomor rekening bank":"Bank account number"} type="text" value={settingsForm.manualNumber} onChange={(e) => setSettingsForm({...settingsForm, manualNumber: e.target.value})} className={`w-full p-2.5 rounded-lg border outline-none text-sm ${inputClass}`} />
                                 </div>
                                 <div>
                                   <label className={`block text-xs font-bold mb-1 ${textMuted}`}>{t.setBankLogo}</label>
                                   <div className="flex items-center gap-3">
                                      {settingsForm.manualLogoUrl && !settingsForm.manualLogoFile ? (
                                        <img src={settingsForm.manualLogoUrl} alt="Bank Logo" className="w-12 h-12 object-contain bg-white rounded p-1 border" />
                                      ) : settingsForm.manualLogoFile ? (
                                        <LocalFilePreviewImage file={settingsForm.manualLogoFile} alt={lang === 'id' ? 'Pratinjau logo bank' : 'Bank logo preview'} className="w-12 h-12 object-contain bg-white rounded p-1 border" />
                                      ) : (
                                        <div className={`w-12 h-12 rounded border flex items-center justify-center ${theme==='dark'?'bg-gray-700 border-gray-600':'bg-gray-200 border-gray-300'}`}><Landmark size={20} className="text-gray-400"/></div>
                                      )}
                                      <label className="cursor-pointer flex items-center gap-2 px-3 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-100 hover:bg-gray-300 dark:hover:bg-gray-600 rounded-lg text-xs font-bold transition-colors">
  <UploadCloud size={14}/> {t.uploadImg}
  <input type="file" accept="image/*" className="hidden" onChange={(e) => { if(e.target.files[0]) setSettingsForm({...settingsForm, manualLogoFile: e.target.files[0]}); }} />
</label>
                                   </div>
                                 </div>
                              </div>
                           </div>

                           {/* BOX: PEMBAYARAN INSTAN (MIDTRANS) */}
                           <div className={`p-5 rounded-2xl border ${theme==='dark'?'bg-gray-800/50 border-gray-700':'bg-gray-50 border-gray-200'}`}>
                              <div className="flex items-center justify-between mb-4">
                                <div>
                                  <h4 className="font-black flex items-center gap-2"><CreditCard size={18} className="text-green-500"/> {t.setInstTitle}</h4>
                                  <p className={`text-[10px] mt-1 ${textMuted}`}>{lang==='id'?'Mode pembayaran menentukan layanan Midtrans yang digunakan. Akun demo tidak dapat membeli paket publikasi.':'The payment mode determines which Midtrans service is used. Demo accounts cannot purchase publication packages.'}</p>
                                </div>
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input type="checkbox" checked={settingsForm.instantActive} onChange={(e) => setSettingsForm({...settingsForm, instantActive: e.target.checked})} className="w-5 h-5 accent-green-500" />
                                  <span className="text-xs font-bold text-gray-500">{t.setManualActive}</span>
                                </label>
                              </div>

                              <div className={`space-y-5 transition-all ${!settingsForm.instantActive ? 'opacity-40 pointer-events-none' : ''}`}>
                                <div>
                                  <label className={`block text-xs font-bold mb-2 ${textMuted}`}>{t.setMidMode}</label>
                                  <div className="grid grid-cols-2 gap-2">
                                    {['sandbox','production'].map(mode => (
                                      <button key={mode} type="button" onClick={()=>setSettingsForm({...settingsForm,midtransMode:mode})} className={`p-3 rounded-xl border text-left transition-all ${settingsForm.midtransMode===mode ? (mode==='production'?'border-red-500 bg-red-500/10':'border-amber-500 bg-amber-500/10') : 'border-gray-500/30'}`}>
                                        <div className="flex items-center gap-2"><span className={`w-2.5 h-2.5 rounded-full ${mode==='production'?'bg-red-500':'bg-amber-500'}`}/><span className="text-sm font-black uppercase">{mode}</span></div>
                                        <p className={`text-[10px] mt-1 ${textMuted}`}>{mode==='production' ? (lang==='id'?'Transaksi riil / live.':'Real / live transactions.') : (lang==='id'?'Pengujian tanpa transaksi riil.':'Testing without real transactions.')}</p>
                                      </button>
                                    ))}
                                  </div>
                                  {settingsForm.midtransMode === 'production' && <div className="mt-3 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-500 font-bold">{lang==='id'?'Mode pembayaran nyata aktif. Pembayaran pengguna akan diproses melalui Midtrans.':'PRODUCTION is active: normal-user checkout will create live Midtrans transactions.'}</div>}
                                </div>

                                <div className={`p-4 rounded-xl border ${settingsForm.midtransMode==='sandbox'?'border-amber-500/40 bg-amber-500/5':'border-gray-500/20'}`}>
                                  <h5 className="font-black text-sm text-amber-500 mb-3">{t.setSandboxKeys}</h5>
                                  <div className="space-y-3">
                                    <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>{t.setMidClient}</label><input type="text" value={settingsForm.midtransSandboxClientKey} onChange={(e)=>setSettingsForm({...settingsForm,midtransSandboxClientKey:e.target.value})} className={`w-full p-2.5 rounded-lg border outline-none text-sm ${inputClass}`} placeholder="SB-Mid-client-..."/></div>
                                    <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>{t.setMidServer}</label><input type="password" autoComplete="new-password" value={settingsForm.midtransSandboxServerKey} onChange={(e)=>setSettingsForm({...settingsForm,midtransSandboxServerKey:e.target.value})} className={`w-full p-2.5 rounded-lg border outline-none text-sm ${inputClass}`} placeholder="SB-Mid-server-..."/><p className={`text-[10px] mt-1 ${textMuted}`}>{settingsForm.midtransSandboxServerKey===SECRET_MASK ? (lang==='id'?'Server Key tersimpan dan dimask. Ketik hanya jika ingin mengganti.':'Stored Server Key is masked. Type only to replace it.') : ''}</p></div>
                                    <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>Signature Secret Key</label><input type="password" autoComplete="new-password" value={settingsForm.midtransSandboxSignatureSecretKey} onChange={e=>setSettingsForm({...settingsForm,midtransSandboxSignatureSecretKey:e.target.value})} className={`w-full p-2.5 rounded-lg border outline-none text-sm ${inputClass}`} placeholder="Signature Secret Key"/><p className={`text-[10px] mt-1 ${textMuted}`}>{lang==='id'?'Untuk verifikasi webhook. Boleh kosong hanya jika Signature Secret Key masih sama dengan Server Key lama. Jika berbeda, isi key ini.':'Webhook signature only. Leave blank only if the signature key matches the Server Key. API Server Key goes above.'}</p></div>
                                  </div>
                                </div>

                                <div className={`p-4 rounded-xl border ${settingsForm.midtransMode==='production'?'border-red-500/40 bg-red-500/5':'border-gray-500/20'}`}>
                                  <h5 className="font-black text-sm text-red-500 mb-3">{t.setProductionKeys}</h5>
                                  <div className="space-y-3">
                                    <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>{t.setMidClient}</label><input type="text" value={settingsForm.midtransProductionClientKey} onChange={(e)=>setSettingsForm({...settingsForm,midtransProductionClientKey:e.target.value})} className={`w-full p-2.5 rounded-lg border outline-none text-sm ${inputClass}`} placeholder="Mid-client-..."/></div>
                                    <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>{t.setMidServer}</label><input type="password" autoComplete="new-password" value={settingsForm.midtransProductionServerKey} onChange={(e)=>setSettingsForm({...settingsForm,midtransProductionServerKey:e.target.value})} className={`w-full p-2.5 rounded-lg border outline-none text-sm ${inputClass}`} placeholder="Mid-server-..."/><p className={`text-[10px] mt-1 ${textMuted}`}>{settingsForm.midtransProductionServerKey===SECRET_MASK ? (lang==='id'?'Server Key tersimpan dan dimask. Ketik hanya jika ingin mengganti.':'Stored Server Key is masked. Type only to replace it.') : ''}</p></div>
                                    <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>Signature Secret Key</label><input type="password" autoComplete="new-password" value={settingsForm.midtransProductionSignatureSecretKey} onChange={e=>setSettingsForm({...settingsForm,midtransProductionSignatureSecretKey:e.target.value})} className={`w-full p-2.5 rounded-lg border outline-none text-sm ${inputClass}`} placeholder="Signature Secret Key"/><p className={`text-[10px] mt-1 ${textMuted}`}>{lang==='id'?'Untuk verifikasi webhook. Boleh kosong hanya jika Signature Secret Key masih sama dengan Server Key lama. Jika berbeda, isi key ini.':'Webhook signature only. Leave blank only if the signature key matches the Server Key. API Server Key goes above.'}</p></div>
                                  </div>
                                </div>

                                 <div className="pt-4 border-t border-inherit mt-4">
                                    <div className="mb-4">
                                      <label className={`block text-xs font-bold text-gray-800 dark:text-gray-300 uppercase tracking-wider`}>{t.setFeeTitle}</label>
                                      <p className="text-[10px] text-gray-500 mt-1">{t.setFeeDesc}</p><p className="text-xs mt-2 text-gray-500">{lang==='id'?'Biaya pembayaran dihitung dari pengaturan metode aktif setelah diskon.':'Payment fees follow active method settings after discount.'}</p>
                                    </div>
                                    <div className="space-y-4 max-h-[500px] overflow-y-auto custom-scrollbar pr-2">
                                      {PAYMENT_CATEGORIES.map(cat => (
                                        <div key={cat.id} className={`p-4 rounded-xl border ${theme==='dark'?'bg-[#151619] border-gray-700':'bg-white border-gray-200 shadow-sm'}`}>
                                          <h5 className="font-black text-sm text-cyan-500 mb-3">{cat.title}</h5>
                                          <div className="grid grid-cols-1 gap-3">
                                            {cat.methods.map(method => {
                                              const config = settingsForm.midtransFees[method.code] || { active: false, type: method.defType, value: method.defVal, fixedValue: method.defFixed || 0 };
                                              return (
                                                <div key={method.code} className={`p-3 rounded-xl border transition-colors ${config.active ? 'border-cyan-500 bg-cyan-500/10' : (theme === 'dark' ? 'border-gray-700 bg-[#07111f]' : 'border-gray-300 bg-gray-50')}`}>
                                                  <label className="flex items-center gap-3 cursor-pointer mb-2"><input type="checkbox" checked={config.active} onChange={(e) => handleMidtransFeeChange(method.code, 'active', e.target.checked)} className="w-5 h-5 accent-cyan-500 cursor-pointer"/><span className={`font-bold text-sm ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{method.name}</span></label>
                                                  {config.active && <div className="flex flex-wrap items-center gap-2 mt-1 ml-8"><select value={config.type} onChange={(e) => handleMidtransFeeChange(method.code, 'type', e.target.value)} className={`p-2 text-xs font-bold rounded-lg border outline-none cursor-pointer ${inputClass}`}><option value="FIXED">Rp (Nominal Tetap)</option><option value="PERCENTAGE">% (Persentase)</option><option value="BOTH">% + Rp (Gabungan)</option></select><input type="number" step="0.1" value={config.value} onChange={(e) => handleMidtransFeeChange(method.code, 'value', parseFloat(e.target.value) || 0)} className={`w-20 p-2 text-xs font-bold rounded-lg border outline-none ${inputClass}`} placeholder="Nilai"/>{config.type === 'BOTH' && <div className="flex items-center gap-1"><span className="text-xs font-bold text-gray-500 px-1">+ Rp</span><input type="number" value={config.fixedValue} onChange={(e) => handleMidtransFeeChange(method.code, 'fixedValue', parseInt(e.target.value,10) || 0)} className={`w-24 p-2 text-xs font-bold rounded-lg border outline-none ${inputClass}`} placeholder="Nominal"/></div>}</div>}
                                                </div>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                 </div>
                              </div>
                           </div>
                        </div>
                     </div>

                     </>
                   )}

                   {settingsSection === 'security' && (
                     <>
                     {/* KEAMANAN EDITOR & REVIEWER */}
                     <div className="space-y-5">
                       <h3 className="font-bold text-lg text-blue-500 border-b border-inherit pb-2 flex items-center gap-2"><Shield size={20}/> {t.setSafetyTitle}</h3>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         
                         <label className={`p-4 rounded-2xl border cursor-pointer transition-colors ${settingsForm.demoLoginEnabled ? 'border-cyan-500 bg-cyan-500/10' : 'border-gray-500/30'}`}>
                           <div className="flex items-start gap-3"><input type="checkbox" checked={settingsForm.demoLoginEnabled} onChange={e=>setSettingsForm({...settingsForm,demoLoginEnabled:e.target.checked})} className="mt-0.5 w-5 h-5 accent-cyan-500"/><div><p className="font-black text-sm">{t.setDemoLogin}</p><p className={`text-xs mt-1 leading-relaxed ${textMuted}`}>{lang==='id'?'Master switch untuk seluruh akun reviewer. Jika dimatikan, akun demo tidak dapat login walaupun belum kedaluwarsa.':'Master switch for all reviewer accounts. When disabled, demo accounts cannot sign in even before expiry.'}</p></div></div>
                         </label>
                       </div>
                       <div className={`p-4 rounded-2xl border ${theme==='dark'?'bg-gray-800/50 border-gray-700':'bg-gray-50 border-gray-200'}`}>
                         <label className={`block text-xs font-bold mb-1 ${textMuted}`}>{t.setDemoOtp}</label>
                         <input type="password" inputMode="numeric" maxLength={8} value={settingsForm.demoLoginOtp} onChange={e=>setSettingsForm({...settingsForm,demoLoginOtp:e.target.value.replace(/\D/g,'').slice(0,6)})} className={`w-full md:w-64 p-2.5 rounded-lg border tracking-[0.35em] font-mono ${inputClass}`} placeholder="123456"/>
                         <p className={`text-[10px] mt-2 ${textMuted}`}>{settingsForm.demoLoginOtp===SECRET_MASK ? (lang==='id'?'OTP tersimpan dan dimask. Biarkan apa adanya untuk mempertahankan OTP lama.':'Stored OTP is masked. Leave it unchanged to keep the existing OTP.') : (lang==='id'?'Reviewer login memakai password akun + OTP statis ini. Gunakan hanya untuk akun demo dan ganti setelah proses review selesai.':'Reviewer login uses the account password plus this static OTP. Use it only for demo accounts and rotate it after review.')}</p>
                       </div>
                     </div>

                     </>
                   )}

                     {settingsSection !== 'reports' && !(networkEnabled&&['identity','seo','analytics'].includes(settingsSection)) && ADMIN_SETTINGS_KEYS[settingsSection] && (
                       <div className={`pt-5 border-t space-y-3 ${theme === 'dark' ? 'border-[#1e3855]' : 'border-gray-200'}`}>
                         <p className={`text-xs leading-relaxed ${textMuted}`}>{lang === 'id' ? 'Tombol ini menyimpan kategori dasar yang sedang dibuka dengan cakupan seperti keterangan di atas. Untuk konfigurasi khusus portal, gunakan editor per portal.' : 'This button saves the current base category with the scope described above. Use the per-portal editor for site-specific settings.'}</p>
                         {canAdmin('settings.update') && (
                           <button type="button" onClick={handleSaveSettings} disabled={isSavingSettings} className="px-6 py-3.5 w-full sm:w-auto bg-cyan-500 hover:bg-cyan-400 text-gray-900 font-black rounded-xl shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
                             {isSavingSettings ? t.savingSetBtn : <><CheckCircle size={18}/> {lang === 'id' ? 'Simpan Pengaturan Bagian Ini' : 'Save This Section'}</>}
                           </button>
                         )}
                       </div>
                     )}
                     </>
                   )}
                   </>
                 )}
              </div>
            )}

            {/* TAB: AKUN DEMO / REVIEWER */}
            {activeTab === 'demo' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center gap-3 flex-wrap"><h3 className="font-bold text-lg">{lang==='id'?'Kelola Akun Demo':'Manage Demo Accounts'}</h3>{canAdmin('demo.create')&&<button type="button" className="lb-button" onClick={()=>{setDemoForm(getDefaultDemoForm());setDemoError('');setDemoDialog(true)}}>{lang==='id'?'Tambah Akun Demo':'Add Demo Account'}</button>}</div>
                {demoDialog&&<LokerFormDialog title={lang==='id'?'Akun Demo':'Demo Account'} en={lang==='en'} busy={isSavingDemo} error={demoError} onClose={()=>{setDemoDialog(false);setDemoForm(getDefaultDemoForm());setDemoError('')}} wide>                <div className={`p-5 rounded-2xl border ${theme==='dark'?'bg-[#07111f] border-gray-700':'bg-cyan-50/40 border-cyan-100'}`}>
                  <div className="flex items-start gap-3 mb-5"><Info className="text-cyan-500 shrink-0" size={20}/><div><h3 className="font-black">{lang==='id'?'Buat akun khusus reviewer/provider':'Create a dedicated reviewer/provider account'}</h3><p className={`text-xs mt-1 leading-relaxed ${textMuted}`}>{lang==='id'?'Akun demo terpisah dari role normal, selalu memakai Midtrans Sandbox, tidak menggunakan kuota production, dan bisa diberi masa berlaku. Login globalnya diaktifkan dari Pengaturan Sistem.':'Demo accounts are separate from normal roles, always use Midtrans Sandbox, do not consume production credits, and can expire. Global demo login is controlled in System Settings.'}</p></div></div>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-3">
                    <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>{lang==='id'?'Nama Reviewer':'Reviewer Name'}</label><input placeholder={lang==='id'?"Nama lengkap":"Full name"} value={demoForm.namaLengkap} onChange={e=>setDemoForm({...demoForm,namaLengkap:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`}/></div>
                    <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>Email</label><input type="email" value={demoForm.email} onChange={e=>setDemoForm({...demoForm,email:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`} placeholder="reviewer@example.com"/></div>
                    <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>Password</label><input type="password" maxLength={72} autoComplete="new-password" value={demoForm.password} onChange={e=>setDemoForm({...demoForm,password:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`} placeholder="Min. 8 karakter"/></div>
                    <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>Role</label><select value={demoForm.role} onChange={e=>setDemoForm({...demoForm,role:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`}><option value="FREE">{t.roleFree}</option></select></div>
                    <div><label className={`block text-xs font-bold mb-1 ${textMuted}`}>{lang==='id'?'Kedaluwarsa':'Expires'}</label><input type="datetime-local" value={demoForm.demoExpiresAt} onChange={e=>setDemoForm({...demoForm,demoExpiresAt:e.target.value})} className={`w-full p-2.5 rounded-lg border ${inputClass}`}/></div>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-4"><p className={`text-[10px] ${textMuted}`}>{lang==='id'?'Email yang sama dapat dikirim lagi untuk memperbarui password/tanggal kedaluwarsa akun demo tersebut. Jika tanggal kosong, server memberi default 3 bulan.':'Submit the same email again to update that demo account password/expiry. If expiry is blank, the server defaults to 3 months.'}</p>{canAdmin('demo.create') && <button type="button" onClick={handleSaveDemoUser} disabled={isSavingDemo} className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-gray-900 font-black rounded-xl text-sm disabled:opacity-50 whitespace-nowrap flex items-center gap-2"><CheckCircle size={16}/>{isSavingDemo?t.saving:t.createDemoBtn}</button>}</div>
                </div><div className="lb-row" style={{justifyContent:'flex-end',marginTop:12}}><button type="button" className="lb-button lb-outline" disabled={isSavingDemo} onClick={()=>{setDemoDialog(false);setDemoForm(getDefaultDemoForm());setDemoError('')}}>{t.cancelBtn}</button></div></LokerFormDialog>}

                <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={lang==='id'?'Akun demo':'Demo accounts'}>
                  <table className="w-full text-left min-w-[850px]"><thead><tr className={`border-b text-xs uppercase ${theme==='dark'?'border-gray-700':'border-gray-200'} ${textMuted}`}><th className="p-3">Reviewer</th><th className="p-3">Role</th><th className="p-3">Status</th><th className="p-3">{lang==='id'?'Kedaluwarsa':'Expires'}</th><th className="p-3">{lang==='id'?'Dibuat':'Created'}</th><th className="p-3 text-right">{t.colAction}</th></tr></thead>
                    <tbody>{isLoading ? <SkeletonTableRows columns={6} /> : adminTableRows.length ? adminTableRows.map(u=>{const expired=u.demoExpiresAt&&new Date(u.demoExpiresAt).getTime()<=Date.now();return <tr key={u.id} className={`border-b ${theme==='dark'?'border-gray-700 hover:bg-gray-800':'border-gray-200 hover:bg-gray-50'}`}><td className="p-3"><p className="font-black text-sm">{u.namaLengkap}</p><p className="text-xs text-cyan-500">{u.email}</p></td><td className="p-3"><span className="px-2 py-1 rounded text-[10px] font-black bg-amber-500/10 text-amber-500">{u.role==='ADMIN'?t.roleAdmin:t.roleFree}</span></td><td className="p-3"><span className={`px-2 py-1 rounded text-[10px] font-black ${expired?'bg-red-500/10 text-red-500':'bg-green-500/10 text-green-500'}`}>{expired?(lang==='id'?'KEDALUWARSA':'EXPIRED'):(lang==='id'?'AKTIF':'ACTIVE')}</span></td><td className="p-3 text-xs">{u.demoExpiresAt?new Date(u.demoExpiresAt).toLocaleString(lang==='id'?'id-ID':'en-US'):'-'}</td><td className="p-3 text-xs">{new Date(u.createdAt).toLocaleDateString(lang==='id'?'id-ID':'en-US')}</td><td className="p-3 text-right">{canAdmin('demo.create') && <button onClick={()=>{setDemoForm({namaLengkap:u.namaLengkap,email:u.email,password:'',role:u.role,demoExpiresAt:toLocalDateTimeInput(u.demoExpiresAt)});setDemoError('');setDemoDialog(true);}} className="text-blue-500 font-bold text-xs mr-4"><Edit size={15} className="inline mr-1"/>{t.editBtn}</button>}{canAdmin('demo.delete') && <button onClick={()=>handleDisableDemoUser(u)} className="text-red-500 font-bold text-xs"><Trash2 size={15} className="inline mr-1"/>{lang==='id'?'Nonaktifkan':'Disable'}</button>}</td></tr>}) : <tr><td colSpan="6" className="text-center py-10 text-gray-500">{lang==='id'?'Belum ada akun demo.':'No demo accounts yet.'}</td></tr>}</tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB: CHANGELOG / YANG BARU */}
            

            {/* TAB: USERS */}
            

            {activeTab === 'users' && (
              <div className="pm-admin-table-scroll w-full overflow-x-auto" role="region" tabIndex={0} aria-label={`${lang === 'id' ? 'Tabel data' : 'Data table'}: ${activeTab}`}>
                <p className={`pm-admin-scroll-hint lg:hidden text-xs font-medium mb-2 ${textMuted}`}>{lang === 'id' ? 'Geser tabel ke samping untuk melihat kolom lainnya.' : 'Swipe sideways to view additional table columns.'}</p>
                <table className="w-full text-left border-collapse min-w-[800px]">
                  <thead>
                    <tr className={`border-b ${theme==='dark'?'border-[#1e3855]':'border-gray-200'} text-xs uppercase ${textMuted}`}>
                      <th scope="col" className="pb-3 px-4 font-bold w-12">No.</th><th className="pb-3 px-4 font-bold">{t.colFullName}</th>
                      <th className="pb-3 px-4 font-bold">{t.colAccInfo}</th>
                      <th className="pb-3 px-4 font-bold">{t.colRoleExp}</th>
                      <th className="pb-3 px-4 font-bold">{lang==='id'?'Jenis Akun':'Account Type'}</th>
                      <th className="pb-3 px-4 font-bold text-right">{t.colAction}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? <SkeletonTableRows columns={6} /> : adminTableRows.length > 0 ? adminTableRows.map((u, index) => (
                      <tr key={u.id} className={`border-b ${theme==='dark'?'border-[#1e3855] hover:bg-gray-800':'border-gray-200 hover:bg-gray-50'}`}>
                        <td className="py-3 px-4 text-xs tabular-nums">{adminTableFrom + index}</td><td className="py-3 px-4 font-bold text-sm">{u.namaLengkap}</td>
                        <td className="py-3 px-4 text-sm">
                           <div className="font-medium text-cyan-600 dark:text-cyan-400">{u.email}</div>{u.authenticatorStatus&&<div className="text-xs mt-1">Authenticator: {u.authenticatorStatus==='ACTIVE'?(lang==='id'?'Aktif':'Enabled'):u.authenticatorStatus==='UNKNOWN'?(lang==='id'?'Perlu pemeriksaan':'Needs review'):(lang==='id'?'Nonaktif':'Disabled')}</div>}
                           <div className="text-[11px] text-gray-500 mt-0.5">{lang === 'id' ? 'No. HP' : 'Phone'}: {u.noHp || '-'}</div>
                           <div className="text-[10px] text-gray-500 mt-1 font-medium tracking-wide">{t.regDate} {new Date(u.createdAt).toLocaleDateString(lang==='id'?'id-ID':'en-US', {day:'numeric', month:'short', year:'numeric'})}</div>
                        </td>
                        <td className="py-3 px-4 text-sm">
                           <span className={`px-2 py-1 rounded text-[10px] font-bold ${u.role==='ADMIN'?'bg-blue-100 text-blue-700':'bg-gray-200 text-gray-700'}`}>{u.role==='ADMIN'?t.roleAdmin:t.roleFree}</span>
                        </td>
                        <td className="py-3 px-4 text-sm">
                           <div className="font-bold">{u.accountType==='COMPANY'?(lang==='id'?'Perusahaan':'Company'):'Personal'}</div><div className="text-xs mt-1">{u.isVerified?(lang==='id'?'Email terverifikasi':'Verified email'):(lang==='id'?'Belum terverifikasi':'Unverified email')}</div>
                        </td>
                        <td className="py-3 px-4 text-right">
                           {adminAccess?.isSuperAdmin && canAdmin('users.update') && <button onClick={() => handleUpdateRole(u.id, u.namaLengkap, u.role)} className="text-cyan-500 hover:text-cyan-600 font-bold text-xs"><Edit size={16} className="inline mr-1"/> {t.manageRoleBtn}</button>}
                           {u.role === 'ADMIN' && canAdmin('roles.assign') && <button onClick={() => assignManagementRole(u)} className="ml-3 text-violet-500 hover:text-violet-600 font-bold text-xs"><Shield size={15} className="inline mr-1"/> {u.adminRole?.name || (lang === 'id' ? 'Tetapkan Role Admin' : 'Assign Admin Role')}</button>}
                        </td>
                      </tr>
                    )) : <tr><td colSpan="6" className="text-center py-8">{t.emptyState}</td></tr>}
                  </tbody>
                </table>
              </div>
            )}

            
            

            {/* TAB: EMAIL DELIVERY LOG */}
            {activeTab === 'emailLogs' && (
              <div className="pm-admin-table-scroll w-full overflow-x-auto" role="region" tabIndex={0} aria-label={`${lang === 'id' ? 'Tabel data' : 'Data table'}: ${activeTab}`}>
                <p className={`pm-admin-scroll-hint lg:hidden text-xs font-medium mb-2 ${textMuted}`}>{lang === 'id' ? 'Geser tabel ke samping untuk melihat kolom lainnya.' : 'Swipe sideways to view additional table columns.'}</p>
                <table className="w-full text-left border-collapse min-w-[1280px]">
                  <thead><tr className={`border-b ${theme==='dark'?'border-[#1e3855]':'border-gray-200'} text-xs uppercase ${textMuted}`}><th className="pb-3 px-4 font-bold">{lang==='id'?'Waktu':'Time'}</th><th className="pb-3 px-4 font-bold">{lang==='id'?'Penerima':'Recipient'}</th><th className="pb-3 px-4 font-bold">{lang==='id'?'Subjek':'Subject'}</th><th className="pb-3 px-4 font-bold">{lang==='id'?'Saluran':'Channel'}</th><th className="pb-3 px-4 font-bold">Status</th><th className="pb-3 px-4 font-bold">{lang==='id'?'Alasan':'Reason'}</th><th className="pb-3 px-4 font-bold">{lang==='id'?'Provider ID':'Provider ID'}</th><th className="pb-3 px-4 font-bold text-right">{t.colAction}</th></tr></thead>
                  <tbody>{isLoading ? <SkeletonTableRows columns={8} /> : adminTableRows.length ? adminTableRows.map((row) => {
                    const status = String(row.status || 'ACCEPTED').toUpperCase();
                    const statusClass = status === 'DELIVERED' ? 'bg-green-500/10 text-green-500' : ['BOUNCED','FAILED','SEND_FAILED','COMPLAINED','SUPPRESSED'].includes(status) ? 'bg-red-500/10 text-red-500' : status === 'DELIVERY_DELAYED' ? 'bg-amber-500/10 text-amber-500' : 'bg-blue-500/10 text-blue-500';
                    const eventTime = row.lastEventAt || row.createdAt;
                    const diagnostic = getEmailDiagnosticCopy(row, lang);
                    return <tr key={row.id} className={`border-b ${theme==='dark'?'border-[#1e3855] hover:bg-gray-800':'border-gray-200 hover:bg-gray-50'} align-top`}>
                      <td className="py-3 px-4 whitespace-nowrap"><p className="text-xs font-bold">{eventTime ? new Date(eventTime).toLocaleString(lang==='id'?'id-ID':'en-US') : '-'}</p><p className={`text-[10px] mt-1 ${textMuted}`}>#{row.id} · {Number(row?._count?.events || 0)} event</p></td>
                      <td className="py-3 px-4"><p className="text-sm font-black break-all">{row.recipient}</p><p className={`text-[10px] mt-1 ${textMuted}`}>{row.fromAddress || '-'}</p></td>
                      <td className="py-3 px-4 max-w-[320px]"><p className="text-sm font-bold line-clamp-2">{row.subject || '-'}</p></td>
                      <td className="py-3 px-4"><span className="px-2 py-1 rounded-lg bg-cyan-500/10 text-cyan-500 text-[10px] font-black">{mailLabel(row.channel || 'DEFAULT',lang)}</span><p className={`text-[10px] mt-1 ${textMuted}`}>{row.siteCode||(lang==='en'?'Unassigned':'Tanpa portal')} · {mailLabel(row.emailCategory,lang)}</p></td>
                      <td className="py-3 px-4"><span className={`px-2.5 py-1 rounded text-[10px] font-black ${statusClass}`}>{mailLabel(status,lang)}</span>{row.lastEventType && <p className={`text-[10px] mt-1 ${textMuted}`}>{row.lastEventType}</p>}</td>
                      <td className="py-3 px-4 max-w-[320px]">{diagnostic ? <><p className="text-xs font-black text-red-500">{diagnostic.title}</p>{diagnostic.originLabel && <p className={`text-[10px] mt-1 ${textMuted}`}>Origin: {diagnostic.originLabel}</p>}{diagnostic.providerMessage && <p className={`text-[10px] mt-1 line-clamp-2 ${textMuted}`}>{diagnostic.providerMessage}</p>}</> : <span className={`text-xs ${textMuted}`}>-</span>}</td>
                      <td className="py-3 px-4"><p className="font-mono text-[10px] break-all max-w-[220px]">{row.providerMessageId || '-'}</p></td>
                      <td className="py-3 px-4 text-right"><button type="button" disabled={emailLogDetailLoading} onClick={() => openEmailLogDetail(row)} className="text-cyan-500 hover:text-cyan-400 font-black text-xs disabled:opacity-50"><Eye size={15} className="inline mr-1"/>{t.detailBtn}</button></td>
                    </tr>;
                  }) : <tr><td colSpan="8" className="text-center py-12 text-gray-500"><Mail size={42} className="mx-auto mb-3 opacity-20"/><p className="font-bold">{lang==='id'?'Belum ada log email. Kirim email transactional untuk mulai mencatat.':'No email logs yet. Send a transactional email to begin logging.'}</p></td></tr>}</tbody>
                </table>
              </div>
            )}

            
            

            
            

            {/* TAB: BLOG */}
            {activeTab === 'blog' && (
              <div className="pm-admin-table-scroll w-full overflow-x-auto" role="region" tabIndex={0} aria-label={`${lang === 'id' ? 'Tabel data' : 'Data table'}: ${activeTab}`}>
                <p className={`pm-admin-scroll-hint lg:hidden text-xs font-medium mb-2 ${textMuted}`}>{lang === 'id' ? 'Geser tabel ke samping untuk melihat kolom lainnya.' : 'Swipe sideways to view additional table columns.'}</p>
                <table className="w-full text-left border-collapse min-w-[820px]">
                  <thead>
                    <tr className={`border-b ${theme==='dark'?'border-[#1e3855]':'border-gray-200'} text-xs uppercase ${textMuted}`}>
                      <th className="pb-3 px-3 font-bold w-12">No.</th>
                      <th className="pb-3 px-4 font-bold">{t.colBlogTitle}</th>
                      <th className="pb-3 px-4 font-bold">{lang==='id'?'Kategori':'Category'}</th>
                      <th className="pb-3 px-4 font-bold">{t.colAuthor}</th>
                      <th className="pb-3 px-4 font-bold text-right"><button type="button" onClick={() => { setBlogSortByViews((v) => !v); setCurrentPage(1); }} title={lang === 'id' ? 'Urutkan menurut pembacaan terbanyak' : 'Sort by most reads'} className="hover:text-cyan-500">{lang === 'id' ? 'Dibaca' : 'Reads'} {blogSortByViews ? '↓' : '↕'}</button></th>
                      <th className="pb-3 px-4 font-bold">{t.colStatus}</th>
                      <th className="pb-3 px-4 font-bold text-right">{t.colAction}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <SkeletonTableRows columns={7} />
                    ) : adminTableRows.length > 0 ? adminTableRows.map((b, rowIndex) => {
                      const scheduled = b.isPublished && b.publishedAt && new Date(b.publishedAt).getTime() > Date.now();
                      const statusLabel = !b.isPublished ? t.statDraft : scheduled ? t.statScheduled : t.statPublished;
                      const statusClass = !b.isPublished ? 'bg-gray-200 text-gray-700' : scheduled ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700';
                      const categoryLabel = lang==='en'
                        ? (b.blogCategory?.nameEn || b.categoryEn || b.blogCategory?.name || b.category || '-')
                        : (b.blogCategory?.name || b.category || b.blogCategory?.nameEn || b.categoryEn || '-');
                      return (
                        <tr key={b.id} className={`border-b ${theme==='dark'?'border-[#1e3855] hover:bg-gray-800':'border-gray-200 hover:bg-gray-50'}`}>
                          <td className={`py-3 px-3 text-xs tabular-nums ${textMuted}`}>{(currentPage - 1) * tablePageSize + rowIndex + 1}</td>
                          <td className="py-3 px-4 font-bold text-sm">
                            <div className="flex items-start gap-2">
                              {b.isPinned && <Pin size={15} className="text-amber-500 shrink-0 mt-0.5" title={lang==='id'?'Disematkan':'Pinned'}/>}
                              <div>
                                {lang==='en' ? (b.titleEn || b.title) : b.title}
                                <br/>{b.isPublished && !scheduled ? (
                                  <a href={`${articlePortalOrigin(b)}${lang==='en'?'/en':''}${articlePath(b)}`} target="_blank" rel="noopener noreferrer" title={lang === 'id' ? 'Lihat artikel yang diterbitkan' : 'Open published article'} className="inline-flex items-center gap-1 text-[11px] font-normal text-cyan-500 hover:underline break-all">/{b.slug}<ExternalLink size={12}/></a>
                                ) : <span className={`text-[11px] font-normal ${textMuted}`}>/{b.slug}</span>}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-sm"><span className="px-2 py-1 rounded-lg bg-cyan-500/10 text-cyan-500 text-[10px] font-black">{categoryLabel}</span></td>
                          <td className="py-3 px-4 text-sm">{b.author?.namaLengkap}</td>
                          <td className="py-3 px-4 text-sm text-right font-bold tabular-nums">{Number(b.viewCount || 0).toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}</td>
                          <td className="py-3 px-4 text-sm">
                            <div>
                              <span className={`px-2 py-1 rounded text-[10px] font-bold ${statusClass}`}>{statusLabel}</span>
                              {b.isPinned && <span className="ml-2 px-2 py-1 rounded text-[10px] font-bold bg-amber-500/10 text-amber-500">{lang==='id'?'PINNED':'PINNED'}</span>}
                              {b.publishedAt && <div className={`mt-1 text-[10px] ${textMuted}`}>{new Date(b.publishedAt).toLocaleString(lang==='id'?'id-ID':'en-US')}</div>}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {canAdmin('blog.update') && <button onClick={() => handleEditBlog(b)} className="text-blue-500 hover:text-blue-600 font-bold text-xs mr-4"><Edit size={16} className="inline mr-1"/> {t.editBtn}</button>}
                            {canAdmin('blog.delete') && <button onClick={() => handleDeletePost(b.id)} className="text-red-500 hover:text-red-600 font-bold text-xs"><Trash2 size={16} className="inline mr-1"/> {t.delBtn}</button>}
                          </td>
                        </tr>
                      );
                    }) : (
                      <tr><td colSpan="7" className="text-center py-8">{t.emptyBlog}</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB: KATEGORI BLOG */}
            {activeTab === 'blogCategories' && (
              <div className="pm-admin-table-scroll w-full overflow-x-auto" role="region" tabIndex={0} aria-label={`${lang === 'id' ? 'Tabel data' : 'Data table'}: ${activeTab}`}>
                <p className={`pm-admin-scroll-hint lg:hidden text-xs font-medium mb-2 ${textMuted}`}>{lang === 'id' ? 'Geser tabel ke samping untuk melihat kolom lainnya.' : 'Swipe sideways to view additional table columns.'}</p>
                <table className="w-full text-left border-collapse min-w-[760px]">
                  <thead>
                    <tr className={`border-b ${theme==='dark'?'border-[#1e3855]':'border-gray-200'} text-xs uppercase ${textMuted}`}>
                      <th scope="col" className="pb-3 px-4 font-bold w-12">No.</th><th className="pb-3 px-4 font-bold">{lang==='id'?'Kategori':'Category'}</th>
                      <th className="pb-3 px-4 font-bold">Slug</th>
                      <th className="pb-3 px-4 font-bold">{lang==='id'?'Artikel':'Articles'}</th>
                      <th className="pb-3 px-4 font-bold">{lang==='id'?'Status / Urutan':'Status / Order'}</th>
                      <th className="pb-3 px-4 font-bold text-right">{t.colAction}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <SkeletonTableRows columns={6} />
                    ) : adminTableRows.length ? adminTableRows.map((category, index) => (
                      <tr key={category.id} className={`border-b ${theme==='dark'?'border-[#1e3855] hover:bg-gray-800':'border-gray-200 hover:bg-gray-50'}`}>
                        <td className="py-3 px-4 text-xs tabular-nums">{adminTableFrom + index}</td><td className="py-3 px-4">
                          <p className="font-black text-sm">{lang==='en'?(category.nameEn||category.name):category.name}</p>
                          <p className={`text-[10px] mt-1 ${textMuted}`}>{lang==='en'?(category.descriptionEn||category.description||''):(category.description||category.descriptionEn||'')}</p>
                        </td>
                        <td className="py-3 px-4 text-xs font-mono text-cyan-500">{category.slug}</td>
                        <td className="py-3 px-4 text-sm font-black">{Number(category._count?.posts || 0).toLocaleString(lang==='id'?'id-ID':'en-US')}</td>
                        <td className="py-3 px-4 text-sm">
                          <span className={`px-2 py-1 rounded text-[10px] font-black ${category.isActive?'bg-green-500/10 text-green-500':'bg-gray-500/10 text-gray-500'}`}>{category.isActive?(lang==='id'?'AKTIF':'ACTIVE'):(lang==='id'?'NONAKTIF':'INACTIVE')}</span>
                          <span className={`ml-2 text-[10px] ${textMuted}`}>#{Number(category.sortOrder)||0}</span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {canAdmin('blog_categories.update') && <button onClick={() => handleEditBlogCategory(category)} className="text-blue-500 hover:text-blue-600 font-bold text-xs mr-4"><Edit size={16} className="inline mr-1"/> {t.editBtn}</button>}
                          {canAdmin('blog_categories.delete') && <button onClick={() => handleDeleteBlogCategory(category)} className="text-red-500 hover:text-red-600 font-bold text-xs"><Trash2 size={16} className="inline mr-1"/> {t.delBtn}</button>}
                        </td>
                      </tr>
                    )) : (
                      <tr><td colSpan="6" className="text-center py-8">{t.emptyBlogCategory}</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* PAGINATION */}
            {activeTab === 'roles' && (
              <div className="space-y-5">
                <div className={`rounded-2xl border p-4 sm:p-5 ${theme === 'dark' ? 'bg-[#0d1a2b] border-[#24364d]' : 'bg-white border-gray-200'}`}>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <h3 className="font-black text-lg">{lang === 'id' ? 'Hak Akses Administrator' : 'Admin Management Roles'}</h3>
                      <p className={`text-xs mt-1 ${textMuted}`}>{lang === 'id' ? 'Hak akses ini hanya berlaku bagi administrator. Jenis akun pencari kerja atau perusahaan tidak menentukan hak akses administrator.' : 'Management roles only apply to administrators. Personal/company account types do not determine permissions.'}</p>
                    </div>
                    {adminAccess?.role && <span className={`self-start rounded-full px-3 py-1.5 text-[10px] font-black ${adminAccess.isSuperAdmin ? 'bg-violet-500/15 text-violet-500' : 'bg-cyan-500/10 text-cyan-500'}`}>{adminAccess.role.name}</span>}
                  </div>
                </div>
                <div className="lb-table-toolbar"><TableSearch en={lang==='en'} value={roleTableQuery} onChange={v=>{setRoleTableQuery(v);setRoleTablePage(1)}}/><TableFilter label={lang==='id'?'Jenis':'Type'} en={lang==='en'} value={roleTableStatus} onChange={v=>{setRoleTableStatus(v);setRoleTablePage(1)}} options={[["system","System"],["custom","Custom"]]}/></div><div className="lb-panel lb-table-wrap" tabIndex={0} role="region" aria-label={lang==='en'?'Data table':'Tabel data'}><table><thead><tr><th>{lang==='id'?'Peran':'Role'}</th><th>{lang==='id'?'Hak akses':'Permissions'}</th><th>Admin</th><th>{lang==='id'?'Aksi':'Action'}</th></tr></thead><tbody>{roleRows.slice((roleTablePage-1)*20,roleTablePage*20).map(role=><tr key={role.id}><td><strong>{role.name}</strong><p>{role.code} · {role.isSuperAdmin?'SUPER ADMIN':role.isSystem?'SYSTEM':'CUSTOM'}</p><p>{role.description}</p></td><td>{role.isSuperAdmin?(lang==='id'?'Semua':'All'):(role.permissions||[]).length}</td><td>{role.userCount||0}</td><td>{!role.isSuperAdmin&&<div className="lb-row">{canAdmin('roles.update')&&<button type="button" className="lb-button lb-outline" onClick={()=>openEditAdminRole(role)}>Edit</button>}{canAdmin('roles.delete')&&!role.isSystem&&<button type="button" className="lb-button lb-outline" onClick={()=>deleteAdminRole(role)}>{lang==='id'?'Hapus':'Delete'}</button>}</div>}</td></tr>)}</tbody></table>{!roleRows.length&&<p>{lang==='id'?'Belum ada data.':'No records.'}</p>}</div><TablePager en={lang==='en'} page={roleTablePage} total={roleRows.length} onChange={setRoleTablePage}/>
              </div>
            )}

            {isAdminDataTableTab && !isLoading && (
              <div className={`mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-4 border-t ${theme==='dark'?'border-[#1e3855]':'border-gray-200'}`}>
                <div className={`text-xs md:text-sm font-medium ${textMuted}`}>
                  <span className="font-black">{lang === 'id' ? 'Menampilkan' : 'Showing'} {adminTableFrom.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}–{adminTableTo.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}</span>
                  {' '}{lang === 'id' ? 'dari' : 'of'} {effectiveAdminTableTotalItems.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')} · {t.pageOf(currentPage, effectiveAdminTableTotalPages)}
                </div>
                <Pagination page={currentPage} pages={effectiveAdminTableTotalPages} en={lang==='en'} onChange={setCurrentPage}/>
              </div>
            )}
            
          </div></>}
        </div>

        {/* ========================================== */}
      {/* MODAL FULLSCREEN GAMBAR (BUKTI TRANSFER) */}
      {/* ========================================== */}
      {showAdminRoleModal && (
        <div className="fixed inset-0 z-[160] bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowAdminRoleModal(false); }}>
          <div ref={adminRoleDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="admin-role-title" className={`hk-clean-admin-dialog w-full max-w-4xl max-h-[92dvh] overflow-hidden rounded-[26px] border shadow-2xl flex flex-col ${theme === 'dark' ? 'bg-[#0d1a2b] border-[#29405d] text-white' : 'bg-white border-gray-200 text-gray-900'}`}>
            <div className={`p-5 sm:p-6 border-b flex items-start justify-between gap-4 ${theme === 'dark' ? 'border-[#24364d]' : 'border-gray-200'}`}>
              <div><h2 id="admin-role-title" className="text-xl font-black">{editingAdminRoleId ? (lang === 'id' ? 'Ubah Hak Akses' : 'Edit Management Role') : (lang === 'id' ? 'Tambah Peran Administrator' : 'Add Management Role')}</h2><p className={`text-xs mt-1 ${textMuted}`}>{lang === 'id' ? 'Pilih hak akses yang diperlukan sesuai tugas administrator.' : 'Select the permissions needed for the administrator’s responsibilities.'}</p></div>
              <button type="button" aria-label={lang==='id'?'Tutup management role':'Close management role'} onClick={() => setShowAdminRoleModal(false)} className="pm-touch-target p-2 rounded-xl hover:bg-gray-500/10"><X size={20}/></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
              <div className="hk-clean-admin-form-grid grid sm:grid-cols-2 gap-4">
                <label className="block"><span className="text-xs font-black">{lang === 'id' ? 'Nama Role' : 'Role Name'}</span><input value={adminRoleForm.name} onChange={(e)=>setAdminRoleForm((f)=>({...f,name:e.target.value}))} maxLength={120} className={`mt-2 w-full px-4 py-3 rounded-xl border outline-none ${theme === 'dark' ? 'bg-[#07111f] border-[#29405d]' : 'bg-white border-gray-200'}`} placeholder="Store Manager" /></label>
                <label className="block"><span className="text-xs font-black">Code</span><input value={adminRoleForm.code} disabled={!!editingAdminRoleId} onChange={(e)=>setAdminRoleForm((f)=>({...f,code:e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g,'_')}))} maxLength={80} className={`mt-2 w-full px-4 py-3 rounded-xl border outline-none disabled:opacity-60 ${theme === 'dark' ? 'bg-[#07111f] border-[#29405d]' : 'bg-white border-gray-200'}`} placeholder="STORE_MANAGER" /></label>
              </div>
              <label className="block"><span className="text-xs font-black">{lang === 'id' ? 'Deskripsi' : 'Description'}</span><textarea placeholder={lang==='id'?"Tulis deskripsi":"Enter description"} value={adminRoleForm.description} onChange={(e)=>setAdminRoleForm((f)=>({...f,description:e.target.value}))} maxLength={255} rows={2} className={`mt-2 w-full px-4 py-3 rounded-xl border outline-none resize-none ${theme === 'dark' ? 'bg-[#07111f] border-[#29405d]' : 'bg-white border-gray-200'}`} /></label>
              <div>
                <div className="flex items-center justify-between gap-3 mb-3"><h3 className="font-black">Permission Matrix</h3><span className={`text-xs ${textMuted}`}>{(adminRoleForm.permissions || []).length} {lang === 'id' ? 'dipilih' : 'selected'}</span></div>
                <div className="space-y-3">
                  {permissionGroups.map((group) => (
                    <div key={group.module} className={`rounded-2xl border overflow-hidden ${theme === 'dark' ? 'border-[#24364d]' : 'border-gray-200'}`}>
                      <div className={`px-4 py-3 font-black text-sm ${theme === 'dark' ? 'bg-white/[0.035]' : 'bg-gray-50'}`}>{ADMIN_PERMISSION_MODULE_LABELS[group.module]?.[lang === 'en' ? 'en' : 'id'] || group.module}</div>
                      <div className="hk-clean-permission-grid grid sm:grid-cols-2 lg:grid-cols-4 gap-px bg-gray-500/10">
                        {group.permissions.map((permission) => {
                          const checked = (adminRoleForm.permissions || []).includes(permission.code);
                          return <label key={permission.code} className={`flex items-start gap-3 p-3 cursor-pointer ${theme === 'dark' ? 'bg-[#0d1a2b]' : 'bg-white'}`}><input type="checkbox" checked={checked} onChange={()=>toggleAdminRolePermission(permission.code)} className="mt-0.5 accent-cyan-500"/><span><span className="block text-xs font-black">{ADMIN_PERMISSION_ACTION_LABELS[permission.action]?.[lang === 'en' ? 'en' : 'id'] || permission.action}</span><span className={`block mt-1 text-[9px] font-mono ${textMuted}`}>{permission.code}</span></span></label>;
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className={`p-4 sm:p-5 border-t flex justify-end gap-3 ${theme === 'dark' ? 'border-[#24364d]' : 'border-gray-200'}`}><button onClick={()=>setShowAdminRoleModal(false)} className="lb-button lb-outline">{t.cancelBtn}</button><button onClick={saveAdminRole} disabled={isSavingAdminRole} className="lb-button disabled:opacity-50">{isSavingAdminRole ? t.saving : t.saveBtn}</button></div>
          </div>
        </div>
      )}

      
      </main>
      <HaloMobileNavigationV12 scope="admin" onMenu={()=>setIsMobileMenuOpen(true)} menuOpen={isMobileMenuOpen} menuId="hk-admin-navigation"/>
    </div>
  );
}