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
  <p id={id+'-help'} className="lb-muted hk-checkout-help">{en?'Choose a payment method to view the applicable fees.':'Pilih metode pembayaran untuk melihat biaya dan total yang dihitung oleh sistem.'}</p>
  {groups.map(({category,options:items})=>{const Icon=category.icon||Wallet;return <div className="hk-payment-group" key={category.id}>
   <h4>{paymentCategoryLabel(category,lang)}</h4>
   <div className="hk-payment-cards">{items.map(o=><label key={o.method} className={'hk-payment-option'+(value===o.method?' is-selected':'')}>
    <Icon size={20} aria-hidden="true"/>
    <span className="hk-payment-label">{methodLabel(o,en)}</span>
    <input type="radio" name={id+'-method'} value={o.method} checked={value===o.method} onChange={()=>onChange(o.method)} />
   </label>)}</div>
  </div>})}
  {!groups.length&&<p className="lb-muted" role="status">{en?'No payment methods are currently available. Try again later or contact support.':'Metode pembayaran belum tersedia. Coba lagi nanti atau hubungi bantuan.'}</p>}
 </fieldset>;
}
