// Labels only: the API, database values, filters and permissions remain unchanged.
const labels = Object.freeze({
 DRAFT:['Draf','Draft'], PENDING_REVIEW:['Menunggu pemeriksaan','Awaiting review'], REVISION_REQUIRED:['Perlu revisi','Revision required'], REJECTED:['Ditolak','Rejected'], AWAITING_PAYMENT:['Menunggu pembayaran','Awaiting payment'], PUBLISHED:['Terbit','Published'], CLOSED:['Ditutup','Closed'],
 UNVERIFIED:['Belum terverifikasi','Unverified'], PENDING:['Menunggu verifikasi','Pending verification'], VERIFIED:['Terverifikasi','Verified'], SUSPENDED:['Ditangguhkan','Suspended'],
 VERIFY:['Setujui verifikasi','Approve verification'], REVISE:['Minta revisi','Request revision'], REJECT:['Tolak','Reject'], SUSPEND:['Tangguhkan','Suspend'], REOPEN:['Aktifkan kembali','Reactivate'],
 ALL:['Semua akun','All accounts'], PERSONAL:['Personal','Personal'], COMPANY:['Perusahaan','Company'], SINGLE:['Publikasi satuan','Single publication'], QUOTA:['Paket kuota','Credit package'], CREDIT:['Paket kuota','Credit package'], PACKAGE:['Paket kuota','Credit package'], FIXED:['Potongan nominal','Fixed discount'], PERCENT:['Potongan persentase','Percentage discount'], CREDITS:['Paket kuota','Credit package'], DOCUMENT:['Dokumen','Document'], PREMIUM:['Promosi lowongan','Job promotion'], PAID:['Lunas','Paid'], MANUAL_REVIEW:['Bukti menunggu pemeriksaan','Proof awaiting review'], PAID_REVIEW:['Pembayaran perlu pemeriksaan','Payment requires review'], REFUNDED:['Dikembalikan','Refunded'], FAILED:['Gagal','Failed'], CANCELLED:['Dibatalkan','Cancelled'], EXPIRED:['Kedaluwarsa','Expired'], OPEN:['Terbuka','Open'], REVIEWED:['Ditindaklanjuti','Reviewed'], DISMISSED:['Ditutup','Dismissed'],
 MIDTRANS:['Pembayaran online (Midtrans)','Online payment (Midtrans)'], MANUAL:['Transfer bank manual','Manual bank transfer'], production:['Pembayaran nyata','Live payment'], sandbox:['Mode uji coba','Test mode'], manual:['Transfer manual','Manual transfer'],
 ACTIVE:['Aktif','Active'], ARCHIVED:['Diarsipkan','Archived'], READY:['Siap','Ready'], COMPLETED:['Selesai','Completed'], DELETED:['Dihapus','Deleted'],
 NIB:['NIB','Business identification number (NIB)'], NPWP:['NPWP','Tax identification number (NPWP)'], AKTA:['Akta pendirian','Deed of establishment'], OTHER:['Lainnya','Other'], LAINNYA:['Lainnya','Other'], SURAT_KUASA:['Surat kuasa','Power of attorney'], SUBMITTED:['Dikirim','Submitted'], WITHDRAWN:['Ditarik','Withdrawn'], VIEWED:['Dibaca','Viewed'], SHORTLISTED:['Lolos seleksi awal','Shortlisted'], INTERVIEW:['Wawancara','Interview'], OFFERED:['Penawaran kerja','Job offer'], HIRED:['Diterima','Hired'],
});
export function uiLabel(value,en=false){if(value==null||value==='')return '—';return Object.hasOwn(labels,value)?labels[value][en?1:0]:String(value).replaceAll('_',' ');}
// Server-side validation messages remain useful; transport failures and internal
// stack/SQL/Prisma errors must not appear in the public UI.
export function safeUiText(value){if(typeof value!=='string')return '';const s=value.trim();if(!s||s.length>600||/<(?:!doctype|html|body|head)\b/i.test(s)||/\b(?:PrismaClient\w*Error|Invalid `prisma\.|SQLSTATE|ER_DUP_ENTRY|ECONNREFUSED|ENOTFOUND|ECONNRESET|ETIMEDOUT|Request failed with status code|Network Error|Internal Server Error|Cannot (?:read properties|GET|POST)|stack trace|TypeError|ReferenceError|SyntaxError|PrismaClientKnownRequestError|pool failed to retrieve a connection|Unknown argument|Unknown column|Access denied for user)\b/i.test(s)||/\bat \S+ \([^\n]+:\d+:\d+\)/.test(s))return '';return s;}
export function uiError(error,en=false,fallback=''){
 if(error?.code==='ERR_CANCELED')return '';
 const status=error?.response?.status;
 if(status>=500)return safeUiText(fallback)||(en?'The service is temporarily unavailable. Please try again.':'Layanan sementara tidak tersedia. Silakan coba lagi.');
 const d=error?.response?.data;
 const message=en?[d?.messageEn,d?.errorEn]:[d?.message,d?.error];
 for(const value of message){const clean=safeUiText(value);if(clean){if(/(?:password|kata sandi)/i.test(clean)&&/byte|utf-?8/i.test(clean))return en?'Use at least 8 characters. If your password is too long, choose a shorter one.':'Gunakan minimal 8 karakter. Jika kata sandi terlalu panjang, gunakan kata sandi yang lebih singkat.';return clean;}}
 if(status===429)return en?'Too many requests. Please try again shortly.':'Terlalu banyak permintaan. Coba lagi beberapa saat.';
 if(error?.code==='ERR_NETWORK')return en?'Check your internet connection and try again.':'Periksa koneksi internet, lalu coba lagi.';
 if(error?.code==='ECONNABORTED'||error?.code==='ETIMEDOUT')return en?'The request took too long. Check its result before trying again.':'Permintaan belum terkonfirmasi. Periksa hasilnya sebelum mencoba lagi.';
 // Local validation (no HTTP response) can use safe authored messages.
 return safeUiText(fallback)||(!error?.response&&!error?.code?safeUiText(error?.message):'')||(en?'Something went wrong. Please try again.':'Terjadi kendala. Silakan coba lagi.');
}
