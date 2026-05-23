
/**
 * Get a random image from an array of images, or return the default image.
 * @param images Array of image URLs
 * @param defaultImage Default image URL to return if array is empty or undefined
 * @returns Random image URL or default image
 */
export function getRandomImage(images?: string[], defaultImage?: string): string {
    if (!images || images.length === 0) {
        return defaultImage || '';
    }

    // Safety check: filter out empty strings if any
    const validImages = images.filter(img => img && img.length > 0);

    if (validImages.length === 0) {
        return defaultImage || '';
    }

    const randomIndex = Math.floor(Math.random() * validImages.length);
    return validImages[randomIndex];
}

/**
 * Optimizes a TMDB image URL by replacing the size path parameter.
 * Automatically targets /original/ or other sizes if requested.
 * @param url The image URL to optimize
 * @param width The target width (e.g., 'w500', 'w780', 'w1280', 'original')
 * @returns The optimized image URL
 */
export function optimizeImageUrl(
    url: string | undefined | null,
    width: 'w300' | 'w500' | 'w780' | 'w1280' | 'original' = 'w500'
): string {
    if (!url) return '';

    // Convert KKPhim images to WebP via their proxy API
    if (url.includes('phimimg.com') && !url.includes('phimapi.com/image.php')) {
        return `https://phimapi.com/image.php?url=${encodeURIComponent(url)}`;
    }

    // Only optimize TMDB images
    if (!url.includes('image.tmdb.org')) {
        return url;
    }

    // Replace various TMDB sizes with the requested width
    return url.replace(/\/(original|w[0-9]+)\//, `/${width}/`);
}
