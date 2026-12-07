import {useEffect,useRef,useState} from 'react';
import {formulaPresets,normalizeFormula,MAX_FORMULA_LENGTH} from '../utils/lokerFormula.mjs';
import LokerEditorDialog from './LokerEditorDialog';
import {renderFormula} from '../utils/lokerMathRender';
export default function LokerFormulaPanel({initial,language,theme,onApply,onClose}){
 const en=language==='en',t=(id,english)=>en?english:id;
 const [latex,setLatex]=useState(initial?.latex||''),[display,setDisplay]=useState(initial?.display||false),[validated,setValidated]=useState(null);
 const preview=useRef(null);
 const valid=validated?.latex===latex&&validated?.display===display&&validated?.valid;
 useEffect(()=>{if(!preview.current)return;const timer=setTimeout(()=>setValidated({latex,display,valid:renderFormula(preview.current,latex,display)}),120);return()=>clearTimeout(timer);},[latex,display]);
 return <LokerEditorDialog title={t('Rumus matematika','Mathematical equation')} description={t('Tulis rumus LaTeX dan periksa hasilnya sebelum menyisipkan.','Write LaTeX and preview before inserting.')} language={language} theme={theme} onClose={onClose} footer={<><button type="button" onClick={onClose}>{t('Batal','Cancel')}</button><button className="lb-editor-dialog-primary" type="button" disabled={!valid||!normalizeFormula(latex)} onClick={()=>{if(renderFormula(preview.current,latex,display))onApply({latex:normalizeFormula(latex),display});else setValidated({latex,display,valid:false});}}>{t('Terapkan rumus','Apply equation')}</button></>}>
  <label>{t('Contoh rumus','Example equations')}<select value="" onChange={e=>{if(e.target.value)setLatex(e.target.value);}}><option value="">{t('Pilih contoh…','Choose an example…')}</option>{formulaPresets.map(([name,value])=><option key={name} value={value}>{name}</option>)}</select></label>
  <label>{t('Kode LaTeX','LaTeX source')}<textarea data-autofocus="true" dir="ltr" spellCheck={false} rows={4} maxLength={MAX_FORMULA_LENGTH} placeholder="\frac{a}{b}" value={latex} onChange={e=>setLatex(e.target.value)}/></label>
  <label>{t('Jenis tampilan','Display type')}<select value={display?'block':'inline'} onChange={e=>setDisplay(e.target.value==='block')}><option value="inline">{t('Dalam baris teks','Inline')}</option><option value="block">{t('Rumus terpisah','Display equation')}</option></select></label>
  <div className="lb-editor-dialog-preview"><strong>{t('Pratinjau rumus','Equation preview')}</strong><div className="lb-formula-preview" ref={preview} dir="ltr" aria-live="polite"/>{latex&&validated?.latex===latex&&validated?.display===display&&!valid&&<small role="alert">{t('Periksa sintaks LaTeX atau batas rumus.','Check LaTeX syntax or formula limits.')}</small>}</div>
 </LokerEditorDialog>;
}
