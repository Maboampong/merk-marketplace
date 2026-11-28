import {matchScore} from './suggestions.js';
export const normalize = s => String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function rankListings(rows, query, category='All categories', location='All Ghana') {
 const q=normalize(query).replace(/\b([a-z]) (\d+)/g,' $1$2').trim(), tokens=q.split(' ').filter(Boolean);
 const pool=rows.filter(p=>(category==='All categories'||p.category===category)&&(location==='All Ghana'||[p.region,p.city,p.area].some(v=>normalize(v)===normalize(location))));
 const scored=pool.map(p=>{const t=normalize(p.title), c=normalize(p.category), d=normalize(p.description); const words=new Set(t.split(' ')); const hits=tokens.filter(w=>words.has(w)).length; const all=tokens.every(w=>words.has(w)||c.split(' ').includes(w)||d.split(' ').includes(w)); const score=!q?1:t===q?1000:(` ${t} `).includes(` ${q} `)?800:hits===tokens.length?600:all&&hits>0?400:c===q?300:all?100:matchScore(q,t)>=250?matchScore(q,t)/4:0;return {p,score};}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
 const primary=scored[0]?.p.category; const matches=scored.filter(x=>!q||x.p.category===primary).map(x=>x.p); const ids=new Set(matches.map(p=>p.id));
 return {matches,similar:q&&primary?pool.filter(p=>p.category===primary&&!ids.has(p.id)):[],primary};
}
