import {useId} from 'react';
import {createPortal} from 'react-dom';
import {useModalA11y} from '../utils/accessibility';

// Portals avoid clipped overlays in sticky toolbars and fullscreen editors.
// Copy the editor's resolved theme variables because the portal lives on body.
export function editorDialogTheme(root){
  if(!root)return {};
  const style=getComputedStyle(root),vars={};
  for(const name of ['--rt-bg','--rt-tool','--rt-ink','--rt-muted','--rt-line','--rt-active','--rt-accent'])vars[name]=style.getPropertyValue(name).trim();
  return vars;
}
export default function LokerEditorDialog({title,description,language,theme,onClose,children,footer}){
  const id=useId(),ref=useModalA11y(true,onClose);
  return createPortal(<div className="lb-editor-dialog-overlay" style={theme} onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <section className="lb-editor-dialog" role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} ref={ref} onClick={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type!=='checkbox')e.preventDefault();}}>
      <header className="lb-editor-dialog-header"><div><h2 id={id}>{title}</h2>{description&&<p>{description}</p>}</div><button type="button" className="lb-editor-dialog-close" aria-label={language==='en'?'Close dialog':'Tutup dialog'} onClick={onClose}>×</button></header>
      <div className="lb-editor-dialog-body">{children}</div>
      <footer className="lb-editor-dialog-footer">{footer}</footer>
    </section>
  </div>,document.body);
}
