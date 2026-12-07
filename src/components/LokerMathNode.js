import {Node} from '@tiptap/core';
import {Plugin} from '@tiptap/pm/state';
import {normalizeFormula,MAX_FORMULAS} from '../utils/lokerFormula.mjs';
import {renderFormula} from '../utils/lokerMathRender';
export const LokerMathNode=Node.create({
 name:'lokerMath',group:'inline',inline:true,atom:true,selectable:true,draggable:true,marks:'',
 addProseMirrorPlugins(){return [new Plugin({filterTransaction(tr){if(!tr.docChanged)return true;let count=0;tr.doc.descendants(n=>{if(n.type.name==='lokerMath')count++;});return count<=MAX_FORMULAS;}})];},
 addAttributes(){return {latex:{default:'',rendered:false},display:{default:false,rendered:false}};},
 parseHTML(){return [{tag:'span[data-lb-latex]',getAttrs:el=>{const latex=normalizeFormula(el.getAttribute('data-lb-latex'));return latex?{latex,display:el.getAttribute('data-lb-display')==='block'}:false;}}];},
 renderHTML({node}){const latex=normalizeFormula(node.attrs.latex)||'';return ['span',{'data-lb-latex':latex,'data-lb-display':node.attrs.display?'block':'inline',dir:'ltr',class:node.attrs.display?'lb-math lb-math-block':'lb-math'},latex];},
 renderText({node}){return node.attrs.latex;},
 addNodeView(){return ({node})=>{const dom=document.createElement('span');dom.contentEditable='false';dom.dir='ltr';const update=n=>{if(n.type.name!=='lokerMath')return false;dom.className=n.attrs.display?'lb-math lb-math-block':'lb-math';dom.setAttribute('data-lb-latex',n.attrs.latex);dom.setAttribute('data-lb-display',n.attrs.display?'block':'inline');renderFormula(dom,n.attrs.latex,n.attrs.display);return true;};update(node);return {dom,update};};},
});
