import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('public web loader adds one correct publisher script; private and installed routes excluded',()=>{
 for(const [path,app,expected] of [['/',false,1],['/?listing=abc',false,1],['/?page=search',false,1],['/?page=account',false,0],['/?panel=auth',false,0],['/reset-password',false,0],['/',true,0]]){
  const scripts=[];const ctx={URL,location:{href:'https://www.merkmarketplace.com'+path},window:{matchMedia:()=>({matches:app})},navigator:{},document:{referrer:'',querySelector:()=>scripts[0],createElement:()=>({}),head:{appendChild:s=>scripts.push(s)}}};
  vm.runInNewContext(read('public/merk-adsense.js'),ctx);vm.runInNewContext(read('public/merk-adsense.js'),ctx);assert.equal(scripts.length,expected);if(expected)assert.match(scripts[0].src,/client=ca-pub-5125385981259389$/);
 }
});
test('public templates use same publisher',()=>{assert.match(read('index.html'),/merk-adsense\.js/);for(const p of ['api/browse.js','public/guides/index.html','public/help/about.html'])assert.match(read(p),/adsbygoogle\.js\?client=ca-pub-5125385981259389/);});
