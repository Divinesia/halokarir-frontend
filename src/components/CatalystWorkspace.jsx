import '../styles/EmployerV40.css';
import '../styles/PersonalExperience.css';
import {useEffect,useRef} from 'react';
import {useLocation} from 'react-router-dom';
import {useModalA11y} from '../utils/accessibility';

// Adaptation of Catalyst SidebarSection / SidebarHeading for React Router and
// Tailwind 3. Keep the existing links and permission checks owned by each caller.
export function CatalystNavSection({title,children}) {
  return <section className="hk-cat-nav-section" aria-label={title}>
    <h3 className="hk-cat-nav-heading">{title}</h3>
    <div className="hk-cat-nav-items">{children}</div>
  </section>;
}

// Reuse the application's stack-aware modal focus/scroll handling, so nested
// profile dialogs can coexist with the drawer. Do not mount a second sidebar.
export function useCatalystDrawer(open,setOpen) {
  const sidebarRef=useModalA11y(open,()=>setOpen(false));
  const triggerRef=useRef(null),mainRef=useRef(null);
  const {key}=useLocation(),previousKey=useRef(key);
  useEffect(()=>{if(previousKey.current!==key){previousKey.current=key;setOpen(false);}},[key,setOpen]);
  useEffect(()=>{
    if(!open)return;
    const media=window.matchMedia('(max-width: 900px)');
    if(!media.matches){setOpen(false);return;}
    const main=mainRef.current;
    if(!main)return;
    const wasInert=main.inert;
    main.inert=true;
    function resize(e){if(!e.matches)setOpen(false);}
    media.addEventListener('change',resize);
    return()=>{media.removeEventListener('change',resize);main.inert=wasInert;};
  },[open,setOpen]);
  return {sidebarRef,triggerRef,mainRef};
}

export function WorkspaceSkipLink({en,targetId}){
 return <button type="button" className="hk-workspace-skip" onClick={()=>{const target=document.getElementById(targetId);target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest',behavior:'instant'});}}>{en?'Skip to main content':'Lewati ke konten utama'}</button>;
}
