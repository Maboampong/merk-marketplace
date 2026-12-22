import {canonicalCategory} from './categoryAliases.js';
import {matchScore} from './suggestions.js';
export const normalize = s => String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function rankListings(rows, query, category='All categories', location='All Ghana') {
 const categoryQuery=canonicalCategory(query); const isCategoryQuery=categoryQuery!==String(query||'').trim() || rows.some(p=>normalize(canonicalCategory(p.category))===normalize(query));
 const q=normalize(query).replace(/\b([a-z]) (\d+)/g,' $1$2').trim(), tokens=q.split(' ').filter(Boolean);
 const pool=rows.filter(p=>(category==='All categories'||canonicalCategory(p.category)===canonicalCategory(category))&&(location==='All Ghana'||[p.region,p.city,p.area].some(v=>normalize(v)===normalize(location))));
 const scored=pool.map(p=>{const t=normalize(p.title), c=normalize(p.category), d=normalize(p.description); const words=new Set(t.split(' ')); const hits=tokens.filter(w=>words.has(w)).length; const all=tokens.every(w=>words.has(w)||c.split(' ').includes(w)||d.split(' ').includes(w)); const score=!q?1:isCategoryQuery&&normalize(canonicalCategory(p.category))===normalize(categoryQuery)?900:t===q?1000:(` ${t} `).includes(` ${q} `)?800:hits===tokens.length?600:all&&hits>0?400:c===q?300:all?100:matchScore(q,t)>=250?matchScore(q,t)/4:0;return {p,score};}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
 const primary=scored[0]?canonicalCategory(scored[0].p.category):undefined; const matches=scored.map(x=>x.p); const ids=new Set(matches.map(p=>p.id));
 return {matches,similar:q&&primary?pool.filter(p=>canonicalCategory(p.category)===primary&&!ids.has(p.id)):[],primary};
}

export function availableCategories(rows,location='All Ghana',limit=7){const counts=new Map();for(const p of rows){if(location!=='All Ghana'&&![p.region,p.city,p.area].some(v=>normalize(v)===normalize(location)))continue;const name=canonicalCategory(p.category);if(name)counts.set(name,(counts.get(name)||0)+1);}return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,limit).map(([name])=>name);}
