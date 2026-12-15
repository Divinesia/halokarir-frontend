// One backend result set for counts, cards, and pagination. Home has its own featured section.
export function jobResults(params) {
 const main=new URLSearchParams(params);main.delete('regular');
 return {main:'/loker/jobs?'+main,extra:null};
}
export function jobTotal(main){return main?Number(main.total):null;}
export function listUrl(value) {
  return typeof value === 'string' && /^\/(?:en\/)?lowongan-kerja\/?(?:\?[^#]*)?$/.test(value)
    ? value
    : '/lowongan-kerja';
}
