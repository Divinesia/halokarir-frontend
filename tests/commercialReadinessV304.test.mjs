import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../src/'+p,import.meta.url),'utf8');
test('sales readiness panel is guarded by existing admin page and refresh is accessible icon',()=>{const page=read('pages/AdminBusinessGrowth.jsx'),panel=read('components/HaloCommercialReadiness.jsx');assert.match(page,/if\(!access\)return/);assert.match(page,/<HaloCommercialReadiness key=\{accountKey\}/);assert.match(panel,/\/admin\/loker\/growth\/readiness/);assert.match(panel,/HaloIconButton icon="refresh" label=/);assert.match(panel,/tabIndex=\{0\}/);});
test('pricing differentiates offer requests from direct purchase without advertising guaranteed activation',()=>{const page=read('pages/LokerDiscovery.jsx'),premium=read('components/HaloPremium.jsx');assert.match(page,/premiumCheckoutEnabled===true/);assert.match(page,/HaloIconButton icon="copy" label=/);assert.match(premium,/checkoutEnabled\?/);assert.match(premium,/Ajukan penawaran/);assert.match(page,/Promo publikasi tidak berlaku untuk dokumen atau promosi premium/);});
