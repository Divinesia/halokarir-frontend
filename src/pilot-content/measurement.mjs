export const TTL=180*24*60*60*1000;
export function restricted(n){return n.globalPrivacyControl===true||['1','yes'].includes(String(n.doNotTrack||'').toLowerCase());}
export function key(c){return `halo:pilot:consent:${c.siteCode}:${c.id}:${c.version}`;}
export function readChoice(storage,c,now=Date.now()){try{const x=JSON.parse(storage.getItem(key(c)));return x&&typeof x.allow==='boolean'&&Number.isFinite(x.until)&&x.until>now&&x.until<=now+TTL?x.allow:null;}catch{return null;}}
export function saveChoice(storage,c,allow,now=Date.now()){try{storage.setItem(key(c),JSON.stringify({allow,until:now+TTL}));return true;}catch{return false;}}
export function valid(c){return !!c&&/^G-[A-Z0-9]{6,20}$/.test(c.id)&&typeof c.siteCode==='string'&&typeof c.version==='string';}
export function startMeasurement(c,w,d,n){
 if(!valid(c)||restricted(n)||w.location.protocol!=='https:'||readChoice(w.localStorage,c)!==true||w.__haloPilotTag)return false;
 w.__haloPilotTag=true;w['ga-disable-'+c.id]=false;w.dataLayer=w.dataLayer||[];const tag=function(){w.dataLayer.push(arguments);};
 tag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
 tag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
 tag('js',new Date());tag('config',c.id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,ignore_referrer:true,page_location:w.location.origin+w.location.pathname,page_referrer:''});
 tag('event','page_view',{send_to:c.id,site_code:c.siteCode,page_location:w.location.origin+w.location.pathname,page_referrer:''});
 const s=d.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(c.id);s.referrerPolicy='no-referrer';d.head.appendChild(s);return true;
}
export function stopMeasurement(c,w){w['ga-disable-'+c.id]=true; if(w.__haloPilotTag&&Array.isArray(w.dataLayer)){const tag=function(){w.dataLayer.push(arguments);};tag('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});}}
