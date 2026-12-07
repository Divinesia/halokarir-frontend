import {useEffect,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import api from '../api/axios';
import {useAuthStore} from '../store/authStore';
import {SSO_KEY,safeReturn} from '../utils/haloSso.mjs';
import {callbackPayload} from '../satellite/session.mjs';
import {universalAccountDocument} from '../utils/haloUniversalPublic.mjs';
import {portalReturn} from '../utils/haloUniversalAccount.mjs';
import {useAppStore} from '../store/appStore';
import {queueVerifiedSignup} from '../utils/marketingTracking';
let exchangePromise;
// Capture and remove the one-time code before any application analytics runs.
const initialCallback=location.pathname==='/auth/sso/callback'?location.search:'';
if(initialCallback)history.replaceState(history.state,'',location.pathname);
function exchange(){
 if(exchangePromise)return exchangePromise;
 exchangePromise=(async()=>{const params=new URLSearchParams(initialCallback||location.search);const code=params.get('code'),state=params.get('state');let pending;try{pending=JSON.parse(sessionStorage.getItem(SSO_KEY)||'null');sessionStorage.removeItem(SSO_KEY);}catch{}history.replaceState(null,'',location.pathname);if(!pending||pending.expires<Date.now()||pending.state!==state||!code||pending.redirect_uri!==location.origin+'/auth/sso/callback')throw Error('Invalid SSO callback');const payload=callbackPayload(initialCallback||location.search,pending,location.origin);const {data}=await api.post('/auth/sso/exchange',payload,{skipAuthRefresh:true});if(!data?.token||!data?.user)throw Error('Invalid session');useAuthStore.getState().login(data.user,data.token);queueVerifiedSignup(data.signupEventId);return universalAccountDocument()?portalReturn(pending.returnTo,true,true):data.user.role==='ADMIN'?'/admin':safeReturn(pending.returnTo);})();return exchangePromise;
}
export default function HaloSsoCallback(){const [failed,setFailed]=useState(false),navigate=useNavigate(),{lang,theme}=useAppStore();useEffect(()=>{let live=true;exchange().then(path=>{if(live)navigate(path,{replace:true})}).catch(()=>{if(live){if(!useAuthStore.getState().user)useAuthStore.getState().clearLocalSession('SSO_CALLBACK_FAILED');setFailed(true)}});return()=>{live=false}},[navigate]);return <main className="lb-auth-page" data-auth-theme={theme}><section style={{maxWidth:440,margin:'12vh auto',padding:24,textAlign:'center'}}><h1 className="text-2xl font-bold">HaloKarir Account</h1><p role="status" className="my-4">{failed?(lang==='en'?'Sign-in could not be completed. Please try again.':'Sesi tidak dapat diselesaikan. Silakan masuk kembali.'):(lang==='en'?'Verifying your secure session…':'Memverifikasi sesi aman Anda…')}</p>{failed&&<Link className="lb-auth-primary" to="/login">{lang==='en'?'Back to sign in':'Kembali ke halaman masuk'}</Link>}</section></main>}
