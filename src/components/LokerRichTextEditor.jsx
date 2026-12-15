import {uiError} from '../utils/portalUiCopy.mjs';
import {promptDialog} from '../utils/haloAlertsV16d';
import {useEffect,useMemo,useRef,useState} from 'react';
import {EditorContent,useEditor} from '@tiptap/react';
import {Bold,Italic,Underline,Strikethrough,List,ListOrdered,IndentIncrease,IndentDecrease,Quote,Link2,Unlink,Table,AlignLeft,AlignCenter,AlignRight,AlignJustify,FolderOpen,Sigma,Undo2,Redo2,Maximize2,Minimize2,Eraser,ImageIcon,Palette,Subscript,Superscript} from './EditorIcons';
import {Mark,Extension,getMarkRange} from '@tiptap/core';
import LokerTableDialog from './LokerTableDialog';
import LokerLinkDialog from './LokerLinkDialog';
import {editorDialogTheme} from './LokerEditorDialog';
import {normalizeLinkAttributes,sanitizeRichLinks,normalizeTableOptions} from '../utils/lokerEditorOptions.mjs';
import {LokerMathNode} from './LokerMathNode';
import LokerFormulaPanel from './LokerFormulaPanel';
import {FORMULA_SELECTOR,MAX_FORMULAS,normalizeFormula,mediaUploadType} from '../utils/lokerFormula.mjs';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import {TableKit} from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import {TextStyle,Color} from '@tiptap/extension-text-style';
import {Placeholder} from '@tiptap/extensions';
import DOMPurify from 'dompurify';
import {safeRichUrl,plainToHtml} from '../utils/lokerRichText.mjs';
import {mediaSrc} from '../utils/lokerMedia';
import '../styles/LokerRichText.css';

// Migrate the editable representation only. The original DB HTML is unchanged
// until the user edits and saves it. CKEditor figure captions become text blocks;
// old media embeds become explicit links, never executable iframes.
function prepareHtml(value, mode) {
  const source = String(value || '');
  const html = /^\s*<[a-z][\s\S]*>/i.test(source) ? source : plainToHtml(source);
  const doc = document.createElement('div');
  doc.append(DOMPurify.sanitize(html,{RETURN_DOM_FRAGMENT:true,ADD_TAGS:['oembed'],ADD_ATTR:['url','data-lb-latex','data-lb-display','dir','target','rel','title'],FORBID_TAGS:['iframe','object','embed','script','style'],FORBID_ATTR:['srcset']}));
  for (const embed of doc.querySelectorAll('oembed')) {
    const url=safeRichUrl(embed.getAttribute('url'));
    const link=document.createElement('a'); link.textContent=url; link.href=url;
    const p=document.createElement('p'); if(url)p.append(link); embed.replaceWith(p);
  }
  for(const figure of doc.querySelectorAll('figure')) {
    const cap=figure.querySelector('figcaption');
    if(cap){const p=document.createElement('p');p.append(...cap.childNodes);cap.replaceWith(p);}
    figure.replaceWith(...figure.childNodes);
  }
  sanitizeRichLinks(doc);
  for(const img of doc.querySelectorAll('img')) if(!safeRichUrl(img.getAttribute('src'),{media:true}))img.remove();
  // Only the article accepts image nodes and link/media formatting.
  if(mode!=='article')for(const img of doc.querySelectorAll('img'))img.remove();
  // Strip forged rendered math: source is the only persisted representation.
  for(const [i,node] of Array.from(doc.querySelectorAll(FORMULA_SELECTOR)).entries()){
    const latex=normalizeFormula(node.getAttribute('data-lb-latex'));
    if(!latex||mode!=='article'||i>=MAX_FORMULAS){node.replaceWith(document.createTextNode(node.textContent||''));continue;}
    node.textContent=latex;
    node.setAttribute('data-lb-display',node.getAttribute('data-lb-display')==='block'?'block':'inline');
  }
  for(const node of doc.querySelectorAll('[dir]'))if(!['auto','ltr','rtl'].includes(node.getAttribute('dir')))node.removeAttribute('dir');
  return doc.innerHTML;
}

