import React from 'react';
import { useAppStore } from '../store/appStore';

// Presentation only: callers own request state, errors and retries.
function Bone({ className = '' }) {
  return <div aria-hidden="true" className={`rounded-lg bg-slate-500/20 motion-safe:animate-pulse ${className}`} />;
}
function Lines({ count = 3 }) {
  return <div className="space-y-3">{Array.from({ length: count }, (_, i) => <Bone key={i} className={`h-3 ${i === count - 1 ? 'w-2/3' : 'w-full'}`} />)}</div>;
}
function Tile({ kind = 'cards' }) {
  return <div className="overflow-hidden rounded-2xl border border-slate-500/20 p-4 space-y-4">
    {kind === 'pricing' ? <><Bone className="h-5 w-1/2"/><Bone className="h-10 w-3/4"/><Lines count={6}/><Bone className="h-10 w-full"/></> : kind === 'rows' ? <div className="flex items-center gap-4"><Bone className="h-12 w-12 shrink-0"/><div className="flex-1"><Lines count={2}/></div><Bone className="hidden sm:block h-8 w-24"/></div> : <><Bone className={kind === 'products' ? 'aspect-[4/5] w-full' : 'aspect-video w-full'}/><Lines count={3}/><Bone className="h-8 w-1/3"/></>}
  </div>;
}
export function SkeletonTableRows({ columns = 5, count = 5 }) {
  const lang = useAppStore(s => s.lang);
  return Array.from({ length: count }, (_, row) => <tr key={`skeleton-${row}`} className="border-b border-slate-500/20" aria-hidden={row !== 0 ? true : undefined}>
    {Array.from({ length: columns }, (_, col) => <td key={col} className="px-4 py-5">{row === 0 && col === 0 && <span className="sr-only" role="status">{lang === 'en' ? 'Loading data…' : 'Memuat data…'}</span>}<Bone className={`h-4 ${col === 0 ? 'w-4/5' : 'w-2/3'}`}/></td>)}
  </tr>);
}
export function LoadingSkeleton({ kind = 'rows', count = 4, className = '', label }) {
  const lang = useAppStore(s => s.lang);
  let content;
  if (kind === 'detail' || kind === 'product') content = <div className="grid md:grid-cols-2 gap-6"><div className="space-y-3"><Bone className={kind === 'product' ? 'aspect-square w-full' : 'aspect-video w-full'}/><div className="grid grid-cols-4 gap-2">{Array.from({length:4},(_,i)=><Bone key={i} className="aspect-square w-full"/>)}</div></div><div className="space-y-5"><Bone className="h-4 w-1/4"/><Bone className="h-9 w-4/5"/><Bone className="h-7 w-1/2"/><Lines count={5}/><Bone className="h-12 w-full"/></div></div>;
  else if (kind === 'checkout') content = <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6"><div className="space-y-5">{[0,1,2].map(i=><div key={i} className="rounded-2xl border border-slate-500/20 p-5 space-y-4"><Bone className="h-6 w-1/3"/>{[0,1,2].map(n=><Bone key={n} className="h-11 w-full"/>)}</div>)}</div><div className="rounded-2xl border border-slate-500/20 p-5 space-y-5 self-start"><Bone className="h-6 w-2/3"/><Lines count={5}/><Bone className="h-12 w-full"/></div></div>;
  else if (kind === 'metrics') content = <div className="lb-dash-stats">{Array.from({length:count},(_,i)=><div key={i} className="lb-dash-stat"><Bone className="h-10 w-10"/><Bone className="h-3 w-3/4"/><Bone className="h-8 w-1/3"/></div>)}</div>;
  else if (kind === 'form') content = <div className="rounded-2xl border border-slate-500/20 p-6 space-y-5"><Bone className="h-7 w-2/3"/>{Array.from({length:count},(_,i)=><div key={i} className="space-y-2"><Bone className="h-3 w-1/4"/><Bone className="h-11 w-full"/></div>)}<Bone className="h-11 w-full"/></div>;
  else if (kind === 'article') content = <div className="max-w-4xl mx-auto space-y-5"><Bone className="h-8 w-4/5"/><Bone className="h-4 w-1/3"/><Bone className="aspect-video w-full"/><Lines count={8}/></div>;
  else if (kind === 'text') content = <div className="max-w-4xl mx-auto space-y-8"><Bone className="h-10 w-3/5"/>{[0,1,2].map(i=><Lines key={i} count={5}/>)}</div>;
  else if (kind === 'gallery') content = <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">{Array.from({length:count},(_,i)=><Bone key={i} className="aspect-[4/3] w-full"/>)}</div>;
  else content = <div className={kind === 'rows' ? 'space-y-3' : 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4'}>{Array.from({length:count},(_,i)=><Tile key={i} kind={kind}/>)}</div>;
  return <div role="status" aria-busy="true" className={`min-w-0 ${className}`}><span className="sr-only">{label || (lang === 'en' ? 'Loading content…' : 'Memuat konten…')}</span><div aria-hidden="true">{content}</div></div>;
}
export function PageSkeleton({ pathname = '/', label }) {
  const theme = useAppStore(s => s.theme);
  const path = pathname.replace(/^\/en(?=\/|$)/, '').replace(/\/+$/, '') || '/';
  const admin = /^\/admin(?:\/|$)/.test(path);
  const privatePage = admin || /^\/dashboard(?:\/|$)/.test(path) || ['/account-settings'].includes(path);
  const auth = ['/login','/register','/forgot-password','/kontak'].includes(path);
  const kind = admin ? 'rows' : path === '/dashboard' ? 'metrics' : ['/dashboard/publikasi','/dashboard/pasang-lowongan','/dashboard/checkout','/dashboard/pembelian','/dashboard/kuota'].includes(path) ? 'checkout' : privatePage || auth ? 'form' : path === '/harga' ? 'pricing' : (path.startsWith('/artikel/')||path.startsWith('/news/')) ? 'article' : /^\/(?:lowongan-kerja|perusahaan)\/[^/]+$/.test(path) ? 'detail' : ['/terms','/privacy','/cookies'].includes(path) ? 'text' : 'cards';
  return <div className={`min-h-[100dvh] ${theme === 'dark' ? (privatePage ? 'bg-zinc-950 text-zinc-100' : 'bg-[#07111f] text-white') : (privatePage ? 'bg-zinc-100 text-zinc-900' : 'bg-slate-50 text-slate-900')}`}>
    <div aria-hidden="true" className="h-16 border-b border-slate-500/20 flex items-center justify-between px-4 sm:px-8"><Bone className="h-8 w-36"/><div className="hidden sm:flex gap-4">{[0,1,2,3].map(i=><Bone key={i} className="h-4 w-16"/>)}</div><Bone className="h-9 w-9 rounded-full"/></div>
    <div className={privatePage ? 'flex min-w-0' : ''}>{privatePage && <aside aria-hidden="true" className="hidden md:block w-56 shrink-0 border-r border-slate-500/20 min-h-[calc(100dvh-4rem)] p-5 space-y-5">{Array.from({length:7},(_,i)=><Bone key={i} className="h-8 w-full"/>)}</aside>}
      <main className={`min-w-0 flex-1 w-full mx-auto p-4 sm:p-8 ${auth ? 'max-w-lg' : 'max-w-7xl'}`}><div aria-hidden="true" className="space-y-3 mb-7"><Bone className="h-8 w-2/3 sm:w-1/3"/><Bone className="h-4 w-1/2"/></div><LoadingSkeleton kind={kind} count={admin ? 6 : auth ? 3 : 4} label={label}/></main>
    </div>
  </div>;
}
