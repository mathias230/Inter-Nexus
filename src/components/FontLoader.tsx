'use client';

import { useEffect } from 'react';

const GOOGLE_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap';

export function FontLoader() {
  useEffect(() => {
    if (document.querySelector('link[data-interxi-fonts="1"]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = GOOGLE_FONTS_HREF;
    link.setAttribute('data-interxi-fonts', '1');
    document.head.appendChild(link);
  }, []);

  return null;
}
