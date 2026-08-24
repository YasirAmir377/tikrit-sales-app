import React, { useEffect, useState } from 'react';
import appLogo from '../assets/images/tikrit_kalla_logo_1786226483598.jpg';

interface AppLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const AppLogo: React.FC<AppLogoProps> = ({ className = '', size = 'md' }) => {
  const [transparentSrc, setTransparentSrc] = useState<string | null>(null);

  // Sizing for free-standing transparent logo without square box constraint
  const sizeMap = {
    sm: 'h-10 sm:h-12 w-auto',
    md: 'h-16 sm:h-20 w-auto',
    lg: 'h-32 sm:h-40 w-auto',
    xl: 'h-48 sm:h-56 w-auto',
  };

  const dimensions = sizeMap[size] || sizeMap.md;

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = appLogo;
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = imageData.data;

          for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const maxVal = Math.max(r, g, b);

            // Turn black and dark background pixels completely transparent
            if (maxVal < 35) {
              data[i + 3] = 0;
            } else if (maxVal < 65) {
              // Smooth anti-aliased edge fading
              data[i + 3] = Math.floor(((maxVal - 35) / 30) * 255);
            }
          }
          ctx.putImageData(imageData, 0, 0);
          setTransparentSrc(canvas.toDataURL('image/png'));
        }
      } catch (e) {
        console.error('Failed to process transparent logo:', e);
      }
    };
  }, []);

  return (
    <div
      className={`relative inline-flex items-center justify-center transition-transform hover:scale-105 select-none shrink-0 ${dimensions} ${className}`}
    >
      <img
        src={transparentSrc || appLogo}
        alt="كالة تكريت - Tikrit Sales Logo"
        className="h-full w-auto object-contain filter drop-shadow-md"
        referrerPolicy="no-referrer"
      />
    </div>
  );
};
