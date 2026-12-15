import { useAuthStore } from '../store/authStore';
import {FilterPanel,AppliedFilters} from '../components/SearchFilters';
import { jobResults, jobTotal } from '../utils/jobResults.mjs';
import { useJobReturn } from '../components/jobReturn';
import RecentJobsV17b from '../components/RecentJobsV17b';
import { careerSearchLink } from '../utils/jobDiscoveryV17b.mjs';
import { SavedJobsPanel } from '../components/SavedJobs';
import { trackJourneyEvent } from '../utils/marketingTracking';
import { UrlPagination } from '../components/Pagination';
import { jobLabel } from '../utils/lokerMarketing.mjs';
import { DiscoveryLinks } from '../components/LokerDiscoveryLinks';
import { education } from '../utils/lokerDiscovery';
import { Search, SlidersHorizontal, ChevronDown, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link } from '../components/LokerPublicNavigation';
import LokerAdSlot from '../components/LokerAdSlot';
import { RegionFields, CategoryField } from '../components/LokerMasterFields';
import { Layout, useLang, useData, Status, JobCard, local, PopularJobs } from './LokerPortal';

export function Jobs() {
  const en = useLang();
  const personalTools = useAuthStore(s => !s.user || s.user.accountType === 'PERSONAL');
  const [params, setParams] = useSearchParams();
  const [form, setForm] = useState(Object.fromEntries(params)),
    [advanced, setAdvanced] = useState(false);
  const advancedKeys = [
    'salaryFloor',
    'provinceCode',
    'regencyCode',
    'districtCode',
    'categoryId',
    'area',
    'employmentType',
    'workMode',
    'educationLevel',
    'province',
    'city',
    'district',
    'category',
  ];
  useEffect(() => {
    setForm(Object.fromEntries(params));
    setAdvanced(false);
  }, [params]);
  const [snapshot,setSnapshot]=useState(null);
  const closeFilters=()=>{if(snapshot)setForm(snapshot);setAdvanced(false)};
  const locations = useData('/loker/filters');
  const areas = useData(advanced ? '/loker/master/areas' : null);
  const onlyFeatured = params.get('featured') === '1';
  const feeds = jobResults(params);
  const jobs = useData(feeds.main);
  const total = jobTotal(jobs.data);
  useJobReturn(!jobs.loading);
  const page = Math.max(1, Number(params.get('page')) || 1);
  const put = (k, v) => setForm((old) => ({ ...old, [k]: v }));
  const count = advancedKeys.filter((k) => form[k] && k !== 'city').length;
  const quick = (key, value) => {
    const next = new URLSearchParams(
      Object.entries({
        ...form,
        q: String(form.q || '')
          .trim()
          .slice(0, 100),
        sort: params.get('sort') || '',
      }).filter(([k, v]) => v && ['q', 'sort', 'featured', ...advancedKeys].includes(k)),
    );
    if (next.get(key) === value) next.delete(key);
    else next.set(key, value);
    trackJourneyEvent('search', { source: 'job_quick_filter' });
    setParams(next);
  };
  const setSort = (value) => {
    const next = new URLSearchParams(params);
    next.delete('page');
    if (value) next.set('sort', value);
    else next.delete('sort');
    setParams(next);
  };
  const clear = () => {
    setForm({});
    setParams({});
    setAdvanced(false);
  };
  const options = (key, title, values) => (
    <label>
      {title}
      <select value={form[key] || ''} onChange={(e) => put(key, e.target.value)}>
        <option value="">{en ? 'All' : 'Semua'}</option>
        {values.map((v) => (
          <option key={v} value={v}>
            {jobLabel(v, en)}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <Layout title={en ? 'Jobs' : 'Lowongan Kerja'}>
      <div className="lb-job-search-heading">
        <div className="lb-eyebrow">{en ? 'CAREER OPPORTUNITIES' : 'PELUANG KARIER'}</div>
        <h1>{en ? 'Jobs' : 'Lowongan Kerja'}</h1>
        <p className="lb-muted">
          {en
            ? 'Find the right opportunity by position, company or location.'
            : 'Temukan pekerjaan yang sesuai dengan posisi, perusahaan, atau lokasi pilihan Anda.'}
        </p>
      </div>
      <LokerAdSlot placement="JOBS_TOP" />
      <form
        id="hk-job-search" className="lb-panel lb-form lb-job-search-panel"
        onSubmit={(e) => {
          e.preventDefault();setAdvanced(false);
          trackJourneyEvent('search',{source:'job_search'});
          setParams(
            Object.fromEntries(
              Object.entries({
                ...form,
                q: String(form.q || '')
                  .trim()
                  .slice(0, 100),
                sort: params.get('sort') || '',
              }).filter(([k, v]) => v && ['q', 'sort', 'featured', ...advancedKeys].includes(k)),
            ),
          );
        }}
      >
        <div className="hk-job-search-location">
          <label htmlFor="hk-search-city">{en ? 'Work location' : 'Lokasi kerja'}</label>
          <select
            id="hk-search-city"
            value={form.city || ''}
            onChange={(e) =>
              setForm((old) => ({
                ...old,
                city: e.target.value,
                province: '',
                district: '',
                provinceCode: '',
                regencyCode: '',
                districtCode: '',
                area: '',
              }))
            }
          >
            <option value="">{en ? 'All locations' : 'Semua lokasi'}</option>
            {form.city && !locations.data?.city?.includes(form.city) && (
              <option value={form.city}>{form.city}</option>
            )}
            {(locations.data?.city || []).map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
          {locations.error && (
            <small className="lb-muted">
              {en ? 'Use advanced filters to choose a region.' : 'Gunakan filter lanjutan untuk memilih wilayah.'}
            </small>
          )}
        </div>
        <div className="lb-simple-search">
          <label className="lb-search-keyword">
            <span>{en ? 'Keyword' : 'Kata kunci'}</span>
            <span className="lb-search-input">
              <Search size={19} />
              <input
                maxLength={100}
                value={form.q || ''}
                onChange={(e) => put('q', e.target.value)}
                placeholder={en ? 'Job title or company' : 'Posisi atau perusahaan'}
              />
            </span>
          </label>
          <button className="lb-button" type="submit">
            <Search size={17} />
            {en ? 'Search jobs' : 'Cari Lowongan'}
          </button>
          <button
            className="lb-button lb-outline hk-job-filter-toggle"
            type="button"
            aria-expanded={advanced}
            aria-controls="lb-advanced-filters"
            onClick={() => {if(advanced)closeFilters();else{setSnapshot(form);setAdvanced(true)}}}
          >
            <SlidersHorizontal size={17} />
            {en ? 'Filters' : 'Filter'}
            {count > 0 && <span className="lb-filter-count">{count}</span>}
            <ChevronDown size={16} className={advanced ? 'lb-rotate' : ''} />
          </button>
        </div>
        {advanced && (
          <FilterPanel en={en} close={closeFilters}>
            <div className="lb-fields">
              <RegionFields
                required={false}
                value={form}
                onChange={(v) => setForm((old) => ({ ...old, ...v, province: '', city: '', district: '' }))}
              />
              <CategoryField
                required={false}
                value={form.categoryId}
                onChange={(v) => setForm((old) => ({ ...old, categoryId: v, category: '' }))}
              />
              <label>
                {en ? 'Special area' : 'Area khusus'}
                <select
                  value={form.area || ''}
                  onChange={(e) => put('area', e.target.value)}
                  disabled={areas.loading}
                >
                  <option value="">{areas.loading ? (en ? 'Loading…' : 'Memuat…') : en ? 'All' : 'Semua'}</option>
                  {areas.data?.map((a) => (
                    <option key={a.id} value={a.slug}>
                      {en ? a.nameEn : a.name}
                    </option>
                  ))}
                </select>
              </label>
              {options('employmentType', en ? 'Employment type' : 'Jenis pekerjaan', [
                'FULL_TIME',
                'PART_TIME',
                'CONTRACT',
                'INTERNSHIP',
                'FREELANCE',
              ])}
              <label>
                {en ? 'Education level' : 'Jenjang pendidikan'}
                <select value={form.educationLevel || ''} onChange={(e) => put('educationLevel', e.target.value)}>
                  <option value="">{en ? 'All' : 'Semua'}</option>
                  {Object.entries(education).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v[en ? 1 : 0]}
                    </option>
                  ))}
                </select>
              </label>
              {options('workMode', en ? 'Work mode' : 'Sistem kerja', ['ON_SITE', 'HYBRID', 'REMOTE'])}
              <label>
                {en ? 'Advertised minimum monthly salary (Rp)' : 'Gaji minimum yang tercantum (Rp/bulan)'}
                <select value={form.salaryFloor || ''} onChange={(e) => put('salaryFloor', e.target.value)}>
                  <option value="">{en ? 'Any salary' : 'Semua gaji'}</option>
                  {[1000000, 2000000, 3000000, 4000000, 5000000, 7500000, 10000000, 15000000].map((n) => (
                    <option key={n} value={n}>
                      {'Rp' + n.toLocaleString(en ? 'en-US' : 'id-ID')}+
                    </option>
                  ))}
                </select>
                <small>
                  {en
                    ? 'Listings without a minimum salary are excluded.'
                    : 'Lowongan tanpa gaji minimum tidak disertakan.'}
                </small>
              </label>
            </div>
            {areas.error && <p className="lb-error">{areas.error}</p>}
            <div className="lb-row lb-actions">
              <button type="submit" form="hk-job-search" className="lb-button">
                {en ? 'Apply filters' : 'Terapkan Filter'}
              </button>
              <button type="button" className="lb-button lb-outline" onClick={clear}>
                {en ? 'Reset all' : 'Reset Semua'}
              </button>
            </div>
          </FilterPanel>
        )}
        {!advanced && <AppliedFilters params={params} setParams={setParams} en={en} keysList={advancedKeys}/>}
        <div className="hk-job-quick" role="group" aria-label={en ? 'Quick filters' : 'Filter cepat'}>
          {[
            ['employmentType', 'FULL_TIME', en ? 'Full-time' : 'Penuh waktu'],
            ['employmentType', 'INTERNSHIP', en ? 'Internship' : 'Magang'],
            ['workMode', 'REMOTE', en ? 'Remote' : 'Jarak jauh'],
          ].map(([key, value, label]) => (
            <button
              type="button"
              key={value}
              aria-pressed={params.get(key) === value}
              onClick={() => quick(key, value)}
            >
              {label}
            </button>
          ))}
        </div>
      </form>
      <div className="lb-job-editorial-layout">
        <section className="hk-results">
          {jobs.data && (
            <div className="hk-results-tools">
              <p role="status" className="lb-muted">
                {total===null?(en?'Counting…':'Menghitung…'):<><strong>{total}</strong> {en?'jobs found':'lowongan ditemukan'}</>}

              </p>
              {personalTools && careerSearchLink(params)&&<Link className="lb-button lb-outline hk-search-save" to={careerSearchLink(params)} reloadDocument>{en?'Save search':'Simpan pencarian'}</Link>}
              <label className="lb-market-sort">
                <span>{en ? 'Sort by' : 'Urutkan'}</span>
                <select
                  value={params.get('sort') === 'popular' ? 'popular' : ''}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="">{en ? 'Newest' : 'Terbaru'}</option>
                  <option value="popular">{en ? 'Most viewed' : 'Paling banyak dilihat'}</option>
                </select>
              </label>
              {params.size > 0 && (
                <button
                  type="button"
                  aria-label={en ? 'Reset search' : 'Reset pencarian'}
                  className="lb-button lb-outline hk-reset-jobs"
                  onClick={clear}
                >
                  Reset
                </button>
              )}
            </div>
          )}
          {params.get('sort') === 'popular' && (
            <div className="lb-section-title">
              <h2>{en ? 'Popular Jobs' : 'Lowongan Populer'}</h2>
              <Link to="/lowongan-kerja">{en ? 'Latest jobs' : 'Lowongan terbaru'}</Link>
            </div>
          )}
          {onlyFeatured && (
            <div className="lb-section-title">
              <h2>{en ? 'Featured jobs' : 'Lowongan Pilihan'}</h2>
              <Link to="/lowongan-kerja">{en ? 'All jobs' : 'Semua lowongan'}</Link>
            </div>
          )}
          <Status state={jobs} kind="rows" count={5} />
          {jobs.data && (
            <>
              {page > 1 && total > 0 && !jobs.data.items.length && (
                <Link to={'/lowongan-kerja?' + new URLSearchParams({ ...Object.fromEntries(params), page: '1' })}>
                  {en ? 'Back to first page' : 'Kembali ke halaman pertama'}
                </Link>
              )}
              <div className="lb-jobs">
                {jobs.data.items.map((j) => (
                  <JobCard job={j} key={j.id} />
                ))}
              </div>
              {total === 0 && (
                <div className="lb-panel lb-empty">
                  <Search size={28} />
                  <h2>{en ? 'No matching jobs' : 'Tidak ada lowongan yang sesuai'}</h2>
                  <p>
                    {en
                      ? 'Try a different keyword or remove some filters.'
                      : 'Coba kata kunci lain atau kurangi filter pencarian.'}
                  </p>
                  <button type="button" className="lb-button lb-outline" onClick={clear}>
                    {en ? 'Reset filters' : 'Reset pencarian'}
                  </button>
                </div>
              )}
              <UrlPagination
                page={page}
                pages={Math.max(1, Math.ceil(jobs.data.total / jobs.data.limit))}
                params={params}
                en={en}
              />
            </>
          )}
          <DiscoveryLinks />
        </section>
        <PopularJobs />
      </div>
      <section className="hk-job-tools" aria-label={en ? 'Job tools' : 'Alat pencarian kerja'}>
        <SavedJobsPanel en={en} />
        <RecentJobsV17b en={en} />
        {personalTools && <div className="lb-panel lb-form">
          <strong>{en ? 'Saved searches & job alerts' : 'Pencarian tersimpan & Job Alert'}</strong>
          <p className="lb-muted">
            {en
              ? 'Save your preferences and choose email alerts in your personal dashboard.'
              : 'Simpan preferensi dan atur email lowongan di dashboard personal Anda.'}
          </p>
          <Link className="lb-button lb-outline" to="/dashboard#job-seeker-v17" reloadDocument>
            {en ? 'Open career hub' : 'Buka pusat karier'}
          </Link>
        </div>}
      </section>
    </Layout>
  );
}
