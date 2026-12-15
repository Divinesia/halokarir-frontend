// Only known, non-personalized public catalog reads. No fulfilled-response cache.
export function catalogKey(path){
 if(typeof path!=='string'||path.length>2048||!/^\/loker\/(?:jobs|filters|discovery|master\/(?:provinces|regencies|districts|categories|areas))(?:\?[^#]*)?$/.test(path))return null;
 const [base,query='']=path.split(/\?(.*)/s);const params=new URLSearchParams(query);params.sort();return base+(params.size?'?'+params:'');
}
const canceled=()=>Object.assign(new Error('Request canceled'),{code:'ERR_CANCELED'});
export function makePublicRead(get,{max=32}={}){
 const pending=new Map();
 return function read(path,{signal,partition=''}={}){
  if(signal?.aborted)return Promise.reject(canceled());
  const key=catalogKey(path);if(!key)return get(path,{signal});
  const id=JSON.stringify([partition,key]);let item=pending.get(id);
  if(!item&&pending.size>=max)return get(path,{signal});
  if(!item){
   const controller=new AbortController();item={controller,users:0,promise:null,settled:false};
   const entry=item;
   entry.promise=Promise.resolve().then(()=>get(path,{signal:controller.signal})).finally(()=>{entry.settled=true;if(pending.get(id)===entry)pending.delete(id);});
   pending.set(id,item);
  }
  const entry=item;entry.users++;
  return new Promise((resolve,reject)=>{
   let done=false;
   const finish=(fn,value)=>{if(done)return;done=true;signal?.removeEventListener('abort',abort);entry.users--;fn(value);if(!entry.users&&!entry.settled)queueMicrotask(()=>{if(!entry.users&&!entry.settled){if(pending.get(id)===entry)pending.delete(id);entry.controller.abort();}});};
   const abort=()=>finish(reject,canceled());
   signal?.addEventListener('abort',abort,{once:true});
   entry.promise.then(value=>finish(resolve,value),error=>finish(reject,error));
   if(signal?.aborted)abort();
  });
 };
}
