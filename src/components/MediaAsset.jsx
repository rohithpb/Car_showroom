import React, { useEffect, useState } from 'react';
import { resolveMediaUrl } from '../services/mediaStorage';

export function useResolvedMedia(src) {
  const [resolved, setResolved] = useState(() =>
    src && !src.startsWith('idb://') ? src : ''
  );

  useEffect(() => {
    let active = true;
    if (!src) {
      setResolved('');
      return undefined;
    }
    if (!src.startsWith('idb://')) {
      setResolved(src);
      return undefined;
    }
    resolveMediaUrl(src).then((url) => {
      if (active) setResolved(url);
    });
    return () => {
      active = false;
    };
  }, [src]);

  return resolved;
}

export function ResolvedImage({ src, alt, className, ...props }) {
  const resolved = useResolvedMedia(src);
  if (!resolved) {
    return (
      <div
        className={`bg-[#0e1118] flex items-center justify-center text-[10px] font-mono text-gray-500 ${
          className || ''
        }`}
      >
        NO IMAGE
      </div>
    );
  }
  return <img src={resolved} alt={alt} className={className} {...props} />;
}
