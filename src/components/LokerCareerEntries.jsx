import '../styles/HaloCareerPolish315.css';
import HaloIconButton from './HaloIconButton';
import {confirmDialog} from '../utils/haloAlertsV16d';
import {useState} from 'react';
import LokerFormDialog from './LokerFormDialog';
import {Plus} from 'lucide-react';
export default function LokerCareerEntries({rows=[],fields,title,en=false,busy=false,renderField,onChange,documentEditor=false}){
 const [draft,setDraft]=useState(null);
 const open=(index)=>setDraft({index,values:index===-1?Object.fromEntries(fields.map(f=>[f[0],''])):{...rows[index]}});
 return <div className="lb-entry-list"><div className="lb-entry-heading"><span className="lb-muted">{rows.length} {en?'entries':'data'}</span><button type="button" className="lb-button lb-outline" disabled={busy||rows.length>=30} onClick={()=>open(-1)}><Plus size={16}/>{en?'Add entry':'Tambah data'}</button></div>
 {!rows.length&&<p className="lb-entry-empty lb-muted">{en?'No entries yet. Add your first entry.':'Belum ada data. Tambahkan data pertama Anda.'}</p>}
 {rows.map((row,i)=><article className="lb-entry-card hk-career-entry" key={i}><div><strong>{row[fields[0][0]]||(en?'Untitled':'Tanpa nama')}</strong><div className="lb-entry-meta">{fields.slice(1).filter(f=>row[f[0]]).map(f=><span key={f[0]}>{f[0]==='level'&&['skillPercent','languageLevel'].includes(f[4])&&/^\d{1,3}$/.test(row[f[0]])&&Number(row[f[0]])<=100?row[f[0]]+'%':row[f[0]]}</span>)}</div></div><div className="lb-compact-actions"><HaloIconButton icon="edit" label={en?'Edit':'Ubah'} disabled={busy} onClick={()=>open(i)}/><HaloIconButton icon="delete" label={en?'Delete':'Hapus'} type="button" className="lb-button lb-outline" disabled={busy} onClick={async ()=>{if((await confirmDialog(en?'Remove this entry?':'Hapus data ini?')))onChange(rows.filter((_,n)=>n!==i))}} /></div></article>)}
 {draft&&<LokerFormDialog title={`${draft.index===-1?(en?'Add':'Tambah'):(en?'Edit':'Ubah')} ${title}`} en={en} busy={busy} wide={documentEditor} onClose={()=>setDraft(null)}><form className={'lb-form'+(documentEditor?' hk-cv-entry-form':'')} onSubmit={e=>{e.preventDefault();e.stopPropagation();if(!draft.values[fields[0][0]]?.trim())return;const next=draft.index===-1?[...rows,draft.values]:rows.map((v,i)=>i===draft.index?draft.values:v);onChange(next);setDraft(null)}}><div className="lb-fields">{fields.map((f,i)=>renderField(f,draft.values[f[0]],v=>setDraft(old=>({...old,values:{...old.values,[f[0]]:v}})),i===0))}</div><p className="lb-muted">{en?'Changes are applied to your draft. Save the full profile or document afterwards.':'Perubahan diterapkan pada draf. Simpan biodata atau dokumen setelah selesai.'}</p><div className="lb-row"><button type="button" className="lb-button lb-outline" onClick={()=>setDraft(null)}>{en?'Cancel':'Batal'}</button><button type="submit" className="lb-button">{en?'Apply':'Terapkan'}</button></div></form></LokerFormDialog>}
 </div>
}
