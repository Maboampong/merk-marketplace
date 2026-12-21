-- Run after deploying and testing the new upload code. Existing objects are not resized.
update storage.buckets set file_size_limit = 250000 where id = 'listing-images';
select id,file_size_limit from storage.buckets where id='listing-images';
