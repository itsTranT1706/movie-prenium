-- Test script to create a movie for testing comments
-- Run this in your database to create a test movie

INSERT INTO movies (
  id,
  title,
  "mediaType",
  "createdAt",
  "updatedAt"
) VALUES (
  gen_random_uuid(),
  'Test Movie for Comments',
  'MOVIE',
  NOW(),
  NOW()
)
RETURNING id;

-- Copy the returned ID and use it as movieId when testing comments
