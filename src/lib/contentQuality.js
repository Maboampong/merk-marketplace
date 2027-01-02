import {unpack,wordCount} from './listingQuality.js';
// Editorial heuristics, not Google requirements. Never automatically delete listings.
export const MIN_BROWSE_ITEMS=3;
export function qualityFlags(row){
 const {body,details}=unpack(String(row.description||''));
 const words=wordCount(body), distinct=new Set(body.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]).size;
 const flags=[];
 if(words<12||distinct<8)flags.push('Description needs more specific information');
 if(/(?:https?:\/\/|www\.|bit\.ly\/|t\.me\/)/i.test(body))flags.push('Review external links for spam or unsafe destinations');
 if(words>=12&&distinct/words<0.3)flags.push('Review repetitive description');
 if(!String(row.title||'').trim())flags.push('Missing title');
 return flags;
}
export function duplicateKey(row){return [row.seller_id,row.title,unpack(String(row.description||'')).body].map(x=>String(x||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()).join('|');}
export function browseEligible(rows){return new Set(rows.filter(x=>x.id).map(x=>x.id)).size>=MIN_BROWSE_ITEMS;}
