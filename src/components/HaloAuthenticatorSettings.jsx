import {confirmDialog} from '../utils/haloAlertsV16d';
import {useEffect,useState} from 'react';
import api,{getApiErrorMessage} from '../api/axios';

// The matrix is produced locally by our authenticated API. No external QR requests.
function EnrollmentQr({matrix,label}) {
 const n=Array.isArray(matrix)?matrix.length:0;
 if(n<21||n>177||!matrix.every(row=>typeof row==='string'&&row.length===n&&/^[01]+$/.test(row)))return null;
 const path=matrix.map((row,y)=>Array.from(row,(v,x)=>v==='1'?`M${x+4} ${y+4}h1v1h-1z`:'').join('')).join('');
 return <svg role="img" aria-label={label} viewBox={`0 0 ${n+8} ${n+8}`} shapeRendering="crispEdges" style={{display:'block',width:'min(100%, 280px)',height:'auto',margin:'12px auto',background:'#fff',border:'1px solid #d1d5db',borderRadius:8}}><rect width={n+8} height={n+8} fill="#fff"/><path d={path} fill="#000"/></svg>;
}
export default function HaloAuthenticatorSettings({en,endSession}){
 const t=(id,eng)=>en?eng:id;
 const [state,setState]=useState(null),[pending,setPending]=useState(null),[codes,setCodes]=useState(null),[password,setPassword]=useState(''),[emailCode,setEmailCode]=useState(''),[factor,setFactor]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[ack,setAck]=useState(false),[manual,setManual]=useState(false),[copied,setCopied]=useState(false),[editing,setEditing]=useState(false);
 useEffect(()=>{let live=true;api.get('/auth/totp').then(r=>{if(live)setState(r.data)}).catch(e=>{if(live)setError(getApiErrorMessage(e))});return()=>{live=false}},[]);
 async function action(e){e.preventDefault();if(busy||!state)return;setBusy(true);setError('');try{
  if(state.enabled){if(!(await confirmDialog(t('Nonaktifkan Authenticator dan akhiri seluruh sesi?','Disable Authenticator and end all sessions?'))))return;await api.post('/auth/totp/disable',{password,code:factor.trim()});setPassword('');setFactor('');endSession();}
  else if(!pending){const r=await api.post('/auth/totp/start',{password});setPending(r.data);setManual(!r.data.qrMatrix);setCopied(false);setPassword('');}
  else{const r=await api.post('/auth/totp/confirm',{emailCode,code:factor.trim()});setCodes(r.data.recoveryCodes);setPending(null);setEmailCode('');setFactor('');}
 }catch(e){setError(getApiErrorMessage(e));}finally{setBusy(false)}}
 async function regenerate(){if(busy||!password||!/^\d{6}$/.test(factor.trim())){setError(t('Masukkan kata sandi dan kode Authenticator 6 digit.','Enter your password and a 6-digit authenticator code.'));return;}if(!(await confirmDialog(t('Buat kode pemulihan baru? Semua kode lama dan sesi akan dicabut.','Generate new recovery codes? Old codes and sessions will be revoked.'))))return;setBusy(true);setError('');try{const r=await api.post('/auth/totp/regenerate',{password,code:factor.trim()});setCodes(r.data.recoveryCodes);setCopied(false);setAck(false);setPassword('');setFactor('')}catch(e){setError(getApiErrorMessage(e))}finally{setBusy(false)}}
 async function copyCodes(){try{await navigator.clipboard.writeText(codes.join('\n'));setCopied(true)}catch{setError(t('Salin kode secara manual.','Copy codes manually.'))}}
 function downloadCodes(){const url=URL.createObjectURL(new Blob([codes.join('\n')+'\n'],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='HaloKarir-recovery-codes.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 async function copyKey(){try{await navigator.clipboard.writeText(pending.secret);setCopied(true)}catch{setCopied(false);setError(t('Salin kunci secara manual.','Copy the key manually.'))}}
 return <section className="lb-panel lb-form lb-account-form hk-authenticator-card">
  <h2>{t('Verifikasi dua langkah (Authenticator)','Two-step verification (Authenticator)')}</h2>
  <p className="lb-muted">{t('Pilih cara verifikasi saat masuk. Gunakan aplikasi seperti Google Authenticator untuk menggantikan kode OTP email. Verifikasi email tetap diperlukan saat aktivasi.','Choose how to verify sign-in. Use an app such as Google Authenticator instead of email OTP. Email verification is required during setup.')}</p>
  {error&&<p className="lb-error" role="alert">{error}</p>}
  {codes?<>
   <h3>{t('Simpan kode pemulihan','Save recovery codes')}</h3>
   <p>{t('Kode hanya ditampilkan sekali. Gunakan satu kode bersama kata sandi jika perangkat Authenticator tidak tersedia. Simpan secara privat dan jangan bagikan. Seluruh sesi telah diakhiri.','Shown once. Use one recovery code with your password if your authenticator is unavailable. Store privately and never share. All sessions have been revoked.')}</p>
   <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',userSelect:'all'}}>{codes.join('\n')}</pre><div className="lb-row"><button type="button" className="lb-button lb-outline" onClick={copyCodes}>{copied?t('Tersalin','Copied'):t('Salin kode','Copy codes')}</button><button type="button" className="lb-button lb-outline" onClick={downloadCodes}>{t('Unduh kode','Download codes')}</button></div>
   <label><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/> {t('Saya sudah menyimpan kode pemulihan.','I have saved the recovery codes.')}</label>
   <button className="lb-button" disabled={!ack} onClick={()=>{setCodes(null);endSession()}}>{t('Masuk kembali','Sign in again')}</button>
  </>:!state?<p role="status">{error?'':t('Memeriksa pengaturan keamanan…','Checking security settings…')}</p>:<>
   <div className="hk-auth-method"><strong>{state.enabled?t('Metode masuk: aplikasi Authenticator','Sign-in method: authenticator app'):t('Metode masuk: kode OTP email','Sign-in method: email OTP')}</strong><small>{state.enabled?t('Authenticator aktif. Kode pemulihan tersisa: ','Authenticator enabled. Recovery codes remaining: ')+state.recoveryRemaining:t('Authenticator belum diaktifkan. Anda tetap masuk dengan kata sandi dan kode email.','Authenticator is not enabled. You still sign in with your password and email code.')}</small></div>
   {!state.configured?<p>{t('Layanan belum dikonfigurasi oleh administrator. Jika Authenticator sudah aktif, hubungi dukungan.','Service is not configured. If Authenticator is enabled, contact support.')}</p>:!editing&&!pending?<button type="button" className="lb-button lb-outline" onClick={()=>setEditing(true)}>{state.enabled?t('Kelola Authenticator','Manage authenticator'):t('Aktifkan Authenticator','Enable authenticator')}</button>:<form className="lb-form" onSubmit={action}>
    {!pending&&<label>{t('Kata sandi saat ini','Current password')}<input type="password" required autoComplete="current-password" placeholder={t('Masukkan kata sandi saat ini','Enter current password')} value={password} onChange={e=>setPassword(e.target.value)}/></label>}
    {pending&&<>
     <div className="lb-panel" style={{minWidth:0,padding:16}}>
      <h3>{t('1. Tambahkan akun pada aplikasi Authenticator','1. Add your account to an authenticator app')}</h3>
      <p>{t('Buka Google Authenticator atau aplikasi TOTP lain. Tekan +, pilih Pindai kode QR, lalu pindai kode di bawah.','Open Google Authenticator or another TOTP app. Tap +, choose Scan a QR code and scan the code below.')}</p>
      <EnrollmentQr matrix={pending.qrMatrix} label={t('QR aktivasi Authenticator pribadi','Private authenticator setup QR code')}/>
      <p className="lb-muted" style={{overflowWrap:'anywhere'}}>{pending.issuer} · {pending.account}</p>
      <button type="button" className="lb-button lb-outline" onClick={()=>{setManual(v=>!v);setCopied(false)}}>{manual?t('Sembunyikan kunci manual','Hide manual key'):t('Tidak bisa memindai? Gunakan kunci manual','Cannot scan? Use a setup key')}</button>
      {manual&&<div style={{marginTop:12}}><p>{t('Pilih Masukkan kunci penyiapan (Enter a setup key), masukkan nama akun, pilih Berbasis waktu (Time based), lalu gunakan kunci berikut.','Choose Enter a setup key, enter the account name, choose Time based, and use this key.')}</p><code style={{overflowWrap:'anywhere',userSelect:'all',display:'block',margin:'8px 0'}}>{pending.secret}</code><button type="button" className="lb-button lb-outline" onClick={copyKey}>{copied?t('Tersalin','Copied'):t('Salin kunci','Copy setup key')}</button></div>}
      <p className="lb-muted">{t('Jangan bagikan QR atau kunci. Selesaikan dalam 5 menit.','Do not share the QR or key. Finish setup within 5 minutes.')}</p>
     </div>
     <h3>{t('2. Verifikasi aktivasi','2. Verify setup')}</h3>
     <label>{t('Kode verifikasi email (khusus aktivasi)','Email verification code (setup only)')}<input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" placeholder={t('6 digit kode email','6-digit email code')} required value={emailCode} onChange={e=>setEmailCode(e.target.value.replace(/\D/g,''))}/></label>
    </>}
    {(pending||state.enabled)&&<label>{state.enabled?t('Kode Authenticator atau pemulihan','Authenticator or recovery code'):t('Kode 6 digit dari aplikasi Authenticator','6-digit code from the authenticator app')}<input required inputMode={state.enabled?'text':'numeric'} autoComplete="off" spellCheck={false} placeholder={state.enabled?t('Kode 6 digit atau kode pemulihan','6-digit or recovery code'):t('6 digit kode aplikasi','6-digit app code')} maxLength={state.enabled?24:6} pattern={state.enabled?'(?:[0-9]{6}|[A-Fa-f0-9]{24})':'[0-9]{6}'} value={factor} onChange={e=>setFactor(state.enabled?e.target.value:e.target.value.replace(/\D/g,''))}/></label>}
    <button type="submit" className="lb-button" disabled={busy}>{busy?t('Memproses…','Processing…'):state.enabled?t('Nonaktifkan Authenticator','Disable Authenticator'):pending?t('Verifikasi dan aktifkan','Verify and enable'):t('Mulai aktivasi','Start setup')}</button>
    {state.enabled&&<button type="button" className="lb-button lb-outline" disabled={busy} onClick={regenerate}>{t('Buat ulang kode pemulihan','Regenerate recovery codes')}</button>}
    {pending&&<button type="button" className="lb-button lb-outline" disabled={busy} onClick={()=>{setPending(null);setEmailCode('');setFactor('');setError('')}}>{t('Mulai ulang','Start over')}</button>}
    {!pending&&<button type="button" className="lb-button lb-outline" disabled={busy} onClick={()=>{setEditing(false);setPassword('');setFactor('');setError('')}}>{t('Batal','Cancel')}</button>}
   </form>}
  </>}
 </section>
}
