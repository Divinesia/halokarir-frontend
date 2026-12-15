export const sections = [
  ['headline', 'Posisi profesional', 'Professional headline', 'personal'],
  ['summary', 'Ringkasan diri', 'Summary', 'personal'],
  ['education', 'Pendidikan', 'Education', 'education'],
  ['skills', 'Keahlian', 'Skills', 'skills'],
  ['preference', 'Preferensi kerja', 'Work preferences', 'preferences'],
];
export function profileChecks(profile) {
  const p = profile?.personal || {};
  return {
    headline: typeof p.headline === 'string' && !!p.headline.trim(),
    summary: [p.summary,p.summaryEn].some(s=>typeof s==='string'&&!!s.trim()),
    education: !!profile?.education?.length,
    skills: !!profile?.skills?.length,
    preference: !!(p.preferredPosition || p.preferredCity || p.preferredWorkMode),
  };
}
export function progressFor(checks) {
  const missing = sections.filter(([key]) => !checks?.[key]);
  return { missing, percent: Math.round((100 * (sections.length - missing.length)) / sections.length) };
}
export function careerView(hash, params) {
  if (hash === '#lowongan-tersimpan') return 'saved';
  if (hash === '#riwayat-lowongan') return 'recent';
  if (hash === '#job-seeker-v17' || (!hash && params.get('careerSearch') === '1')) return 'alerts';
  return 'overview';
}
export function nextTask(checks, summary, en) {
  if (!checks) return null;
  const first = progressFor(checks).missing[0];
  if (first)
    return [
      en ? 'Complete: ' + first[2] : 'Lengkapi ' + first[1].toLowerCase(),
      '/dashboard/biodata?tab=' + first[3],
    ];
  if (summary?.documents === 0)
    return [en ? 'Create your first CV' : 'Buat CV pertama', '/dashboard/dokumen?create=CV'];
  if (summary?.applications > 0) return [en ? 'Track applications' : 'Pantau lamaran', '/dashboard/lamaran'];
  return [en ? 'Explore jobs' : 'Jelajahi lowongan', en ? '/en/lowongan-kerja' : '/lowongan-kerja'];
}
