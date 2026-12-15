import { Link } from 'react-router-dom';
import {
  Briefcase,
  Users,
  ClipboardList,
  CalendarDays,
  ArrowRight,
  Building2,
  Clock,
  CheckCircle2,
  Circle,
  FileText,
} from 'lucide-react';
import {
  employerStep,
  legalChecklist,
  companyPath,
  jobsPath,
  applicantsPath,
} from '../utils/employerV40.mjs';
import { uiLabel } from '../utils/portalUiCopy.mjs';
export function EmployerHome({ en, overview, stats, canPost, cards, children, name }) {
  const t = (id, eng) => (en ? eng : id);
  const d = overview.data,
    verified = d?.profile === 'VERIFIED',
    s = stats.data;
  const [action, to] = employerStep(d?.profile, canPost, s, en);
  const metrics = [
    ...(canPost
      ? [
          [Briefcase, t('Lowongan aktif', 'Active jobs'), d?.active, jobsPath + '?status=PUBLISHED'],
          [
            Clock,
            t('Menunggu peninjauan', 'Awaiting review'),
            d?.waiting,
            jobsPath + '?status=PENDING_REVIEW',
          ],
        ]
      : []),
    ...(verified
      ? [
          [
            ClipboardList,
            t('Lamaran baru', 'New applications'),
            s ? s.counts?.SUBMITTED || 0 : null,
            applicantsPath + '?stage=SUBMITTED',
          ],
          [
            CalendarDays,
            t('Wawancara mendatang', 'Upcoming interviews'),
            s?.upcoming,
            applicantsPath + '?stage=upcoming',
          ],
        ]
      : []),
  ];
  return (
    <div className="career-home employer-home">
      <header className="career-top">
        <div>
          <span>{t('Rekrutmen', 'Recruitment')}</span>
          <h1>
            {t('Halo', 'Hello')}, {name||t('tim rekrutmen','recruitment team')}
          </h1>
        </div>
        {d && (
          <Link className="lb-button" to={to}>
            {action}
            <ArrowRight size={18} />
          </Link>
        )}
      </header>
      {overview.error && (
        <p role="alert" className="lb-error">
          {overview.error}
        </p>
      )}
      {overview.loading && <p role="status">{t('Memuat ringkasan…', 'Loading overview…')}</p>}
      {d && (
        <Link className="employer-identity" to={companyPath}>
          <Building2 />
          <div>
            <strong>
              {t('Profil perusahaan', 'Company profile')} · {uiLabel(d.profile, en)}
            </strong>
            {!verified && (
              <p>
                {d.profile === 'PENDING'
                  ? t('Tim sedang memeriksa dokumen Anda.', 'Your application is under review.')
                  : d.profile === 'SUSPENDED'
                    ? t(
                        'Profil terkunci. Periksa catatan pemeriksaan.',
                        'Profile locked. Check the review notes.',
                      )
                    : t(
                        'Verifikasi diperlukan untuk mengajukan lowongan dan mengelola pelamar.',
                        'Verification is required to submit jobs and manage applicants.',
                      )}
              </p>
            )}
          </div>
          <ArrowRight size={18} />
        </Link>
      )}
      {stats.error && (
        <p role="alert" className="lb-error">
          {stats.error}
        </p>
      )}
      {d && !!metrics.length && (
        <section className="career-stats">
          {metrics.map(([Icon, label, value, path]) => (
            <Link key={path} to={path}>
              <Icon size={20} />
              <strong>{value ?? '—'}</strong>
              <span>{label}</span>
            </Link>
          ))}
        </section>
      )}
      {verified && s && (
        <section className="lb-panel employer-stages">
          <h2>
            <Users size={19} />
            {t('Tahap seleksi', 'Selection stages')}
          </h2>
          <div>
            {[
              ['VIEWED', 'Ditinjau', 'Reviewed'],
              ['SHORTLISTED', 'Kandidat pilihan', 'Shortlisted'],
              ['INTERVIEW', 'Wawancara', 'Interview'],
              ['OFFERED', 'Penawaran', 'Offered'],
              ['HIRED', 'Diterima', 'Hired'],
            ].map(([key, id, eng]) => (
              <Link key={key} to={applicantsPath + '?stage=' + key}>
                <span>{t(id, eng)}</span>
                <strong>{s.counts?.[key] || 0}</strong>
              </Link>
            ))}
          </div>
        </section>
      )}
      <nav className="career-more" aria-label={t('Menu perusahaan', 'Company menu')}>
        {cards
          .filter((x) => x[3] !== companyPath || !d)
          .filter((x) => x[3] !== applicantsPath || verified)
          .filter((x) => x[3] !== jobsPath + '/baru' || (verified && x[3] !== to))
          .map(([Icon, title, , path]) => (
            <Link key={path} to={path}>
              <Icon size={18} />
              {title}
            </Link>
          ))}
      </nav>
      {children}
    </div>
  );
}
export function VerificationGuide({ company: c, en, ready, locked }) {
  const t = (id, eng) => (en ? eng : id);
  const list = legalChecklist(c);
  return (
    <section className="employer-guide lb-panel">
      <h2>{t('Persiapan verifikasi', 'Verification checklist')}</h2>
      <div>
        {[
          ['company-identity', t('Identitas perusahaan', 'Company details'), !!c],
          ...(c ? list.map((x) => ['legal-' + x.kind, uiLabel(x.kind, en), x.done]) : []),
        ].map(([id, label, done]) => (
          <button
            key={id}
            type="button"
            className="lb-button lb-outline"
            onClick={() => document.getElementById(id)?.focus()}
          >
            {done ? <CheckCircle2 size={17} /> : <Circle size={17} />}
            {label}
            <span className="employer-sr">
              {done ? t(' terisi', ' complete') : t(' belum diisi', ' incomplete')}
            </span>
          </button>
        ))}
      </div>
      {!locked && (
        <p>
          {!c
            ? t(
                'Simpan profil terlebih dahulu. Siapkan NIB dan NPWP dalam format PDF.',
                'Save your profile first. Prepare your NIB and NPWP as PDF files.',
              )
            : ready
              ? t(
                  'NIB dan NPWP sudah diunggah. Periksa keduanya sebelum mengajukan verifikasi.',
                  'Required files uploaded. Review them before submitting.',
                )
              : t('Lengkapi dokumen berikut', 'Upload the remaining files') +
                ' · ' +
                list
                  .filter((x) => !x.done)
                  .map((x) => uiLabel(x.kind, en))
                  .join(', ')}
        </p>
      )}
    </section>
  );
}
export function DraftReview({ en, issues, go, titles }) {
  return (
    <section className="employer-guide">
      <h3>
        <FileText size={18} /> {en ? 'Review your draft' : 'Periksa draf lowongan'}
      </h3>
      <div>
        {titles.slice(0, 4).map((name, i) => {
          const count = issues.filter((x) => x.step === i).length;
          return (
            <button key={i} className="lb-button lb-outline" type="button" onClick={() => go(i)}>
              {count ? <Circle size={16} /> : <CheckCircle2 size={16} />}
              {name}
              {count ? ' · ' + count : ''}
            </button>
          );
        })}
      </div>
      <p>
        {en
          ? 'Saving creates a draft. Submit it from My jobs after company verification. Publication requires approval and payment or a credit.'
          : 'Simpan sebagai draf, lalu ajukan dari Lowongan Saya setelah perusahaan terverifikasi. Lowongan tayang setelah disetujui dan dibayar atau menggunakan kuota.'}
      </p>
    </section>
  );
}
