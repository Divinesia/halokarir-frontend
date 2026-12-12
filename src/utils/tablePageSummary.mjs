const integer=(value,fallback)=>Number.isFinite(Number(value))?Math.floor(Number(value)):fallback;
export function tablePageSummary(page,total,limit=20){
 total=Math.max(0,integer(total,0));limit=Math.max(1,integer(limit,20));
 const pages=Math.max(1,Math.ceil(total/limit));const requested=Math.max(1,integer(page,1));page=Math.min(pages,requested);
 return {page,pages,total,outOfRange:requested>pages,from:total?(page-1)*limit+1:0,to:Math.min(page*limit,total)};
}
