import katex from 'katex';
import 'katex/dist/katex.min.css';
import '../styles/LokerMath.css';
import {normalizeFormula,FORMULA_SELECTOR,MAX_FORMULAS} from './lokerFormula.mjs';
// No external resources, HTML commands, shared macros or executable content.
export function renderFormula(host,value,display=false){
 const latex=normalizeFormula(value);
 host.replaceChildren();
 if(!latex){host.textContent=String(value??'').slice(0,1200);return false;}
 try{
  katex.render(latex,host,{displayMode:!!display,throwOnError:true,trust:false,strict:'error',maxExpand:200,maxSize:12,output:'htmlAndMathml',macros:Object.create(null)});
  return true;
 }catch{host.textContent=latex;return false;}
}
export function renderArticleMath(root){
 const nodes=root.querySelectorAll(FORMULA_SELECTOR);
 for(const node of Array.from(nodes).slice(0,MAX_FORMULAS)){
  const latex=node.getAttribute('data-lb-latex');
  const block=node.getAttribute('data-lb-display')==='block';
  node.className=block?'lb-math lb-math-block':'lb-math';node.dir='ltr';
  renderFormula(node,latex,block);
 }
}
