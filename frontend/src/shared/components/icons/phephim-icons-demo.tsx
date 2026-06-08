// ⚠️ DEMO ONLY — DO NOT IMPORT FROM PRODUCTION CODE ⚠️
//
// File này chứa các icon THỬ NGHIỆM, chỉ được phép import duy nhất từ
// `frontend/src/app/dev/icons/page.tsx` để trình bày preview.
//
// Quy tắc bắt buộc:
//   ❌ KHÔNG re-export file này qua `frontend/src/shared/components/icons/index.ts`
//   ❌ KHÔNG import các icon trong file này vào bất kỳ component production nào
//      (header, footer, watch player, movies, navbar, v.v.)
//   ✅ Chỉ dùng để hiển thị tại dev/icons để designer/dev xem trước và đánh giá.
//
// Khi muốn đưa một icon vào production:
//   1. Sao chép icon sang file `phephim-icons.tsx`
//   2. Cập nhật `getTooltipText` trong `dev/icons/page.tsx` nếu cần
//   3. Xóa icon tương ứng khỏi file demo này.

import React, { forwardRef } from 'react';
import { PhePhimIconProps } from './phephim-icons';

// Home Icon: House shape with subtle scale-up hover animation
export const HomeIcon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, ...props }, ref) => {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          .home-roof, .home-body { transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); transform-origin: 12px 12px; }
          svg:hover .home-roof { transform: scale(1.05); }
          svg:hover .home-body { transform: translateY(-1px); }
        `}</style>
        <path className="home-roof" d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline className="home-body" points="9,22 9,12 15,12 15,22" />
        <rect x="9" y="16" width="6" height="6" fill="currentColor" stroke="none" />
      </svg>
    );
  }
);
HomeIcon.displayName = 'HomeIcon';

// Notification Icon: Bell with animated ring pulse
export const NotificationIcon = forwardRef<SVGSVGElement, PhePhimIconProps>(
  ({ size = 24, className = '', strokeWidth = 2, ...props }, ref) => {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`phephim-icon ${className}`}
        {...props}
      >
        <style>{`
          @keyframes bell-pulse {
            0%, 100% { transform: scale(1); opacity: 1; }
            50% { transform: scale(1.05); opacity: 0.8; }
          }
          .bell-body { transition: transform 0.3s ease; }
          svg:hover .bell-body { animation: bell-pulse 0.8s ease-in-out; }
        `}</style>
        <path className="bell-body" d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-4.46 0" />
      </svg>
    );
  }
);
NotificationIcon.displayName = 'NotificationIcon';