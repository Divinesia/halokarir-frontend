import {lazy,Suspense} from 'react';
import {LoadingSkeleton} from './LoadingSkeleton';
const LokerRichTextEditor=lazy(()=>import('./LokerRichTextEditor'));
export default function LokerRichTextEditorLazy(props){
 return <Suspense fallback={<LoadingSkeleton kind="form" count={3} label={props.language==='en'?'Loading text editor…':'Memuat editor teks…'}/>}><LokerRichTextEditor {...props}/></Suspense>;
}
