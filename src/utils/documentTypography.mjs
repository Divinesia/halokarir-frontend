// PDF sizes are points, scaled relative to the displayed A4 width (595.28 pt).
export const families={DEFAULT:'Arial, "DejaVu Sans", sans-serif',TIMES:'"Times New Roman", "Liberation Serif", Times, serif',HELVETICA:'Helvetica, Arial, sans-serif',TIMES_NEW_ROMAN:'"Times New Roman", "Liberation Serif", serif',ARIAL:'Arial, "Liberation Sans", sans-serif',INTER:'Inter, "Inter Variable", sans-serif',OPEN_SANS:'"Open Sans", Arial, sans-serif',LIBERATION_SERIF:'"Liberation Serif", "Times New Roman", serif'};
export const letterSizes=[10,11,12];
export const documentFontKey=data=>Object.hasOwn(families,data?.fontFamily)?data.fontFamily:'DEFAULT';
export const fontSizePt=doc=>doc.type==='CV'?10.5:letterSizes.includes(doc.data?.fontSize)?doc.data.fontSize:12;
const relative=pt=>`${pt/595.28*100}cqw`;
export function typographyStyle(doc){return {'--doc-font':families[documentFontKey(doc.data)],'--doc-body-size':relative(fontSizePt(doc)),'--doc-heading-size':relative(doc.type==='CV'?12:fontSizePt(doc)),'--doc-title-size':relative(doc.type==='CV'?23:fontSizePt(doc)),'--doc-meta-size':relative(doc.type==='CV'?9:fontSizePt(doc)),'--doc-margin':`${(doc.type==='CV'?42:54)/595.28*100}%`};}
