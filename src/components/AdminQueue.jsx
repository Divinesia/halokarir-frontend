import { createContext, useContext } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { allowed } from '../utils/adminQueues.mjs';
export const AdminRights = createContext(null);
export function useAdminRights() {
  const access = useContext(AdminRights);
  return (code) => allowed(access, code);
}

export function QueueBar({ en, loading, total, filtered, onReset, readOnly }) {
  return (
    <div className="ops-bar">
      <Link to="/admin/operasional">
        <ArrowLeft size={16} />
        {en ? 'Task overview' : 'Ringkasan tugas'}
      </Link>
      <span role="status">
        {loading
          ? en
            ? 'Loading…'
            : 'Memuat…'
          : total == null
            ? en
              ? 'Count unavailable'
              : 'Jumlah belum tersedia'
            : total.toLocaleString(en ? 'en-GB' : 'id-ID') + (en ? ' results' : ' hasil')}
      </span>
      {readOnly && <span className="ops-read">{en ? 'View only' : 'Hanya baca'}</span>}
      {filtered && (
        <button type="button" className="lb-button lb-outline" onClick={onReset}>
          <RotateCcw size={15} />
          {en ? 'Reset filters' : 'Hapus filter'}
        </button>
      )}
    </div>
  );
}

import { useState } from 'react';
import { ZoomImage } from './LokerJobMedia';
import { jobPlain } from '../utils/lokerJobForm.mjs';
import { uiLabel } from '../utils/portalUiCopy.mjs';
import LokerFormDialog from './LokerFormDialog';

export function JobDecision({ job, en, busy, error, canEdit, close, submit }) {
  const [decision, setDecision] = useState('');
  const [note, setNote] = useState('');
  const t = (id, eng) => (en ? eng : id);
  const required = decision === 'REVISE' || decision === 'REJECT';
  const actions = [
    ['APPROVE', t('Setujui untuk pembayaran', 'Approve for payment')],
    ['REVISE', t('Minta revisi', 'Request changes')],
    ['REJECT', t('Tolak', 'Reject')],
  ];
  return (
    <LokerFormDialog
      title={t('Pemeriksaan lowongan', 'Vacancy review')}
      description={job.title}
      en={en}
      busy={busy}
      wide
      onClose={close}
      error={error}
    >
      <div className="ops-preview">
        {job.flyerUrl && (
          <ZoomImage src={job.flyerUrl} alt={job.title} en={en} className="lb-media-edit-preview" />
        )}
        <strong>
          {job.companyName} · {[job.city, job.province].filter(Boolean).join(', ')}
        </strong>
        <p>
          {[job.originSite?.name, job.category, job.employmentType, job.workMode]
            .filter(Boolean)
            .map((v) => uiLabel(v, en))
            .join(' · ')}
        </p>
        {[
          [t('Deskripsi', 'Description'), job.description],
          [t('Kualifikasi', 'Requirements'), job.requirements],
          [t('Deskripsi Inggris', 'English description'), job.descriptionEn],
          [t('Kualifikasi Inggris', 'English requirements'), job.requirementsEn],
          [
            t('Cara melamar', 'Application method'),
            [uiLabel(job.applyMethod, en), job.applyTarget].filter(Boolean).join(' · '),
          ],
          [t('Catatan sebelumnya', 'Previous notes'), job.reviewNote],
        ].map(([key, v]) =>
          v ? (
            <section key={key}>
              <h3>{key}</h3>
              <p>{jobPlain(v)}</p>
            </section>
          ) : null,
        )}
      </div>
      {canEdit && (
        <form
          className="lb-form ops-decision"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy && decision && (!required || note.trim())) submit(job, decision, note.trim());
          }}
        >
          <label>
            {t('Keputusan', 'Decision')}
            <select required value={decision} disabled={busy} onChange={(e) => setDecision(e.target.value)}>
              <option value="">{t('Pilih tindakan', 'Select action')}</option>
              {actions.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          {decision === 'APPROVE' && (
            <p>
              {t(
                'Pemilik dapat membayar atau memakai kuota setelah disetujui.',
                'Approval lets the owner pay or use a credit.',
              )}
            </p>
          )}
          <label>
            {required ? t('Alasan wajib', 'Reason required') : t('Catatan opsional', 'Optional note')}
            <textarea
              maxLength={2000}
              rows={3}
              required={required}
              disabled={busy}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <button
            type="submit"
            className="lb-button"
            disabled={busy || !decision || (required && !note.trim())}
          >
            {t('Konfirmasi keputusan', 'Confirm decision')}
          </button>
        </form>
      )}
    </LokerFormDialog>
  );
}
