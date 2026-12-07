import {useId} from 'react';
import {Wallet} from 'lucide-react';
import {PAYMENT_CATEGORIES,paymentCategoryLabel,paymentMethodLabel} from '../utils/paymentCatalog';

import {groupCheckoutMethods} from '../utils/checkoutMethods.mjs';
const otherCategory={id:'other',title:{id:'Metode lainnya',en:'Other methods'},icon:Wallet};

function methodLabel(option,en){
 if(option.type==='MANUAL'||!en)return option.label;
 const translated=paymentMethodLabel(option.method,'en');
 return translated===option.method?option.label:translated;
}
export default function CheckoutPaymentMethods({options,value,onChange,disabled=false,en=false}){
 const id=useId(),groups=groupCheckoutMethods(options,PAYMENT_CATEGORIES,otherCategory),lang=en?'en':'id';
 return <fieldset className="hk-payment-methods" disabled={disabled} aria-describedby={id+'-help'}>
  <legend>{en?'Payment method':'Metode Pembayaran'}</legend>
  <p id={id+'-help'} className="lb-muted hk-checkout-help">{en?'Choose an available payment channel. Fees are calculated by the server.':'Pilih kanal pembayaran yang tersedia. Biaya dihitung oleh sistem.'}</p>
  {groups.map(({category,options:items})=>{const Icon=category.icon||Wallet;return <div className="hk-payment-group" key={category.id}>
   <h4>{paymentCategoryLabel(category,lang)}</h4>
   <div className="hk-payment-cards">{items.map(o=><label key={o.method} className={'hk-payment-option'+(value===o.method?' is-selected':'')}>
    <Icon size={20} aria-hidden="true"/>
    <span className="hk-payment-label">{methodLabel(o,en)}</span>
    <input type="radio" name={id+'-method'} value={o.method} checked={value===o.method} onChange={()=>onChange(o.method)} />
   </label>)}</div>
  </div>})}
  {!groups.length&&<p className="lb-muted" role="status">{en?'No payment methods enabled.':'Belum ada metode pembayaran aktif.'}</p>}
 </fieldset>;
}
