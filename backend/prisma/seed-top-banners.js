// Seed script: Insert 6 popular movies into top_banners table
// Run with: node prisma/seed-top-banners.js

async function seedTopBanners() {
    console.log('Fetching popular movies from API...');

    try {
        // Fetch popular movies from backend API
        const response = await fetch('http://localhost:3001/api/movies/popular?page=1');
        const data = await response.json();

        if (!data.success || !data.data) {
            console.error('Failed to fetch popular movies:', data);
            return;
        }

        const movies = data.data.slice(0, 6); // Take first 6 movies

        console.log(`Found ${movies.length} movies to seed...`);

        // For each movie, create a top banner via API
        // Note: This requires admin authentication, so we'll use Prisma directly
        // First, let's output the SQL INSERT statements

        console.log('\\n-- SQL INSERT statements for top_banners table:');
        console.log('DELETE FROM top_banners;\\n');

        for (let i = 0; i < movies.length; i++) {
            const movie = movies[i];
            const genres = movie.genres ? `ARRAY['${movie.genres.join("','")}']` : 'ARRAY[]::text[]';
            const releaseDate = movie.releaseDate ? `'${movie.releaseDate}'` : 'NULL';

            const sql = `INSERT INTO top_banners (id, "externalId", title, "originalTitle", "mediaType", description, "posterUrl", "backdropUrl", "logoUrl", "trailerUrl", "releaseDate", duration, rating, genres, "order", "isActive", "createdAt", "updatedAt") VALUES (
  gen_random_uuid(),
  '${movie.externalId || movie.id || ''}',
  '${(movie.title || '').replace(/'/g, "''")}',
  ${movie.originalTitle ? `'${movie.originalTitle.replace(/'/g, "''")}'` : 'NULL'},
  '${movie.mediaType || 'MOVIE'}',
  ${movie.description ? `'${movie.description.replace(/'/g, "''").substring(0, 500)}'` : 'NULL'},
  ${movie.posterUrl ? `'${movie.posterUrl}'` : 'NULL'},
  ${movie.backdropUrl ? `'${movie.backdropUrl}'` : 'NULL'},
  NULL,
  ${movie.trailerUrl ? `'${movie.trailerUrl}'` : 'NULL'},
  ${releaseDate},
  ${movie.duration || 'NULL'},
  ${movie.rating || 'NULL'},
  ${genres},
  ${i + 1},
  true,
  NOW(),
  NOW()
);`;

            console.log(sql);
            console.log('');
        }

        console.log('\\n✅ Copy the above SQL and run in Supabase SQL Editor!');

    } catch (error) {
        console.error('Failed to fetch movies:', error.message);
    }
}

seedTopBanners();
