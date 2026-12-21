import test from 'node:test';
import assert from 'node:assert/strict';
import {IMAGE_WORKER,routedListingImage,fallbackListingImage} from '../src/lib/listingImageRouting.js';
const path='seller/listing/photo.jpg', base='https://example.supabase.co', direct=base+'/storage/v1/object/public/listing-images/'+path;
test('routes public image and preserves unsupported paths and rollback',()=>{assert.equal(routedListingImage(path,direct),IMAGE_WORKER+'/listing-images/'+path);assert.equal(routedListingImage(path,direct,'off'),direct);assert.equal(routedListingImage('../bad',direct),direct);});
test('fallback only applies once to worker image',()=>{const img={src:routedListingImage(path,direct)};fallbackListingImage({currentTarget:img},base);assert.equal(img.src,direct);fallbackListingImage({currentTarget:img},base);assert.equal(img.src,direct);});
