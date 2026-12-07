import {useState} from 'react';
import LokerEditorDialog from './LokerEditorDialog';
import {normalizeTableOptions,TABLE_LIMITS} from '../utils/lokerEditorOptions.mjs';
export default function LokerTableDialog({language,theme,onApply,onClose}){
 const t=(id,en)=>language==='en'?en:id;
 const [rows,setRows]=useState('3'),[cols,setCols]=useState('3'),[header,setHeader]=useState(true);
 const options=normalizeTableOptions({rows,cols,withHeaderRow:header});
 return <LokerEditorDialog title={t('Sisipkan tabel','Insert table')} description={t('Atur ukuran tabel sebelum menyisipkannya ke konten.','Configure the table before inserting it.')} language={language} theme={theme} onClose={onClose} footer={<><button type="button" onClick={onClose}>{t('Batal','Cancel')}</button><button className="lb-editor-dialog-primary" type="button" disabled={!options} onClick={()=>options&&onApply(options)}>{t('Sisipkan tabel','Insert table')}</button></>}>
  <div className="lb-editor-dialog-grid"><label>{t('Jumlah baris','Rows')}<input data-autofocus="true" type="number" min="1" max={TABLE_LIMITS.rows} step="1" value={rows} onChange={e=>setRows(e.target.value)}/></label><label>{t('Jumlah kolom','Columns')}<input type="number" min="1" max={TABLE_LIMITS.cols} step="1" value={cols} onChange={e=>setCols(e.target.value)}/></label></div>
  <label className="lb-editor-dialog-check"><input type="checkbox" checked={header} onChange={e=>setHeader(e.target.checked)}/>{t('Gunakan baris pertama sebagai header','Use first row as header')}</label>
  <div className="lb-editor-dialog-preview"><strong>{t('Pratinjau tabel','Table preview')}</strong>{options?<><div className="lb-editor-table-preview" style={{gridTemplateColumns:`repeat(${Math.min(options.cols,8)},minmax(0,1fr))`}} aria-hidden="true">{Array.from({length:Math.min(options.rows,6)*Math.min(options.cols,8)},(_,i)=><span key={i} className={header&&i<Math.min(options.cols,8)?'is-header':''}/>)}</div><small>{options.rows} × {options.cols} · {options.rows*options.cols} {t('sel','cells')}{(options.rows>6||options.cols>8)&&` · ${t('Pratinjau dipersingkat','Preview shortened')}`}</small></>:<p role="alert">{t('Masukkan 1–20 baris dan 1–10 kolom.','Enter 1–20 rows and 1–10 columns.')}</p>}</div>
 </LokerEditorDialog>;
}
