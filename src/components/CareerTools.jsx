import { FileText, Mail, GraduationCap, FilePlus2, ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import { profileChecks, progressFor, sections } from '../utils/careerJourney.mjs';
import { templatePriceLabel } from '../utils/lokerDocumentPricing.mjs';

export function ProfileMeter({ profile, en, onTab }) {
  const checks = profileChecks(profile);
  const { percent, missing } = progressFor(checks);
  return (
    <section className="lb-panel career-meter">
      <div className="lb-section-title">
        <strong>{en ? 'Basic profile completeness' : 'Kelengkapan profil dasar'}</strong>
        <b>{sections.length-missing.length}/{sections.length} · {percent}%</b>
      </div>
      <progress
        className="lb-profile-progress"
        max="100"
        value={percent}
        aria-label={en ? 'Basic profile completeness' : 'Kelengkapan profil dasar'}
      />
      <div className="career-tags">
        {sections.map(([key, id, eng, tab]) => {
          const Icon = checks[key] ? CheckCircle2 : Circle;
          return (
            <button
              key={key}
              type="button"
              data-complete={checks[key]}
              onClick={() => onTab(tab)}
              aria-label={
                (en ? eng : id) +
                (checks[key] ? (en ? ', complete' : ', terisi') : en ? ', incomplete' : ', belum terisi')
              }
            >
              <Icon size={16} />
              {en ? eng : id}
            </button>
          );
        })}
      </div>
      <small className="lb-muted">
        {en
          ? 'These checks are a guide, not a CV or ATS score. Select a section to edit.'
          : 'Indikator ini hanya panduan kelengkapan, bukan skor CV atau ATS. Pilih bagian untuk mengedit.'}
      </small>
    </section>
  );
}
export function DocumentShortcuts({ catalog, en, open, busy }) {
  if (!catalog) return null;
  const rows = [
    ['CV', FileText, 'Buat CV / daftar riwayat hidup', 'Create CV / résumé'],
    ['COVER_LETTER', Mail, 'Buat surat lamaran', 'Create cover letter'],
    ['INTERNSHIP', GraduationCap, 'Buat surat magang', 'Create internship letter'],
  ];
  return (
    <div className="career-templates">
      {rows.map(([key, Icon, id, eng]) => {
        const options = catalog.templates.filter((x) => x.type === key && x.active);
        if (!options.length) return null;
        return (
          <button key={key} type="button" disabled={busy} onClick={() => open(key)}>
            <Icon size={22} />
            <span>
              <strong>{en ? eng : id}</strong>
              <small>
                {options.length === 1
                  ? templatePriceLabel(options[0], catalog.downloadMode, en)
                  : options.length + (en ? ' templates' : ' template')}
              </small>
            </span>
            <ArrowRight size={16} />
          </button>
        );
      })}
      <button type="button" disabled={busy} onClick={() => open('')}>
        <FilePlus2 size={22} />
        <span>
          <strong>{en ? 'Other letters' : 'Surat lainnya'}</strong>
          <small>{en ? 'Choose a document type' : 'Pilih jenis surat'}</small>
        </span>
        <ArrowRight size={16} />
      </button>
    </div>
  );
}
export function ReviewApplication({ en, job, cv, letter, count, missing, consent }) {
  return (
    <section className="career-review">
      <h3>{en ? 'Check before sending' : 'Periksa sebelum mengirim'}</h3>
      <p>
        {(en&&job.titleEn)||job.title} · {job.companyName}
      </p>
      <dl>
        <dt>CV</dt>
        <dd>{cv || (en ? 'Choose a CV' : 'Pilih CV')}</dd>
        <dt>{en ? 'Letter' : 'Surat'}</dt>
        <dd>
          {letter ||
            (job.requiresCoverLetter ? (en ? 'Required' : 'Wajib dilampirkan') : en ? 'Optional' : 'Opsional')}
        </dd>
        <dt>{en ? 'Attachments' : 'Lampiran'}</dt>
        <dd>
          {count}
          {missing > 0 && ' · ' + missing + (en ? ' required types missing' : ' jenis wajib belum lengkap')}
        </dd>
      </dl>
      <p role="status">
        {!cv || (!letter && job.requiresCoverLetter) || missing
          ? en
            ? 'Complete the required documents first.'
            : 'Lengkapi dokumen wajib terlebih dahulu.'
          : consent
            ? en
              ? 'Ready to submit'
              : 'Siap dikirim'
            : en
              ? 'Review and confirm the consent below.'
              : 'Periksa dan beri persetujuan di bawah.'}
      </p>
    </section>
  );
}
