export function isPremiumActive(job,field,now=Date.now()){
 return !!job?.expiresAt&&Date.parse(job.expiresAt)>now&&!!job[field]&&Date.parse(job[field])>now&&job.active!==false;
}