// Relative upload URLs remain relative in stored HTML; only the editor's live
// DOM resolves them to the backend on Laragon.
const DisplayImage = Image.extend({
  addNodeView(){
    return ({node})=>{
      const img=document.createElement('img');
      const update=n=>{
        if(n.type.name!=='image')return false;
        const url=safeRichUrl(n.attrs.src,{media:true});
        if(url)img.src=mediaSrc(url);else img.removeAttribute('src');
        img.alt=n.attrs.alt||'';
        if(n.attrs.title)img.title=n.attrs.title;else img.removeAttribute('title');
        for(const k of ['width','height']){const x=Number(n.attrs[k]);if(x>0&&x<=4000)img.setAttribute(k,String(x));else img.removeAttribute(k);}
        return true;
      };
      update(node);return {dom:img,update};
    };
  },
});

const scriptMark=(name,tag,shortcut)=>Mark.create({name,excludes:name==='subscript'?'superscript':'subscript',parseHTML(){return [{tag}];},renderHTML(){return [tag,0];},addKeyboardShortcuts(){return {[shortcut]:()=>this.editor.commands.toggleMark(name)};}});
// StarterKit already provides Link. Add title to its schema without a second Link package.
const LinkTitle=Extension.create({name:'lokerLinkTitle',addGlobalAttributes(){return [{types:['link'],attributes:{title:{default:null,parseHTML:el=>el.getAttribute('title')?.slice(0,512)||null,renderHTML:attrs=>attrs.title?{title:attrs.title}: {}}}}];}});
const SubscriptMark=scriptMark('subscript','sub','Mod-,');
const SuperscriptMark=scriptMark('superscript','sup','Mod-.');
export default function LokerRichTextEditor({mode='job',language='id',data='',disabled=false,config={},onReady,onChange,onUploadMedia,onUploadChange,onBrowseMedia,onToggleFullscreen,articleFullscreen=false}){
  const en=language==='en';const t=(id,english)=>en?english:id;
  const callbacks=useRef({onReady,onChange,onUploadMedia,onUploadChange});callbacks.current={onReady,onChange,onUploadMedia,onUploadChange};
  const lastData=useRef(String(data||''));
  const pending=useRef(null);const live=useRef(true);const editorRef=useRef(null);const uploadRef=useRef(null);const dialogSelection=useRef(null);const rootRef=useRef(null);
  const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  const [initialContent]=useState(()=>prepareHtml(data,mode));
  const [fullscreen,setFullscreen]=useState(false);const [dialog,setDialog]=useState(null);
  const extensions=useMemo(()=>[
    StarterKit.configure({heading:{levels:[1,2,3,4,5,6]},link:mode==='job'?false:{openOnClick:false,autolink:false,linkOnPaste:false,HTMLAttributes:{target:'_blank',rel:'noopener noreferrer nofollow',class:null},isAllowedUri:url=>Boolean(safeRichUrl(url))},code:false,codeBlock:false,horizontalRule:mode==='job'?false:{},trailingNode:false}),
    Placeholder.configure({placeholder:config.placeholder||'...'}),
    ...(mode!=='job'?[TableKit.configure({table:{resizable:false}}),LinkTitle]:[]),
    ...(mode==='article'?[DisplayImage.configure({allowBase64:false}),TextAlign.configure({types:['heading','paragraph']}),TextStyle,Color,LokerMathNode,SubscriptMark,SuperscriptMark]:[]),
  ],[mode,config.placeholder]);
  const editor=useEditor({
    extensions,content:initialContent,editable:!disabled,textDirection:'auto',immediatelyRender:false,shouldRerenderOnTransaction:true,
    editorProps:{attributes:{'aria-label':config.placeholder||t('Konten','Content')},transformPastedHTML:html=>prepareHtml(html,mode),
      // Binary clipboard/drop content uses the authenticated public gallery,
      // never base64 or an arbitrary local filesystem path.
      handlePaste:(view,event)=>{const files=Array.from(event.clipboardData?.files||[]);if(!files.length)return false;event.preventDefault();uploadRef.current?.(files,view.state.selection);return true;},
      handleDrop:(view,event,_slice,moved)=>{if(moved)return false;const files=Array.from(event.dataTransfer?.files||[]);if(!files.length)return false;event.preventDefault();const hit=view.posAtCoords({left:event.clientX,top:event.clientY});const pos=hit?.pos??view.state.selection.from;uploadRef.current?.(files,{from:pos,to:pos});return true;}},
    onUpdate:({editor:e})=>{const html=e.isEmpty?'':e.getHTML();lastData.current=html;callbacks.current.onChange?.(null,{getData:()=>html});},
  },[mode]);
  editorRef.current=editor;
  useEffect(()=>{if(!editor)return;callbacks.current.onReady?.(editor);return()=>callbacks.current.onReady?.(null);},[editor]);
  useEffect(()=>{if(!editor)return;editor.setEditable(!disabled&&!busy&&!dialog,false);},[editor,disabled,busy,dialog]);
  useEffect(()=>{if(!editor)return;const next=String(data||'');if(next!==lastData.current){lastData.current=next;editor.commands.setContent(prepareHtml(next,mode),{emitUpdate:false});}},[data,editor,mode]);
  useEffect(()=>{live.current=true;return()=>{live.current=false;pending.current?.abort();};},[]);
  useEffect(()=>{if(!fullscreen)return;const key=e=>{if(e.key==='Escape'&&!document.querySelector('.lb-editor-dialog-overlay,.lb-fm-overlay')){e.stopPropagation();setFullscreen(false);}};document.addEventListener('keydown',key,true);return()=>document.removeEventListener('keydown',key,true);},[fullscreen]);
  uploadRef.current=async(files,selection)=>{
    const e=editorRef.current;
    if(!e||e.isDestroyed||!e.isEditable||pending.current)return;
    if(mode!=='article'||!callbacks.current.onUploadMedia){setError(t('File hanya dapat disisipkan pada editor artikel.','Files can only be inserted into the article editor.'));return;}
    if(files.length>5||files.some(file=>!mediaUploadType(file))){setError(t('Maksimal 5 file. Gunakan JPG/PNG/WebP, MP3/M4A/OGG/WAV, MP4 atau PDF sesuai batas ukuran File Manager.','Up to 5 files. Use supported File Manager file types and size limits.'));return;}
    const controller=new AbortController();pending.current=controller;setBusy(true);setError('');e.setEditable(false,false);
    const notify=callbacks.current.onUploadChange;notify?.(1);
    const original=e.state.doc,items=[],failures=[];
    try{
      for(const file of files){if(controller.signal.aborted)break;try{
        const asset=await callbacks.current.onUploadMedia(file,controller.signal);
        const url=safeRichUrl(asset?.url,{media:true});if(!url||asset.kind!==mediaUploadType(file))throw Error(t('Media tidak valid.','Invalid media.'));
        items.push(asset.kind==='image'?{type:'image',attrs:{src:url,alt:''}}:{type:'paragraph',content:[{type:'text',text:asset.name||file.name,marks:[{type:'link',attrs:{href:url}}]}]});
      }catch(err){if(!controller.signal.aborted)failures.push(`${file.name}: ${uiError(err,en,t('Unggah gagal.','Upload failed.'))}`);}}
      if(live.current&&!controller.signal.aborted&&!e.isDestroyed&&items.length){
        if(e.state.doc!==original||!e.commands.insertContentAt({from:selection.from,to:selection.to},items))failures.push(t('File telah masuk galeri, tetapi tidak bisa disisipkan pada posisi awal. Gunakan Sisipkan Media.','Files were saved to the gallery, but could not be inserted at the original position. Use Insert media.'));
      }
      if(live.current&&!controller.signal.aborted)setError(failures.join('\n'));
    }finally{pending.current=null;notify?.(-1);if(live.current){setBusy(false);if(!e.isDestroyed)e.commands.focus();}}
  };
  if(!editor)return <div role="status">{t('Memuat editor…','Loading editor…')}</div>;
  const locked=disabled||busy||Boolean(dialog);
  const btn=(label,text,action,active=false,allowed=true)=> <button type="button" key={label} title={label} aria-label={label} aria-pressed={active} disabled={locked||!allowed} onMouseDown={e=>e.preventDefault()} onClick={action}>{text}</button>;
  const chain=()=>editor.chain().focus();
  const sep=<span className="lb-tiptap-separator" aria-hidden="true"/>;
  const openDialog=(kind,initial={},range=editor.state.selection)=>{
    dialogSelection.current={from:range.from,to:range.to,doc:editor.state.doc};
    setError('');setDialog({kind,initial,theme:editorDialogTheme(rootRef.current)});
  };
  const closeDialog=()=>{dialogSelection.current=null;setDialog(null);if(!editor.isDestroyed)editor.commands.focus();};
  const selectionForApply=()=>{const sel=dialogSelection.current;if(disabled||busy||editor.isDestroyed||!sel||sel.doc!==editor.state.doc){closeDialog();setError(t('Konten berubah. Buka kembali dialog dan coba lagi.','Content changed. Reopen the dialog and try again.'));return null;}return sel;};
  const openFormula=()=>openDialog('formula',editor.isActive('lokerMath')?editor.getAttributes('lokerMath'):{latex:'',display:false});
  const applyFormula=attrs=>{const sel=selectionForApply();if(!sel)return;let count=0;editor.state.doc.descendants(n=>{if(n.type.name==='lokerMath')count++;});if(count>=MAX_FORMULAS&&!editor.isActive('lokerMath')){closeDialog();setError(t('Maksimal 100 rumus per artikel.','Maximum 100 equations per article.'));return;}if(!editor.commands.insertContentAt({from:sel.from,to:sel.to},{type:'lokerMath',attrs})){closeDialog();setError(t('Rumus gagal disisipkan.','Could not insert equation.'));return;}closeDialog();setError('');};
  const applyTable=options=>{const sel=selectionForApply(),valid=normalizeTableOptions(options);if(!sel||!valid)return;const ok=editor.chain().setTextSelection({from:sel.from,to:sel.to}).insertTable(valid).run();if(!ok){closeDialog();setError(t('Tabel gagal disisipkan pada posisi ini.','Could not insert table at this position.'));return;}closeDialog();setError('');};
  const openLink=()=>{
    const {selection,doc,schema}=editor.state;
    let from=selection.from,to=selection.to,existing=false;
    const current=editor.getAttributes('link');
    if(current.href){const range=getMarkRange(selection.$from,schema.marks.link,current);if(range&&to<=range.to&&from>=range.from){({from,to}=range);existing=true;}}
    const text=doc.textBetween(from,to,'\n');
    let canEditText=doc.resolve(from).sameParent(doc.resolve(to));
    doc.nodesBetween(from,to,n=>{if(n.isInline&&!n.isText)canEditText=false;});
    openDialog('link',{...(existing?current:{}),text,existing,canEditText},{from,to});
  };
  const applyLink=({attrs,text})=>{
    const sel=selectionForApply(),valid=normalizeLinkAttributes(attrs);if(!sel||!valid)return;
    let ok;
    if(sel.from===sel.to||dialog.initial.canEditText&&text!==dialog.initial.text){
      const $start=editor.state.doc.resolve(sel.from);
      const sourceMarks=sel.from===sel.to?(editor.state.storedMarks||$start.marks()):($start.nodeAfter?.marks||$start.marks());
      const marks=sourceMarks.filter(m=>m.type.name!=='link').map(m=>m.toJSON());
      ok=editor.commands.insertContentAt({from:sel.from,to:sel.to},{type:'text',text,marks:[...marks,{type:'link',attrs:valid}]});
    }else ok=editor.chain().setTextSelection({from:sel.from,to:sel.to}).setMark('link',valid).run();
    if(!ok){closeDialog();setError(t('Tautan gagal diterapkan.','Could not apply link.'));return;}
    closeDialog();setError('');
  };
  const removeLink=()=>{const sel=selectionForApply();if(!sel)return;editor.chain().setTextSelection({from:sel.from,to:sel.to}).unsetLink().run();closeDialog();};
  const inTable=editor.isActive('table');
  return <div ref={rootRef} className={`lb-tiptap lb-tiptap-${mode}${fullscreen?' lb-tiptap-fullscreen':''}`}>
    {mode==='article'&&/<(?:figure|oembed|iframe|figcaption)\b/i.test(data)&&<p className="lb-tiptap-message" role="note">{t('Periksa gambar, keterangan, tabel, dan tautan media sebelum menyimpan perubahan.','Review images, captions, tables and media links before saving changes.')}</p>}
    <div className="lb-tiptap-toolbar" role="group" aria-label={t('Format teks','Text formatting')}>
      <select aria-label={t('Gaya paragraf','Paragraph style')} disabled={locked} value={[1,2,3,4,5,6].find(n=>editor.isActive('heading',{level:n}))||0} onChange={e=>{const level=Number(e.target.value);if(level)chain().setHeading({level}).run();else chain().setParagraph().run();}}><option value="0">{t('Paragraf','Paragraph')}</option>{[1,2,3,4,5,6].map(n=><option value={n} key={n}>Heading {n}</option>)}</select>
      {btn(t('Tebal','Bold'),<Bold size={17}/>,()=>chain().toggleBold().run(),editor.isActive('bold'))}
      {btn(t('Miring','Italic'),<Italic size={17}/>,()=>chain().toggleItalic().run(),editor.isActive('italic'))}
      {btn(t('Garis bawah','Underline'),<Underline size={17}/>,()=>chain().toggleUnderline().run(),editor.isActive('underline'))}
      {btn(t('Coret','Strike'),<Strikethrough size={17}/>,()=>chain().toggleStrike().run(),editor.isActive('strike'))}
      {sep}{btn(t('Daftar bullet','Bullet list'),<List size={17}/>,()=>chain().toggleBulletList().run(),editor.isActive('bulletList'))}
      {btn(t('Daftar nomor','Numbered list'),<ListOrdered size={17}/>,()=>chain().toggleOrderedList().run(),editor.isActive('orderedList'))}
      {btn(t('Kurangi indentasi daftar','Outdent list'),<IndentDecrease size={17}/>,()=>chain().liftListItem('listItem').run(),false,editor.can().liftListItem('listItem'))}
      {btn(t('Tambah indentasi daftar','Indent list'),<IndentIncrease size={17}/>,()=>chain().sinkListItem('listItem').run(),false,editor.can().sinkListItem('listItem'))}
      {btn(t('Kutipan','Quote'),<Quote size={17}/>,()=>chain().toggleBlockquote().run(),editor.isActive('blockquote'))}
      {mode!=='job'&&<>{sep}{btn(t('Tautan','Link'),<Link2 size={17}/>,openLink,editor.isActive('link'))}{btn(t('Hapus tautan','Unlink'),<Unlink size={17}/>,()=>chain().extendMarkRange('link').unsetLink().run(),false,editor.isActive('link'))}
      {btn(t('Sisipkan tabel','Insert table'),<Table size={17}/>,()=>openDialog('table'),false,!inTable)}
      {inTable&&<select aria-label={t('Kelola tabel','Manage table')} value="" disabled={locked} onChange={e=>{if(e.target.value)chain()[e.target.value]().run();}}><option value="">{t('Kelola tabel','Manage table')}</option>{[['addRowBefore','+ ↑'],['addRowAfter','+ ↓'],['deleteRow',t('Hapus baris','Delete row')],['addColumnBefore','+ ←'],['addColumnAfter','+ →'],['deleteColumn',t('Hapus kolom','Delete column')],['mergeCells',t('Gabung sel','Merge cells')],['splitCell',t('Pisah sel','Split cell')],['deleteTable',t('Hapus tabel','Delete table')]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>}</>}
      {mode==='article'&&<>{sep}{[['left',AlignLeft,'Rata kiri','Align left'],['center',AlignCenter,'Rata tengah','Align center'],['right',AlignRight,'Rata kanan','Align right'],['justify',AlignJustify,'Rata penuh','Justify']].map(([v,Icon,a,b])=>btn(t(a,b),<Icon size={17}/>,()=>chain().setTextAlign(v).run(),editor.isActive({textAlign:v}))) }
      <label className="lb-tiptap-color" title={t('Warna teks','Text color')}><Palette size={17}/><input type="color" aria-label={t('Warna teks','Text color')} disabled={locked} value={/^#[\da-f]{6}$/i.test(editor.getAttributes('textStyle').color||'')?editor.getAttributes('textStyle').color:'#111827'} onChange={e=>chain().setColor(e.target.value).run()}/></label>
      {btn(t('Subskrip','Subscript'),<Subscript size={17}/>,()=>chain().toggleMark('subscript').run(),editor.isActive('subscript'))}{btn(t('Superskrip','Superscript'),<Superscript size={17}/>,()=>chain().toggleMark('superscript').run(),editor.isActive('superscript'))}
      {sep}{onBrowseMedia&&btn(t('Sisipkan Media','Insert media'),<><FolderOpen size={17}/><span className="lb-toolbar-label">{t('Media','Media')}</span></>,onBrowseMedia)}
      {btn(t('Sisipkan / edit rumus matematika','Insert / edit equation'),<Sigma size={17}/>,openFormula,editor.isActive('lokerMath'))}
      {editor.isActive('image')&&<>{btn(t('Teks alternatif gambar','Image alt text'),<ImageIcon size={17}/>,async ()=>{const alt=(await promptDialog(t('Teks alternatif','Alternative text'),editor.getAttributes('image').alt||''));if(alt!==null)chain().updateAttributes('image',{alt}).run();})}<select aria-label={t('Lebar gambar','Image width')} disabled={locked} value={String(editor.getAttributes('image').width||'')} onChange={e=>chain().updateAttributes('image',{width:e.target.value?Number(e.target.value):null,height:null}).run()}><option value="">{t('Ukuran asli','Original size')}</option>{[320,480,640,800,1080,1600].map(n=><option key={n} value={n}>{n} px</option>)}</select></>}</>}
      {mode!=='job'&&<select aria-label={t('Arah teks','Text direction')} title={t('Arah teks','Text direction')} disabled={locked} value={editor.state.selection.$from.parent.attrs.dir||editor.state.selection.$from.parent.attrs.textDirection||'auto'} onChange={e=>chain().setTextDirection(e.target.value).run()}><option value="auto">↔ Auto</option><option value="ltr">LTR →</option><option value="rtl">← RTL</option></select>}{sep}
      {btn(t('Hapus format','Clear formatting'),<Eraser size={17}/>,()=>chain().unsetAllMarks().clearNodes().run())}
      {btn(t('Urungkan','Undo'),<Undo2 size={17}/>,()=>chain().undo().run(),false,editor.can().undo())}
      {btn(t('Ulangi','Redo'),<Redo2 size={17}/>,()=>chain().redo().run(),false,editor.can().redo())}
      {btn((fullscreen||articleFullscreen)?t('Keluar layar penuh','Exit full screen'):t('Layar penuh','Full screen'),(fullscreen||articleFullscreen)?<Minimize2 size={17}/>:<Maximize2 size={17}/>,()=>onToggleFullscreen?onToggleFullscreen():setFullscreen(v=>!v),fullscreen||articleFullscreen)}
    </div>
    {dialog?.kind==='formula'&&<LokerFormulaPanel initial={dialog.initial} language={language} theme={dialog.theme} onClose={closeDialog} onApply={applyFormula}/>}
    {dialog?.kind==='table'&&<LokerTableDialog language={language} theme={dialog.theme} onClose={closeDialog} onApply={applyTable}/>}
    {dialog?.kind==='link'&&<LokerLinkDialog initial={dialog.initial} language={language} theme={dialog.theme} onClose={closeDialog} onApply={applyLink} onRemove={removeLink}/>}
    {busy&&<p className="lb-tiptap-message" role="status">{t('Mengunggah media…','Uploading media…')}</p>}
    {error&&<p className="lb-tiptap-message lb-tiptap-error" role="alert">{error}</p>}
    <EditorContent editor={editor} className="lb-tiptap-content"/>
    <div className="lb-tiptap-footer"><span>{editor.getText().trim().split(/\s+/u).filter(Boolean).length} {t('kata','words')} · {editor.getText().length} {t('karakter','characters')}</span>{mode==='job'?<span className={editor.getHTML().length>12000?'lb-tiptap-error':''}>{editor.getHTML().length.toLocaleString(en?'en-US':'id-ID')} / 12.000 HTML</span>:mode==='article'?<span>{t('Tempel teks atau tarik file ke editor','Paste text or drop files into the editor')}</span>:null}</div>
  </div>;
}
