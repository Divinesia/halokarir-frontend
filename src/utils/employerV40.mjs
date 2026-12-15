export const companyPath = '/dashboard/perusahaan',
  jobsPath = '/dashboard/lowongan',
  applicantsPath = '/dashboard/pelamar';
export { legalChecklist } from './journeyStatus.mjs';
export function employerStep(profile, canPost, stats, en) {
  const t = (id, eng) => (en ? eng : id);
  const profileAction = (label) => [label, companyPath];
  switch (profile) {
    case 'PENDING':
      return profileAction(t('Cek pengajuan', 'Check submission'));
    case 'SUSPENDED':
      return profileAction(t('Lihat catatan pemeriksaan', 'Read review notes'));
    case 'REVISION_REQUIRED':
    case 'REJECTED':
      return profileAction(t('Periksa dan revisi profil', 'Review and edit profile'));
    case 'VERIFIED':
      if (stats?.counts?.SUBMITTED > 0)
        return [t('Tinjau lamaran baru', 'Review new applications'), applicantsPath + '?stage=SUBMITTED'];
      if (stats?.upcoming > 0)
        return [t('Lihat jadwal wawancara', 'View interviews'), applicantsPath + '?stage=upcoming'];
      return canPost
        ? [t('Buat lowongan', 'Create vacancy'), jobsPath + '/baru']
        : [t('Lihat pelamar', 'View applicants'), applicantsPath];
    default:
      return profileAction(t('Lengkapi profil dan verifikasi', 'Complete company verification'));
  }
}
export function stageFromUrl(value, allowed) {
  if (value === 'upcoming') return ['INTERVIEW', 'INTERVIEW_ASC'];
  return [allowed.includes(value) ? value : '', 'NEWEST'];
}
export function vacancyFilter(search) {
  const status = new URLSearchParams(search).get('status');
  return [
    'DRAFT',
    'PENDING_REVIEW',
    'REVISION_REQUIRED',
    'AWAITING_PAYMENT',
    'PUBLISHED',
    'EXPIRED',
    'CLOSED',
    'REJECTED',
  ].includes(status)
    ? status
    : '';
}

// UI guidance only. Backend authorization remains authoritative.
export function employerPublicationAccess(required, state) {
  if (!required) return {status:'NOT_REQUIRED',canDraft:true,canPublish:true};
  if (state?.loading) return {status:'LOADING',canDraft:false,canPublish:false};
  if (state?.error || !state?.data || !Object.hasOwn(state.data,'company')) return {status:'UNKNOWN',canDraft:false,canPublish:false};
  const company=state.data.company;
  if (!company) return {status:'MISSING',canDraft:false,canPublish:false};
  return {status:company.status||'UNKNOWN',canDraft:true,canPublish:company.status==='VERIFIED'};
}
export function employerPublicationMessage(status,en) {
  const copy={
    LOADING:['Memeriksa status perusahaan…','Checking company status…'],
    UNKNOWN:['Status perusahaan belum dapat diperiksa. Buka profil perusahaan untuk memeriksa kembali.','Company status could not be checked. Open your company profile to check again.'],
    MISSING:['Lengkapi dan simpan profil perusahaan terlebih dahulu. Setelah itu Anda dapat membuat draf lowongan.','Complete and save your company profile first. You can then create a job draft.'],
    UNVERIFIED:['Anda dapat menyimpan draf. Unggah NIB dan NPWP lalu ajukan verifikasi untuk dapat mengajukan dan menerbitkan lowongan.','You can save a draft. Upload your NIB and NPWP and request verification before submitting or publishing jobs.'],
    PENDING:['Dokumen perusahaan sedang diperiksa. Anda dapat menyiapkan draf, tetapi belum dapat mengajukan atau menerbitkan lowongan.','Your documents are under review. You can prepare drafts but cannot submit or publish jobs yet.'],
    REVISION_REQUIRED:['Perbaiki profil atau dokumen sesuai catatan pemeriksaan sebelum mengajukan atau menerbitkan lowongan.','Update your profile or documents according to the review notes before submitting or publishing jobs.'],
    REJECTED:['Periksa alasan penolakan dan lengkapi kembali verifikasi sebelum mengajukan atau menerbitkan lowongan.','Review the rejection reason and complete verification before submitting or publishing jobs.'],
    SUSPENDED:['Verifikasi perusahaan ditangguhkan. Periksa catatan pemeriksaan sebelum melanjutkan publikasi.','Company verification is suspended. Check the review notes before continuing publication.']
  };return (copy[status]||copy.UNKNOWN)[en?1:0];
}
