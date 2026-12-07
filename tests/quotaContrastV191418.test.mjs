import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../src/'+p,import.meta.url),'utf8');
test('neutral quota amount has a scoped foreground and keeps the navy hero unchanged',()=>{
 const css=read('styles/LokerPublicationV1914.css'),brand=read('styles/loker-brand.css'),page=read('pages/LokerPublication.jsx');
 assert.match(css,/\.hk-quota-grid > \.lb-panel > \.lb-credit-amount\s*\{[^}]*color:var\(--lb-ink\)/);
 assert.match(brand,/\.lb-credit-amount\{[^}]*color:#fff/);
 assert.match(page,/className="hk-quota-grid"[\s\S]*?className="lb-panel"><p>\{label\}<\/p><strong className="lb-credit-amount">\{n\}/);
 assert.match(page,/className="lb-panel lb-credit-summary"[\s\S]*?className="lb-credit-amount"/);
 assert.match(page,/import '\.\.\/styles\/LokerPublicationV1914\.css'/);
});
