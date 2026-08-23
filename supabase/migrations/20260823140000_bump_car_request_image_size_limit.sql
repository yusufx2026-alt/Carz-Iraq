-- 10MB was tight for a full-resolution modern phone photo -- expo-image-picker's
-- `quality` compression is not reliably applied to every asset when
-- allowsMultipleSelection is on (the create-request wizard's reference-image
-- step), so an oversized pick was being rejected by Storage with an opaque
-- "problem uploading" error instead of a clear size message. The app now
-- checks asset.fileSize client-side before uploading (see
-- app/(customer)/requests/create.tsx), but this raises the bucket's own
-- ceiling to match that client-side check rather than leaving the two out of
-- sync.
update storage.buckets
set file_size_limit = 20971520
where id = 'car-request-images';
