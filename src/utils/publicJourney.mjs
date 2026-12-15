export function jobsDestination(keyword,city) {
  const params=new URLSearchParams();
  if(keyword.trim())params.set('q',keyword.trim().slice(0,100));
  if(city)params.set('city',city);
  return '/lowongan-kerja'+(params.size?'?'+params:'');
}
export function vacancyDate(value,en=false){
 const date=new Date(value);
 if(!value||!Number.isFinite(+date))return '';
 return date.toLocaleDateString(en?'en-GB':'id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Jakarta'});
}
export function removeCriterion(params,key){
 const next=new URLSearchParams(params);
 next.delete(key);next.delete('page');
 const children={provinceCode:['regencyCode','districtCode'],regencyCode:['districtCode'],province:['city','district'],city:['district']};
 for(const part of children[key]||[])next.delete(part);
 return next;
}
