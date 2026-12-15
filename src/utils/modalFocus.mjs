// Shared DOM focus rules for dialogs and drawers.
const selector='a[href],button,input:not([type="hidden"]),select,textarea,[tabindex],[contenteditable="true"],summary';
export function isVisibleFocusTarget(node){
 if(!node?.isConnected||typeof node.focus!=='function'||node.matches(':disabled')||node.closest('[hidden],[inert],[aria-hidden="true"]')||!node.getClientRects().length)return false;
 const style=node.ownerDocument.defaultView.getComputedStyle(node);
 return style.visibility!=='hidden'&&style.visibility!=='collapse';
}
export function dialogTabStops(root){
 const candidates=Array.from(root.querySelectorAll(selector)).filter(n=>n.tabIndex>=0&&isVisibleFocusTarget(n));
 // Radio groups have one sequential keyboard stop, normally the selected radio.
 const radios=candidates.filter(n=>n.matches('input[type="radio"]')&&n.name);
 const filtered=candidates.filter(n=>{
  if(!radios.includes(n))return true;
  const group=radios.filter(r=>r.name===n.name&&r.form===n.form&&r.getRootNode()===n.getRootNode());
  return n===(group.find(r=>r.checked)||group[0]);
 });
 return filtered.sort((a,b)=>(a.tabIndex||Infinity)-(b.tabIndex||Infinity));
}
export function tabWrapTarget(stops,active,backward,dialog){
 if(!stops.length)return dialog;
 const index=stops.indexOf(active);
 if(index<0)return backward?stops.at(-1):stops[0];
 if(backward&&index===0)return stops.at(-1);
 if(!backward&&index===stops.length-1)return stops[0];
 return null;
}

// Shared body-portal dialogs only; leave drawer-specific inert management untouched.
const isolatedRoots=new WeakMap();
export function isolateModalRoot(root){
 if(!root||!('inert' in root))return ()=>{};
 let entry=isolatedRoots.get(root);if(!entry){entry={count:0,previous:root.inert};isolatedRoots.set(root,entry);}
 entry.count++;root.inert=true;let active=true;
 return ()=>{if(!active)return;active=false;if(--entry.count===0){root.inert=entry.previous;isolatedRoots.delete(root);}};
}
