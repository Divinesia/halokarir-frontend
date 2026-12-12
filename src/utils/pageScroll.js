// Only page-level scrolling; dialogs and independent table scrollers are left alone.
export function resetPageScroll(){
 if(typeof window==='undefined')return;
 window.scrollTo({top:0,left:0,behavior:'instant'});
 for(const node of document.querySelectorAll('.lb-workspace-main,.lb-workspace-content,.hk-cat-main,.hk-cat-content,[data-pm-page]')){
  if(node.scrollHeight>node.clientHeight&&/auto|scroll/.test(getComputedStyle(node).overflowY))node.scrollTo({top:0,left:0,behavior:'instant'});
 }
}
export function schedulePageScroll(){resetPageScroll();requestAnimationFrame(resetPageScroll);}
