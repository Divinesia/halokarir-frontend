import {useLayoutEffect,useRef} from 'react';
import {hasJobPosition} from './jobReturn';
import {useLocation} from 'react-router-dom';
import {resetPageScroll} from '../utils/pageScroll';
// Reset new pages and numbered-page navigation, but keep filter-only changes
// and anchor links in place. Includes Back/Forward navigation.
export default function RouteScrollReset(){
 const {pathname,search,hash,state,key}=useLocation();
 const page=new URLSearchParams(search).get('page')||'1';
 const tab=new URLSearchParams(search).get('tab')||'';
 const route=JSON.stringify([pathname,page,tab,state?.adminTab||'']),previous=useRef(null);
 useLayoutEffect(()=>{
  const changed=previous.current!==route;previous.current=route;
  if(!changed||hash||(key&&hasJobPosition(key))||(state?.restoreList&&hasJobPosition(state.restoreList)))return;
  resetPageScroll();const frame=requestAnimationFrame(resetPageScroll);
  return()=>cancelAnimationFrame(frame);
 },[route,hash,key,state]);return null;
}
