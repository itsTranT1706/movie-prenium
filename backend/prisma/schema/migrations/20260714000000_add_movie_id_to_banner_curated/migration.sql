-- Add movieId FK to top_banners
ALTER TABLE top_banners ADD COLUMN IF NOT EXISTS movie_id TEXT REFERENCES movies(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS top_banners_movie_id_idx ON top_banners(movie_id);

-- Add movieId FK to curated_movies
-- ALTER TABLE curated_movies ADD COLUMN IF NOT EXISTS movie_id TEXT REFERENCES movies(id) ON DELETE SET NULL;
-- CREATE INDEX IF NOT EXISTS curated_movies_movie_id_idx ON curated_movies(movie_id);
