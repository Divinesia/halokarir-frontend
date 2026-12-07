import { useEffect, useRef, useState } from 'react';
import { X, Check, RefreshCw, Crop } from 'lucide-react';
import { useModalA11y } from '../utils/accessibility';
import { BLOG_COVER_WIDTH, BLOG_COVER_HEIGHT, getBlogCoverLayout } from '../utils/blogCoverCrop';

export default function BlogCoverCropModal({ file, lang, theme, onCancel, onApply, width = BLOG_COVER_WIDTH, height = BLOG_COVER_HEIGHT, product = false }) {
  const id = lang === 'id';
  const dark = theme === 'dark';
  const [image, setImage] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState(product ? 'fit' : 'crop');
  const [zoom, setZoom] = useState(1);
  const [x, setX] = useState(0.5);
  const [y, setY] = useState(0.5);
  const [background, setBackground] = useState('#ffffff');
  const canvasRef = useRef(null);
  const dragRef = useRef(null);
  const aliveRef = useRef(true);
  const dialogRef = useModalA11y(true, () => { if (!busy) onCancel(); });
  useEffect(() => {
    aliveRef.current = true;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (!aliveRef.current) return;
      if (!img.naturalWidth || !img.naturalHeight || img.naturalWidth * img.naturalHeight > 40000000) {
        setError(id ? 'Resolusi gambar melebihi 40 megapiksel.' : 'Image resolution exceeds 40 megapixels.');
      } else setImage(img);
    };
    img.onerror = () => { if (aliveRef.current) setError(id ? 'Gambar tidak dapat dibuka.' : 'Could not open image.'); };
    img.src = url;
    return () => { aliveRef.current = false; img.onload = null; img.onerror = null; URL.revokeObjectURL(url); };
  }, [file, id]);

  const layout = image ? getBlogCoverLayout(image.naturalWidth, image.naturalHeight, { mode, zoom, x, y, outputWidth: width, outputHeight: height }) : null;
  useEffect(() => {
    if (!image || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const rect = getBlogCoverLayout(image.naturalWidth, image.naturalHeight, { mode, zoom, x, y, outputWidth: width, outputHeight: height });
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, rect.x, rect.y, rect.width, rect.height);
  }, [image, mode, zoom, x, y, background, width, height]);

  const reset = () => { setZoom(1); setX(0.5); setY(0.5); };
  const startDrag = e => {
    if (!layout || mode !== 'crop' || busy || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, x, y };
  };
  const moveDrag = e => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !layout) return;
    const bounds = e.currentTarget.getBoundingClientRect();
    if (layout.overflowX > 0.01) setX(Math.max(0, Math.min(1, drag.x - (e.clientX - drag.startX) * width / bounds.width / layout.overflowX)));
    if (layout.overflowY > 0.01) setY(Math.max(0, Math.min(1, drag.y - (e.clientY - drag.startY) * height / bounds.height / layout.overflowY)));
  };
  const stopDrag = e => { if (dragRef.current?.pointerId === e.pointerId) dragRef.current = null; };
  const apply = async () => {
    if (!image || !canvasRef.current || busy) return;
    setBusy(true); setError('');
    try {
      // PNG keeps the crop lossless before the existing server-side WebP encoder.
      const blob = await new Promise((resolve, reject) => canvasRef.current.toBlob(b => b ? resolve(b) : reject(new Error('encode')), 'image/png'));
      if (!aliveRef.current) return;
      onApply(new File([blob], `${file.name.replace(/\.[^.]+$/, '')}-${width}x${height}.png`, { type: 'image/png' }));
    } catch (_) {
      if (aliveRef.current) setError(id ? 'Gagal menyiapkan gambar. Silakan coba lagi.' : 'Could not prepare image. Please try again.');
    } finally { if (aliveRef.current) setBusy(false); }
  };
  const muted = dark ? 'text-slate-400' : 'text-slate-500';
  const secondary = `rounded-lg border px-3 py-2 text-sm font-bold disabled:opacity-40 ${dark ? 'border-slate-600 hover:bg-slate-800' : 'border-slate-200 hover:bg-slate-100'}`;
  return (
    <div className="absolute inset-0 z-[110] flex items-center justify-center bg-[#020817]/80 p-3 sm:p-6">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="blog-cover-crop-title" tabIndex={-1} className={`flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${dark ? 'border-slate-700 bg-[#0d2034] text-slate-100' : 'border-slate-200 bg-white text-slate-900'}`}>
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-500/20 p-4 sm:p-5">
          <div><h3 id="blog-cover-crop-title" className="flex items-center gap-2 text-lg font-black"><Crop size={20} className="text-cyan-500" />{product ? (id ? 'Sesuaikan Foto Produk' : 'Adjust Product Photo') : (id ? 'Sesuaikan Gambar Sampul' : 'Adjust Cover Image')}</h3><p className={`mt-1 text-xs ${muted}`}>{product ? '1:1' : '16:9'} · {width} × {height} px</p></div>
          <button type="button" className="rounded-lg p-2 hover:bg-slate-500/10 disabled:opacity-40" disabled={busy} onClick={onCancel} aria-label={id ? 'Tutup' : 'Close'}><X size={21}/></button>
        </header>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-2">
            {[['crop', id ? 'Pangkas (Crop)' : 'Crop to fill'], ['fit', id ? 'Tampilkan Utuh' : 'Fit whole image']].map(([value, label]) => <button key={value} type="button" disabled={busy} aria-pressed={mode === value} onClick={() => { setMode(value); reset(); }} className={`${secondary} ${mode === value ? '!border-cyan-500 bg-cyan-500/10 text-cyan-500' : ''}`}>{label}</button>)}
          </div>
          <p className={`text-xs ${muted}`}>{mode === 'crop' ? (id ? 'Geser gambar dan atur zoom agar logo, tulisan, dan objek penting berada di dalam bingkai.' : 'Drag the image and adjust zoom to keep important content inside the frame.') : (id ? 'Seluruh gambar dipertahankan. Ruang kosong diisi warna latar sesuai rasio standar.' : 'The entire image is preserved. Empty space is filled with a background color to retain the standard ratio.')}</p>
          <div className="relative mx-auto w-full max-w-[600px] overflow-hidden rounded-lg border border-slate-500/30 bg-slate-500/10" style={{ aspectRatio: `${width} / ${height}`, maxWidth: product ? 360 : 600 }}>
            {image ? <canvas ref={canvasRef} width={width} height={height} aria-label={id ? 'Pratinjau hasil sampul' : 'Cover output preview'} className={`block h-full w-full ${mode === 'crop' && !busy ? 'touch-none cursor-grab active:cursor-grabbing' : ''}`} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={stopDrag} onPointerCancel={stopDrag} onLostPointerCapture={stopDrag} /> : <div className={`absolute inset-0 flex items-center justify-center p-4 text-center text-sm ${muted}`}>{error || (id ? 'Memuat gambar…' : 'Loading image…')}</div>}
          </div>
          {image && <p className={`text-center text-xs ${muted}`}>{id ? 'Ukuran asli' : 'Original size'}: {image.naturalWidth} × {image.naturalHeight} px{(image.naturalWidth < width || image.naturalHeight < height) ? (id ? ' · Resolusi rendah dapat terlihat kurang tajam.' : ' · Low resolution may appear less sharp.') : ''}</p>}
          {mode === 'crop' ? <div className="space-y-2">
            <label className="flex items-center justify-between gap-2 text-xs font-bold" htmlFor="blog-crop-zoom"><span>Zoom</span><span>{Math.round(zoom * 100)}%</span></label>
            <input id="blog-crop-zoom" type="range" min="1" max="3" step="0.01" value={zoom} disabled={!image || busy} onChange={e => setZoom(Number(e.target.value))} className="w-full accent-cyan-500" />
            <div className="grid grid-cols-2 gap-4">
              <label className="text-xs font-bold">{id ? 'Posisi horizontal' : 'Horizontal position'}<input type="range" min="0" max="1" step="0.01" value={x} disabled={!layout || layout.overflowX <= 0.01 || busy} onChange={e => setX(Number(e.target.value))} className="mt-2 block w-full accent-cyan-500 disabled:opacity-40" /></label>
              <label className="text-xs font-bold">{id ? 'Posisi vertikal' : 'Vertical position'}<input type="range" min="0" max="1" step="0.01" value={y} disabled={!layout || layout.overflowY <= 0.01 || busy} onChange={e => setY(Number(e.target.value))} className="mt-2 block w-full accent-cyan-500 disabled:opacity-40" /></label>
            </div>
          </div> : <label className="flex items-center gap-3 text-sm font-bold">{id ? 'Warna latar' : 'Background color'}<input type="color" value={background} disabled={busy} onChange={e => setBackground(e.target.value)} className="h-9 w-14 cursor-pointer rounded border border-slate-500/30" /></label>}
          {error && image && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">{error}</p>}
        </div>
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-500/20 p-4 sm:p-5">
          <button type="button" disabled={busy} onClick={reset} className={`${secondary} inline-flex items-center gap-2`}><RefreshCw size={15}/>{id ? 'Atur Ulang' : 'Reset'}</button>
          <div className="ml-auto flex gap-2"><button type="button" disabled={busy} onClick={onCancel} className={secondary}>{id ? 'Batal' : 'Cancel'}</button><button type="button" disabled={!image || busy} onClick={apply} className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-black text-slate-950 hover:bg-cyan-400 disabled:opacity-50"><Check size={16}/>{busy ? (id ? 'Memproses…' : 'Processing…') : (id ? 'Gunakan Gambar' : 'Use Image')}</button></div>
        </footer>
      </div>
    </div>
  );
}
