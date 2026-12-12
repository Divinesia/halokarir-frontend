import {creditEligible} from './lokerCredits.mjs';
export function quotaNotice(grants,environment,now=Date.now()){
 const scoped=(grants||[]).filter(g=>g.availableForPortal===true&&(g.order?.environment==='manual'||!!environment&&g.order?.environment===environment));
 const active=scoped.filter(g=>creditEligible(g,environment,now));
 const remaining=active.reduce((n,g)=>n+g.remaining,0);
 const expiring=active.filter(g=>+new Date(g.expiresAt)<=now+7*86400000).reduce((n,g)=>n+g.remaining,0);
 return {remaining,expiring,low:scoped.length>0&&remaining<=2};
}
export function csvCell(v){let s=String(v??'').replace(/[\x00-\x1f\x7f]/g,' ');if(/^[\s\uFEFF]*[=+\-@]/u.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
export function revenueCsv(report){
 const columns=['Group','Label','Orders','List price (IDR)','Discount (IDR)','Recorded amount (IDR)','Recorded payment fee (IDR)','Amount excluding recorded fee (IDR)'];
 const data=[['period',report.period.start+' – '+report.period.end],['paid_fulfilled','Total',report.total],['paid_review','Original order value',report.paidReview],['reversed','Original order value; not refund amount',report.reversedOriginal],...(report.trend||[]).map(r=>['month_wib',r.key,r]),...report.sites.map(r=>['origin_portal',r.label??'Unassigned',r]),...report.kinds.map(r=>['service',r.key,r]),...report.methods.map(r=>['payment_type',r.key,r]),...(report.promos||[]).map(r=>['promo',r.key??'No promo',r])];
 if(!report.promos)data.push(['promo','Unavailable: more than 1000 groups']);
 if(report.customers)data.push(['customers','Distinct owners', {count:report.customers.distinct}],['customers','Owners with at least two paid orders in period',{count:report.customers.repeat}]);else data.push(['customers','Unavailable: more than 10000 owners']);
 return '\uFEFF'+[columns,...data.map(([group,label,r])=>[group,label,r?.count,r?.listPrice,r?.discount,r?.amount,r?.fee,r?.serviceAmount])].map(r=>r.map(csvCell).join(',')).join('\r\n')+'\r\n';
}
