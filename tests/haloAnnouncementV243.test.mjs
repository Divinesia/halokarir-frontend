import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('announcement is rendered only through public header and remains within normal navbar flow',()=>{
 const gate=read('src/components/SiteOperationalUI.jsx'),chrome=read('src/components/StoreChrome.jsx'),banner=read('src/components/SiteAnnouncement.jsx');
 assert.match(gate,/<SiteAnnouncementContext.Provider value=\{announcement\}>/);
 assert.doesNotMatch(gate,/className="hk-announcement"/);
 assert.match(chrome,/<header className="lb-header hk-header"><SiteAnnouncement lang=\{lang\}\/>/);
 assert.match(gate,/\\\/admin\|\\\/dashboard\|\\\/account-settings/);
 assert.match(gate,/notice\.scope !== 'HOME'/);assert.match(gate,/pathname === '\/en'/);
 assert.match(gate,/notice\.start.*now >= Date\.parse\(notice\.start\)/);
 assert.match(gate,/notice\.end.*now <= Date\.parse\(notice\.end\)/);
 assert.match(gate,/setDismissed\(noticeKey\)/);assert.match(gate,/safeLink\(notice.link\)/);
 assert.match(banner,/if \(!title && !body\) return null/);assert.match(banner,/role="status"/);
 assert.match(banner,/onClick=\{notice.dismiss\}/);assert.match(banner,/noopener noreferrer/);
 assert.doesNotMatch(banner,/dangerouslySetInnerHTML/);
});
test('announcement has explicit responsive grid areas, word wrapping and 44px dismiss target',()=>{
 const css=read('src/styles/HaloProfessionalUI.css'),banner=read('src/components/SiteAnnouncement.jsx');
 assert.match(css,/\.hk-announcement-inner\{[^}]*minmax\(0,1fr\)/);
 assert.match(css,/\.hk-announcement-copy\{[^}]*overflow-wrap:anywhere/);
 assert.match(css,/\.hk-announcement-close\{[^}]*width:44px;height:44px/);
 assert.match(css,/grid-template-areas:"icon copy close" "\. cta close"/);
 assert.match(css,/\.dark \.hk-announcement/);assert.match(css,/\.hk-announcement :is\(a,button\):focus-visible/);
 assert.match(banner,/data-has-link=\{Boolean\(notice.link\)\}/);
});
