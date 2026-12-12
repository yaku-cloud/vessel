'use client';

import { useEffect } from 'react';

/**
 * Backs the fixed header with an ink plate once the page moves (html
 * [data-header-backed], CSS in globals.css). Over the hero the header stays
 * transparent; everywhere else nothing bleeds through it.
 */
export function HeaderBackdrop() {
  useEffect(() => {
    const html = document.documentElement;
    let backed = false;
    const onScroll = () => {
      const next = window.scrollY > 8;
      if (next === backed) return;
      backed = next;
      if (next) html.dataset.headerBacked = 'true';
      else delete html.dataset.headerBacked;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      delete html.dataset.headerBacked;
    };
  }, []);
  return null;
}
