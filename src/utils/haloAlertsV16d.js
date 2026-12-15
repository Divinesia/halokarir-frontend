import '../styles/HaloAlertsV16d.css';
let pending;
const loadSwal=()=>pending||=(import('sweetalert2').then(m=>m.default).catch(error=>{pending=undefined;throw error;}));
const english=()=>document.documentElement.lang?.toLowerCase().startsWith('en');
// Use text (not HTML) for all dynamic messages. Cancel remains the default focus.
export async function confirmDialog(message){const en=english();const Swal=await loadSwal().catch(()=>null);if(!Swal)return false;const result=await Swal.fire({title:en?'Confirm action':'Konfirmasi tindakan',text:String(message??''),icon:'warning',showCancelButton:true,confirmButtonText:en?'Continue':'Lanjutkan',cancelButtonText:en?'Cancel':'Batal',focusCancel:true,reverseButtons:true,allowOutsideClick:false,customClass:{confirmButton:'hk-alert-confirm'}});return result.isConfirmed===true;}
export async function promptDialog(message,initial=''){const en=english();const Swal=await loadSwal().catch(()=>null);if(!Swal)return null;const result=await Swal.fire({titleText:String(message??''),input:'text',inputValue:String(initial??''),showCancelButton:true,confirmButtonText:en?'Continue':'Lanjutkan',cancelButtonText:en?'Cancel':'Batal',reverseButtons:true,allowOutsideClick:false,customClass:{confirmButton:'hk-alert-confirm'}});return result.isConfirmed?String(result.value??''):null;}
export async function alertDialog(message){const en=english();const Swal=await loadSwal();return Swal.fire({title:en?'Notice':'Pemberitahuan',text:String(message??''),icon:'info',confirmButtonText:en?'Close':'Tutup',customClass:{confirmButton:'hk-alert-confirm'}});}
