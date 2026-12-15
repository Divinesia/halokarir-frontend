import { useEffect, useState } from 'react';
import { extraFields } from '../utils/jobDiscoveryV17b.mjs';
import { education } from '../utils/lokerDiscovery';
import { jobLabel } from '../utils/lokerMarketing.mjs';
import { removeCriterion } from '../utils/publicJourney.mjs';
import { readPublicCatalog } from '../api/publicRead';
import { X } from 'lucide-react';
function Criterion({ field, value, en, remove }) {
  const [display, setDisplay] = useState('');
  const raw = value[field];
  const paths = {
    categoryId: 'categories',
    provinceCode: 'provinces',
    regencyCode: 'regencies?provinceCode=' + encodeURIComponent(value.provinceCode || ''),
    districtCode: 'districts?regencyCode=' + encodeURIComponent(value.regencyCode || ''),
  };
  const path = paths[field];
  useEffect(() => {
    if (!path) return;
    setDisplay('');
    const ctrl = new AbortController();
    readPublicCatalog('/loker/master/' + path, { signal: ctrl.signal })
      .then(({ data }) => {
        const row = data.find((r) => String(field === 'categoryId' ? r.id : r.code) === String(raw));
        if (row && !ctrl.signal.aborted) setDisplay((en && row.nameEn) || row.name);
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [path, raw, en, field]);
  const fallback = {
    categoryId: en ? 'Category' : 'Kategori',
    provinceCode: en ? 'Province' : 'Provinsi',
    regencyCode: en ? 'Regency' : 'Kabupaten',
    districtCode: en ? 'District' : 'Kecamatan',
  };
  const label =
    display ||
    (path
      ? fallback[field] + ' ' + raw
      : field === 'featured'
        ? en
          ? 'Featured'
          : 'Lowongan pilihan'
        : field === 'educationLevel'
          ? education[raw]?.[en ? 1 : 0] || raw
          : field === 'employmentType'
            ? jobLabel(raw, en)
            : raw);
  return remove ? (
    <button type="button" aria-label={(en ? 'Remove ' : 'Hapus ') + label} onClick={() => remove(field)}>
      {label}
      <X size={14} />
    </button>
  ) : (
    <span>{label}</span>
  );
}
export function CriteriaSummary({ value, en, remove }) {
  const keys = extraFields.filter(
    (k) => value[k] && (!remove || !['employmentType', 'educationLevel'].includes(k)),
  );
  return keys.length ? (
    <div className="career-tags">
      {keys.map((k) => (
        <Criterion key={k} value={value} field={k} en={en} remove={remove} />
      ))}
    </div>
  ) : null;
}
export function AlertCriteria({ form, setForm, en }) {
  const update = (key, value) => setForm((old) => ({ ...old, [key]: value }));
  function remove(key) {
    const next = removeCriterion(new URLSearchParams(form), key);
    setForm((old) => ({
      ...old,
      ...Object.fromEntries(extraFields.filter((k) => !next.has(k)).map((k) => [k, ''])),
    }));
  }
  return (
    <>
      <label>
        {en ? 'Employment type' : 'Jenis pekerjaan'}
        <select value={form.employmentType || ''} onChange={(e) => update('employmentType', e.target.value)}>
          <option value="">{en ? 'All' : 'Semua'}</option>
          {['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'FREELANCE'].map((k) => (
            <option key={k} value={k}>
              {jobLabel(k, en)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {en ? 'Education' : 'Pendidikan'}
        <select value={form.educationLevel || ''} onChange={(e) => update('educationLevel', e.target.value)}>
          <option value="">{en ? 'All' : 'Semua'}</option>
          {Object.entries(education).map(([k, v]) => (
            <option key={k} value={k}>
              {v[en ? 1 : 0]}
            </option>
          ))}
        </select>
      </label>
      <CriteriaSummary value={form} en={en} remove={remove} />
    </>
  );
}
