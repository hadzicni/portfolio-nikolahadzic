'use client';

import * as React from 'react';
import { useTheme } from 'next-themes';
import { flushSync } from 'react-dom';

import { prefersReducedMotion } from '@/lib/glyph-field';

const DURATION = 650;

/** The middle of an element, or of the window without one. */
function centerOf(element?: Element | null) {
  if (!element) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}

/**
 * Switches the theme so that the new one spreads in a circle from `origin`.
 *
 * Browsers without view transitions, anyone who prefers reduced motion and a
 * switch that changes nothing on screen, such as from dark to a dark system
 * theme, get a plain switch.
 */
export function useThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();

  return React.useCallback(
    (theme: string, origin?: Element | null) => {
      const system = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      const unchanged = (theme === 'system' ? system : theme) === resolvedTheme;

      if (unchanged || !document.startViewTransition || prefersReducedMotion()) {
        setTheme(theme);
        return;
      }

      const { x, y } = centerOf(origin);
      const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      // Synchronously, so the new theme is on the page when the browser takes
      // its second picture.
      const transition = document.startViewTransition(() => flushSync(() => setTheme(theme)));

      transition.ready.then(
        () => {
          document.documentElement.animate(
            { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
            {
              duration: DURATION,
              easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
              pseudoElement: '::view-transition-new(root)',
            },
          );
        },
        // Skipped, for example by a second switch. The theme still changes.
        () => {},
      );
    },
    [resolvedTheme, setTheme],
  );
}
