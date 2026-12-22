import test from 'node:test';import assert from 'node:assert/strict';import {rankListings,availableCategories} from '../src/lib/search.js';
const rows=[{id:1,title:'Samsung Galaxy S24',category:'Phones & Tablets',region:'Ashanti'},{id:2,title:'Apple iPhone XR',category:'Mobile Phones',region:'Ashanti'},{id:3,title:'Honda Accord',category:'Cars',region:'Greater Accra'}];
test('phone aliases find both categories',()=>{assert.deepEqual(rankListings(rows,'Mobile phones').matches.map(p=>p.id),[1,2]);assert.equal(rankListings(rows,'','Phones & Tablets').matches.length,2)});
test('shortcuts reflect available listings and region',()=>{assert.deepEqual(availableCategories(rows,'Ashanti'),['Phones & Tablets']);assert.deepEqual(availableCategories(rows,'Volta'),[])});
