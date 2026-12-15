import {createPortal} from 'react-dom';
import {X} from 'lucide-react';
import {useEffect,useState} from 'react';
import {useModalA11y} from '../utils/accessibility';
import {jobLabel} from '../utils/lokerMarketing.mjs';
import {education} from '../utils/lokerDiscovery';
import {readPublicCatalog} from '../api/publicRead';
import {removeCriterion} from '../utils/publicJourney.mjs';

export function FilterPanel({children,en,close}){
 const [mobile,setMobile]=useState(()=>matchMedia('(max-width: 850px)').matches);
 useEffect(()=>{
  const query=matchMedia('(max-width: 850px)');
  const update=()=>setMobile(query.matches);
  query.addEventListener('change',update);
  return ()=>query.removeEventListener('change',update);
 },[]);
 const ref=useModalA11y(mobile,close);
 if(!mobile)return <div id="lb-advanced-filters" className="lb-advanced-filters">{children}</div>;
 return createPortal(<div className="hk-filter-shade" onClick={event=>{if(event.target===event.currentTarget)close()}}>
 <section className="hk-filter-sheet lb-form" ref={ref} role="dialog" aria-modal="true" id="lb-advanced-filters" aria-labelledby="hk-filter-title" tabIndex={-1}>
 <header><h2 id="hk-filter-title">{en?'Filter jobs':'Filter lowongan'}</h2>
 <button type="button" aria-label={en?'Close filters':'Tutup filter'} onClick={close}><X size={21}/></button></header>
 {children}</section></div>,document.body);
}
export function AppliedFilters({params,setParams,en,keysList}){
 const [names,setNames]=useState({});
 useEffect(()=>{
  const ctrl=new AbortController();
  const requests={categoryId:'categories',provinceCode:'provinces',regencyCode:'regencies?provinceCode='+encodeURIComponent(params.get('provinceCode')||''),districtCode:'districts?regencyCode='+encodeURIComponent(params.get('regencyCode')||'')};
  setNames({});
  for(const [key,path] of Object.entries(requests)){
   const value=params.get(key);
   if(value)readPublicCatalog('/loker/master/'+path,{signal:ctrl.signal}).then(({data})=>{
    const row=data.find(r=>String(key==='categoryId'?r.id:r.code)===value);
    if(row&&!ctrl.signal.aborted)setNames(old=>({...old,[key]:en&&row.nameEn||row.name}));
   }).catch(()=>{ /* Generic filter labels remain available offline. */ });
  }
  return ()=>ctrl.abort();
 },[params,en]);
 const labels={categoryId:en?'Category':'Kategori',provinceCode:en?'Province':'Provinsi',regencyCode:en?'City':'Kota',districtCode:en?'District':'Kecamatan'};
 function label(key,value){
  if(key==='educationLevel')return education[value]?.[en?1:0]||value;
  if(key==='salaryFloor'&&Number.isFinite(+value))return 'Rp'+Number(value).toLocaleString('id-ID')+'+';
  if(['employmentType','workMode'].includes(key))return jobLabel(value,en);
  return names[key]||labels[key]||value.replaceAll('-',' ');
 }
 const active=keysList.filter(key=>params.get(key));
 if(!active.length)return null;
 return <div className="hk-applied" role="group" aria-label={en?'Active filters':'Filter aktif'}>
 {active.map(key=>{
 const text=label(key,params.get(key));
 return <button type="button" key={key} aria-label={(en?'Remove filter: ':'Hapus filter ')+text} onClick={()=>setParams(removeCriterion(params,key))}>
 {text}<X size={15} aria-hidden="true"/></button>
 })}</div>;
}
