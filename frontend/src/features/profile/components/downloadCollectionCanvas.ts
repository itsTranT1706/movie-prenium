import { toast } from 'sonner';

interface MovieItem {
    id: string;
    movie?: {
        id: string;
        title: string;
        posterUrl?: string;
        backdropUrl?: string;
        slug?: string;
    };
    isEmpty?: boolean;
}

// Helper to convert an image URL to a secure local Blob URL to avoid CORS issues on Canvas
async function getSafeImageUrl(url: string): Promise<string> {
    try {
        // Add random query param to bypass browser cache which often causes CORS issues on previously loaded images
        const bypassUrl = url.includes('?') ? `${url}&t=${Date.now()}` : `${url}?t=${Date.now()}`;
        const response = await fetch(bypassUrl, {
            mode: 'cors'
        });
        const blob = await response.blob();
        return URL.createObjectURL(blob);
    } catch (error) {
        console.error('CORS or fetch error for image:', url, error);
        // Fallback to original URL with bypass cache parameter
        return url.includes('?') ? `${url}&t=${Date.now()}` : `${url}?t=${Date.now()}`;
    }
}

function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = (e) => {
            console.error('Error loading image src:', src, e);
            reject(e);
        };
        img.src = src;
    });
}

export async function downloadCollectionAsImage(
    watchlistName: string,
    movies: any[],
    layoutMode: 'square' | 'vertical',
    user?: { id: string; name?: string; email?: string; avatar?: string }
): Promise<void> {
    const width = layoutMode === 'square' ? 1200 : 900;
    const height = layoutMode === 'square' ? 900 : 1850; // Increased height to fit wider small cards in 3 columns without bottom overflow

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        throw new Error('Could not get 2D context');
    }

    // 1. Draw Dark Gradient Background
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#0a0a0a');
    gradient.addColorStop(0.5, '#0e0e0e');
    gradient.addColorStop(1, '#050505');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Draw grid border decorations or ambient dots
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    ctx.strokeRect(15, 15, width - 30, height - 30);

    // 2. Load Logo and User Avatar
    let logoImg: HTMLImageElement | null = null;
    let avatarImg: HTMLImageElement | null = null;
    try {
        logoImg = await loadImage('/logo-phephim-remake.webp');
    } catch (e) {
        console.warn('Failed to load logo for watermark/empty cards:', e);
    }

    if (user) {
        try {
            const avatarUrl = user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`;
            const safeAvatarUrl = await getSafeImageUrl(avatarUrl);
            avatarImg = await loadImage(safeAvatarUrl);
        } catch (e) {
            console.warn('Failed to load user avatar:', e);
        }
    }

    // 3. Draw Header
    let textStartX = 50;
    
    // Draw Avatar if available
    if (avatarImg) {
        ctx.save();
        const avatarSize = 65;
        const avatarX = 50;
        const avatarY = 45;
        
        // Draw round avatar border glow
        ctx.beginPath();
        ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2 + 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fill();
        
        // Clip to circle
        ctx.beginPath();
        ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
        ctx.clip();
        
        ctx.drawImage(avatarImg, avatarX, avatarY, avatarSize, avatarSize);
        ctx.restore();
        
        textStartX = 135; // Shift text right
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(watchlistName.toUpperCase(), textStartX, 73);

    ctx.fillStyle = '#71717a'; // zinc-400
    ctx.font = '500 15px system-ui, -apple-system, sans-serif';
    const subtitleText = user?.name 
        ? `bộ sưu tập của ${user.name} • nơi lưu giữ những thước phim của tôi`
        : 'nơi lưu giữ những thước phim của tôi';
    ctx.fillText(subtitleText, textStartX, 102);

    // Draw Watermark Logo in header right
    if (logoImg) {
        const logoW = 140;
        const logoH = (logoImg.height / logoImg.width) * logoW;
        ctx.drawImage(logoImg, width - 50 - logoW, 45, logoW, logoH);
    }

    // 4. Fill slot up to 10
    const filledSlots: MovieItem[] = [...movies];
    while (filledSlots.length < 10) {
        filledSlots.push({ id: `empty-${filledSlots.length}`, isEmpty: true });
    }
    const targetSlots = filledSlots.slice(0, 10);

    // 5. Pre-load Images & Safe URLs to avoid CORS
    const loadedImages: (HTMLImageElement | null)[] = await Promise.all(
        targetSlots.map(async (slot, idx) => {
            if (slot.isEmpty || !slot.movie) return null;
            
            let posterPath = slot.movie.posterUrl;
            if (layoutMode === 'vertical' && idx === 0) {
                posterPath = slot.movie.backdropUrl || slot.movie.posterUrl;
            }

            if (!posterPath) return null;

            let finalUrl = posterPath;
            if (posterPath.startsWith('/')) {
                const wSize = (layoutMode === 'vertical' && idx === 0) ? 'w780' : 'w342';
                finalUrl = `https://image.tmdb.org/t/p/${wSize}${posterPath}`;
            }

            try {
                const safeUrl = await getSafeImageUrl(finalUrl);
                return await loadImage(safeUrl);
            } catch (err) {
                console.error('Failed to load image for index:', idx, err);
                return null;
            }
        })
    );

    // 6. Draw Grid items based on Layout Mode
    if (layoutMode === 'square') {
        // SQUARE GRID layout (6 columns) - Optimized to prevent bottom border overlap
        const startY = 160;
        const gap = 20;

        // Base card height and width computed to fit vertically inside 900px
        const rowH = 200; 
        const colW = Math.round(rowH / 1.5); // 133px (aspect ratio 2:3)

        // Total grid width = colW * 6 + gap * 5 = 798 + 100 = 898px. Cân giữa grid.
        const gridW = colW * 6 + gap * 5;
        const startX = Math.round((width - gridW) / 2); 

        for (let idx = 0; idx < 10; idx++) {
            const slot = targetSlots[idx];
            const isFirst = idx === 0;
            const numStr = String(idx + 1).padStart(2, '0');

            // Calculate bounding box on grid
            let itemX = 0;
            let itemY = 0;
            let itemW = 0;
            let itemH = 0;

            if (isFirst) {
                itemX = startX;
                itemY = startY;
                itemW = colW * 3 + gap * 2;
                itemH = rowH * 3 + gap * 2;
            } else {
                const smallIdx = idx - 1; // 0 to 8
                const col = 3 + (smallIdx % 3);
                const row = Math.floor(smallIdx / 3);

                itemX = startX + col * (colW + gap);
                itemY = startY + row * (rowH + gap);
                itemW = colW;
                itemH = rowH;
            }

            // Draw large number badge behind card top
            ctx.fillStyle = isFirst ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 255, 255, 0.2)';
            ctx.font = `900 ${isFirst ? '110px' : '55px'} system-ui, -apple-system, sans-serif`;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            
            const numOffsetHeaderY = isFirst ? 45 : 20;
            ctx.fillText(numStr, itemX, itemY - numOffsetHeaderY);

            // Draw Poster/Empty Card body
            const cardYOffset = isFirst ? 40 : 25;
            const drawY = itemY + cardYOffset;
            const drawH = itemH - cardYOffset;

            // Draw Card background & border
            ctx.save();
            ctx.beginPath();
            const radius = 8;
            ctx.roundRect(itemX, drawY, itemW, drawH, radius);
            ctx.clip();

            if (slot.isEmpty || !loadedImages[idx]) {
                // Empty placeholder with Logo
                ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
                ctx.fillRect(itemX, drawY, itemW, drawH);
                
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
                ctx.lineWidth = 1.5;
                ctx.setLineDash([6, 4]);
                ctx.strokeRect(itemX + 1, drawY + 1, itemW - 2, drawH - 2);
                ctx.setLineDash([]); // Reset dash

                if (logoImg) {
                    const iconW = Math.min(itemW * 0.6, 90);
                    const iconH = (logoImg.height / logoImg.width) * iconW;
                    ctx.globalAlpha = 0.15;
                    ctx.drawImage(logoImg, itemX + (itemW - iconW) / 2, drawY + (drawH - iconH) / 2, iconW, iconH);
                    ctx.globalAlpha = 1.0;
                } else {
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
                    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('TRỐNG', itemX + itemW / 2, drawY + drawH / 2);
                }
            } else {
                // Draw movie poster
                const img = loadedImages[idx]!;
                ctx.drawImage(img, itemX, drawY, itemW, drawH);
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
                ctx.lineWidth = 1;
                ctx.strokeRect(itemX, drawY, itemW, drawH);
            }
            ctx.restore();
        }
    } else {
        // VERTICAL GRID layout (3 columns) - Optimized to align small cards to first card width
        const startY = 160;
        const gap = 24;

        // First item size (full width backdrop, 16:9 aspect)
        const firstW = width - 120; // 780px
        const firstH = Math.round(firstW * (9 / 16)); // 439px
        const startXFirst = 60;

        // Base card height and width computed to align 3 columns to exactly firstW (780px)
        const colW = Math.round((firstW - gap * 2) / 3); // 244px
        const rowH = Math.round(colW * 1.5); // 366px (aspect ratio 2:3)

        const startXSmall = startXFirst; // Align to first card

        for (let idx = 0; idx < 10; idx++) {
            const slot = targetSlots[idx];
            const isFirst = idx === 0;
            const numStr = String(idx + 1).padStart(2, '0');

            let itemX = 0;
            let itemY = 0;
            let itemW = 0;
            let itemH = 0;

            if (isFirst) {
                itemX = startXFirst;
                itemY = startY;
                itemW = firstW;
                itemH = firstH;
            } else {
                const smallIdx = idx - 1; // 0 to 8
                const col = smallIdx % 3;
                const row = Math.floor(smallIdx / 3);

                // Start Y for columns grid is after the first card + gap + number badge spacing
                const colsStartY = startY + firstH + 50; 
                itemX = startXSmall + col * (colW + gap);
                itemY = colsStartY + row * (rowH + gap);
                itemW = colW;
                itemH = rowH;
            }

            // Draw large number badge behind card top
            ctx.fillStyle = isFirst ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 255, 255, 0.2)';
            ctx.font = `900 ${isFirst ? '90px' : '45px'} system-ui, -apple-system, sans-serif`;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            
            const numOffsetHeaderY = isFirst ? 35 : 18;
            ctx.fillText(numStr, itemX, itemY - numOffsetHeaderY);

            // Draw Poster/Empty Card body
            const cardYOffset = isFirst ? 30 : 20;
            const drawY = itemY + cardYOffset;
            const drawH = itemH - cardYOffset;

            // Draw Card background & border
            ctx.save();
            ctx.beginPath();
            const radius = 8;
            ctx.roundRect(itemX, drawY, itemW, drawH, radius);
            ctx.clip();

            if (slot.isEmpty || !loadedImages[idx]) {
                // Empty placeholder with Logo
                ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
                ctx.fillRect(itemX, drawY, itemW, drawH);
                
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
                ctx.lineWidth = 1.5;
                ctx.setLineDash([6, 4]);
                ctx.strokeRect(itemX + 1, drawY + 1, itemW - 2, drawH - 2);
                ctx.setLineDash([]); // Reset dash

                if (logoImg) {
                    const iconW = Math.min(itemW * 0.5, isFirst ? 180 : 100);
                    const iconH = (logoImg.height / logoImg.width) * iconW;
                    ctx.globalAlpha = 0.15;
                    ctx.drawImage(logoImg, itemX + (itemW - iconW) / 2, drawY + (drawH - iconH) / 2, iconW, iconH);
                    ctx.globalAlpha = 1.0;
                } else {
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
                    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('TRỐNG', itemX + itemW / 2, drawY + drawH / 2);
                }
            } else {
                // Draw movie poster or backdrop
                const img = loadedImages[idx]!;
                ctx.drawImage(img, itemX, drawY, itemW, drawH);
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
                ctx.lineWidth = 1;
                ctx.strokeRect(itemX, drawY, itemW, drawH);
            }
            ctx.restore();
        }
    }

    // 7. Trigger the PNG Download
    return new Promise<void>((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (!blob) {
                reject(new Error('Canvas to Blob failed'));
                return;
            }
            const blobUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = blobUrl;
            // File name formatting: watchlist-name-layout.png
            const safeName = watchlistName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
            link.download = `${safeName}-${layoutMode}.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            // Cleanup
            setTimeout(() => {
                URL.revokeObjectURL(blobUrl);
                resolve();
            }, 100);
        }, 'image/png');
    });
}
