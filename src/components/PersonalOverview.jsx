import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Bell,
  Files,
  Send,
  UserRound,
  FileText,
  FolderOpen,
  Search,
  Clock,
  LayoutDashboard,
} from 'lucide-react';
import { progressFor, nextTask } from '../utils/careerJourney.mjs';

export default function PersonalOverview({ en, name, overview, data, saved, view }) {
  const t = (id, eng) => (en ? eng : id);
  const d = overview.data,
    checks = data?.profile;
  const { percent } = progressFor(checks);
  const task = nextTask(checks, d, en);
  const location = useLocation();
  const tabs = [
    ['overview', '#ringkasan', LayoutDashboard, t('Ringkasan', 'Overview')],
    ['saved', '#lowongan-tersimpan', Bookmark, t('Tersimpan', 'Saved')],
    ['alerts', '#job-seeker-v17', Bell, t('Notifikasi lowongan', 'Job alerts')],
    ['recent', '#riwayat-lowongan', Clock, t('Riwayat', 'History')],
  ];
  const metrics = [
    [Send, t('Lamaran', 'Applications'), d?.applications, '/dashboard/lamaran'],
    [Files, t('Dokumen', 'Documents'), d?.documents, '/dashboard/dokumen'],
    [Bookmark, t('Lowongan tersimpan', 'Saved jobs'), saved, '#lowongan-tersimpan'],
    [Bell, t('Pencarian tersimpan', 'Saved searches'), data?.searches?.length, '#job-seeker-v17'],
  ];
  const tools = [
    [UserRound, t('Profil Karier', 'Career Profile'), '/dashboard/biodata'],
    [FileText, t('Buat CV', 'Create CV'), '/dashboard/dokumen?create=CV'],
    [Files, t('Buat surat', 'Create letter'), '/dashboard/dokumen?create=COVER_LETTER'],
    [FolderOpen, t('Berkas', 'Files'), '/dashboard/berkas'],
  ];
  return (
    <>
      <header className="career-top">
        <div>
          <span>{t('Karier saya', 'My career')}</span>
          <h1>
            {t('Halo', 'Hello')}, {name || t('pencari kerja', 'job seeker')}
          </h1>
        </div>
        <Link className="lb-button" to={en ? '/en/lowongan-kerja' : '/lowongan-kerja'}>
          <Search size={17} />
          {t('Cari lowongan', 'Find jobs')}
        </Link>
      </header>
      <nav className="career-tabs" aria-label={t('Navigasi karier', 'Career navigation')}>
        {tabs.map(([id, hash, Icon, label]) => (
          <Link
            key={id}
            to={{ pathname: '/dashboard', search: location.search, hash }}
            aria-current={view === id ? 'page' : undefined}
          >
            <Icon size={17} />
            {label}
          </Link>
        ))}
      </nav>
      {view === 'overview' && (
        <>
          {overview.loading && <p role="status" className="lb-muted">{t('Memuat ringkasan aktivitas…','Loading activity summary…')}</p>}
          {overview.error && (
            <p role="alert" className="lb-error">
              {overview.error}
            </p>
          )}
          <section className="career-stats" aria-label={t('Aktivitas saya', 'My activity')}>
            {metrics.map(([Icon, label, value, to]) => (
              <Link key={to} to={to}>
                <Icon size={20} />
                <strong>{value ?? '—'}</strong>
                <span>{label}</span>
              </Link>
            ))}
          </section>
          {checks && (
            <section className="career-next">
              <div>
                <div>
                  <strong>{t('Kelengkapan profil', 'Profile completeness')}</strong>
                  <b>{percent}%</b>
                </div>
                <progress value={percent} max="100" aria-label={t('Kelengkapan profil', 'Profile completeness')} />
              </div>
              {task && (
                <Link className="lb-button lb-outline" to={task[1]}>
                  {task[0]}
                  <ArrowRight size={16} />
                </Link>
              )}
            </section>
          )}
          <nav className="career-tools" aria-label={t('Akses cepat', 'Shortcuts')}>
            {tools.map(([Icon, label, to]) => (
              <Link to={to} key={to}>
                <Icon size={19} />
                {label}
              </Link>
            ))}
          </nav>
        </>
      )}
    </>
  );
}
