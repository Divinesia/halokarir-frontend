import {useId} from 'react';
import {createPortal} from 'react-dom';
import {X} from 'lucide-react';
import {useModalA11y} from '../utils/accessibility';
import '../styles/LokerFormDialog.css';
import '../styles/HaloWebsiteManagementV191425.css';

// Body portal avoids table/sidebar clipping. Keep below the File Manager and
// other nested pickers, and let the shared modal stack handle keyboard focus.
export default function LokerFormDialog({title,description,en=false,busy=false,error='',onClose,children,wide=false,presentation="dialog"}){
 const id=useId();const close=()=>{if(!busy)onClose()};const ref=useModalA11y(true,close,{isolateRoot:true});
 return createPortal(<div className={'lb-form-dialog-overlay'+(presentation==='drawer'?' hk-letter-drawer-overlay':presentation==='portal-drawer'?' hk-web-drawer-overlay':'')} onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><section ref={ref} role="dialog" aria-modal="true" aria-labelledby={id} aria-describedby={description?`${id}-description`:undefined} tabIndex={-1} className={'lb-form-dialog'+(wide?' lb-form-dialog-wide':'')+(presentation==='checkout'?' hk-checkout-dialog':'')}><header><div><h2 id={id}>{title}</h2>{description&&<p id={`${id}-description`}>{description}</p>}</div><button type="button" disabled={busy} aria-label={en?'Close':'Tutup'} className="lb-form-dialog-close" onClick={close}><X size={20}/></button></header><div className="lb-form-dialog-body">{error&&<p className="lb-error" role="alert">{error}</p>}{children}</div></section></div>,document.body);
}
