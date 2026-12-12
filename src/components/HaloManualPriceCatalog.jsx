import {Link} from './LokerPublicNavigation';
import '../styles/HaloManualPriceCatalog.css';
const money=n=>'Rp '+Number(n).toLocaleString('id-ID');
export default function ManualPriceCatalog({groups=[],en,to='/kontak'}){
 if(!groups.length)return null;
 return <section className="lb-panel hk-manual-prices" aria-labelledby="hk-manual-prices-title">
  <h2 id="hk-manual-prices-title">{en?'Social media & business services':'Media Sosial & Layanan Bisnis'}</h2>
  <p className="lb-muted">{en?'Reference prices for manually arranged services. Confirm the active channel, scope, schedule, availability and final price with our team before paying. Publication promo codes do not apply.':'Tarif acuan untuk layanan melalui penawaran. Konfirmasi kanal aktif, cakupan, jadwal, ketersediaan, dan harga akhir bersama tim sebelum membayar. Kode promo publikasi tidak berlaku.'}</p>
  {groups.map(g=><section className="hk-manual-group" key={g.id}><h3>{g.title[en?1:0]}</h3>{g.id==='reach'&&<p className="lb-muted">{en?'Only for extra placements not already included in normal distribution; eligible active portals only.':'Hanya untuk penempatan tambahan di luar distribusi reguler; terbatas pada portal aktif yang relevan.'}</p>}{g.id==='social-credits'&&<p className="lb-muted">{en?'Posting credits are managed by our team, separate from website credits.':'Kuota posting dicatat oleh tim, terpisah dari kuota website.'}</p>}<div className="hk-manual-grid">{g.rows.map(([name,nameEn,price,desc,descEn],i)=><article key={i} className="hk-manual-item"><h4>{en?nameEn:name}</h4><strong>{money(price)}</strong><p>{en?descEn:desc}</p></article>)}</div></section>)}
  <Link className="lb-button lb-outline" to={to}>{en?'Request an offer':'Ajukan Penawaran'}</Link>
 </section>;
}
