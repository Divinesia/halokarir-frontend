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
