import React,{useState} from 'react';
import {formatAmount} from '../lib/amount.js';
export default function AmountInput({value,onChange,...props}){
 const [local,setLocal]=useState('');const shown=value===undefined?local:formatAmount(value)??'';
 return <input {...props} type="text" inputMode="decimal" value={shown} onChange={e=>{const next=formatAmount(e.target.value);if(next===null)return;setLocal(next);onChange?.(next.replace(/,/g,''));}}/>;
}
