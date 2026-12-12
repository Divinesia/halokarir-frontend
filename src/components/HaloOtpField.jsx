import {useEffect,useRef} from 'react';
export default function HaloOtpField({value,onChange,label,autoComplete='one-time-code',autoSubmit=false,disabled=false}){
 const input=useRef(null),typed=useRef(false);
 useEffect(()=>{input.current?.focus();},[]);
 useEffect(()=>{if(autoSubmit&&typed.current&&value.length===6&&!disabled){typed.current=false;input.current?.form?.requestSubmit();}},[value,autoSubmit,disabled]);
 return <div className="hk-v7-otp" onClick={()=>input.current?.focus()}><input ref={input} aria-label={label} inputMode="numeric" autoComplete={autoComplete} required pattern="[0-9]{6}" maxLength={6} value={value} disabled={disabled} onChange={e=>{typed.current=true;onChange(e.target.value.replace(/[^0-9]/g,'').slice(0,6));}}/><div className="hk-v7-otp-cells" aria-hidden="true">{Array.from({length:6},(_,i)=><span key={i} data-current={i===Math.min(value.length,5)?'true':undefined}>{value[i]||''}</span>)}</div></div>
}
