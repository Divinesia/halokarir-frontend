import {useEffect,useState} from 'react';
import api from '../api/axios';
// Count only. No receipt contents or payer information; never trigger gateway polling.
export function usePendingProofsV16d(enabled,ownerId,routeKey){
 const [result,setResult]=useState(null);
 useEffect(()=>{setResult(null);if(!enabled||!ownerId)return;let live=true,running=false;const controller=new AbortController();
 const tick=async()=>{if(!live||running||document.visibilityState!=='visible')return;running=true;try{const {data}=await api.get('/admin/loker/publication/pending-proofs',{signal:controller.signal});if(live)setResult(Number.isSafeInteger(data?.total)&&data.total>=0?{ownerId,total:data.total}:null);}catch(e){if(live)setResult(null);}finally{running=false;}};
 void tick();const timer=setInterval(tick,30000);document.addEventListener('visibilitychange',tick);return()=>{live=false;controller.abort();clearInterval(timer);document.removeEventListener('visibilitychange',tick)};
 },[enabled,ownerId,routeKey]);return enabled&&result?.ownerId===ownerId?result.total:null;
}
