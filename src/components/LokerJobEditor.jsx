import LokerRichTextEditor from './LokerRichTextEditorLazy';
export default function LokerJobEditor({value,onChange,label,en,disabled=false}){
 return <div className="lb-job-editor"><span className="lb-job-editor-label">{label}</span><LokerRichTextEditor mode="job" disabled={disabled} language={en?'en':'id'} data={value} config={{placeholder:label}} onChange={(_,editor)=>onChange(editor.getData())}/></div>;
}
