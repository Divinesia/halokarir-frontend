import { Component } from 'react';
import { useLocation } from 'react-router-dom';
import { useAppStore } from '../store/appStore';

class RuntimeErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // Jangan tampilkan stack/error internal ke user. Untuk production, log ini
    // nantinya dapat diarahkan ke error monitoring terpusat.
    console.error('HaloKarir application error:', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    const { dark, lang } = this.props;
    const title = lang === 'en' ? 'This page could not be displayed' : 'Halaman tidak dapat ditampilkan';
    const description = lang === 'en'
      ? 'A temporary application error occurred. Reload the page. If it continues, return to the home page and try again.'
      : 'Terjadi gangguan sementara pada aplikasi. Muat ulang halaman. Jika masih terjadi, kembali ke beranda lalu coba lagi.';

    return (
      <main className={`min-h-[100dvh] flex items-center justify-center px-4 py-10 ${dark ? 'bg-[#07111f] text-white' : 'bg-gray-50 text-gray-900'}`}>
        <section className={`w-full max-w-lg rounded-3xl border p-6 sm:p-8 text-center shadow-xl ${dark ? 'bg-[#0d1a2b] border-[#34363d]' : 'bg-white border-gray-200'}`}>
          <div className="mx-auto w-14 h-14 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center text-2xl font-black" aria-hidden="true">
            !
          </div>
          <h1 className="mt-5 text-2xl sm:text-3xl font-black tracking-tight">{title}</h1>
          <p className={`mt-3 text-sm sm:text-base leading-relaxed ${dark ? 'text-gray-400' : 'text-gray-600'}`}>
            {description}
          </p>
          <div className="mt-7 grid sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-cyan-500 hover:bg-cyan-400 text-gray-950 px-4 py-3 font-black transition-colors"
            >
              {lang === 'en' ? 'Reload Page' : 'Muat Ulang'}
            </button>
            <a
              href="/"
              className={`rounded-xl border px-4 py-3 font-black transition-colors ${dark ? 'border-gray-700 hover:bg-white/[0.04]' : 'border-gray-200 hover:bg-gray-50'}`}
            >
              {lang === 'en' ? 'Back to Home' : 'Kembali ke Beranda'}
            </a>
          </div>
        </section>
      </main>
    );
  }
}

export default function AppErrorBoundary({ children }) {
  const location = useLocation();
  const theme = useAppStore((state) => state.theme);
  const lang = useAppStore((state) => state.lang);

  // Key berdasarkan lokasi membuat boundary kembali bersih ketika user berhasil
  // berpindah ke route lain setelah sebuah halaman mengalami render error.
  return (
    <RuntimeErrorBoundary key={`${location.pathname}${location.search}`} dark={theme === 'dark'} lang={lang}>
      {children}
    </RuntimeErrorBoundary>
  );
}
