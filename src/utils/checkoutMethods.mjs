// Only backend-provided options are eligible. Catalog order is presentation only.
export function groupCheckoutMethods(options,categories,otherCategory){
 const available=Array.isArray(options)?options.filter(o=>typeof o?.method==='string'&&o.method&&typeof o.label==='string'&&o.label):[];
 const seen=new Set();
 const groups=categories.map(category=>({category,options:category.methods.flatMap(code=>{
  const item=available.find(o=>o.method===code);
  if(!item||seen.has(code))return [];
  seen.add(code);return [item];
 })})).filter(g=>g.options.length);
 const other=available.filter(o=>{if(seen.has(o.method))return false;seen.add(o.method);return true});
 if(other.length)groups.push({category:otherCategory,options:other});
 return groups;
}
export function resolveCheckoutMethod(previous,options){
 if(options.some(o=>o.method===previous))return previous;
 return options.length===1?options[0].method:'';
}
