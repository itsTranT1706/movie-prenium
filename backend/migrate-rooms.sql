-- Update existing rooms to have default timeline state values
UPDATE watch_together_rooms
SET 
  "syncState" = COALESCE("syncState", 'paused'),
  "videoTime" = COALESCE("videoTime", 0),
  "serverTime" = COALESCE("serverTime", EXTRACT(EPOCH FROM NOW()) * 1000),
  "playbackRate" = COALESCE("playbackRate", 1.0)
WHERE 
  "syncState" IS NULL 
  OR "videoTime" IS NULL 
  OR "serverTime" IS NULL 
  OR "playbackRate" IS NULL;
