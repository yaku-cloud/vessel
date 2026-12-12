'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { useRouter } from 'next/navigation';
import { pourTransition } from '@/components/transitions/PourTransition';
import { prefersReducedMotion } from '@/lib/reduced-motion';

type CommonProps = {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  rippleColor?: string;
  'data-cursor'?: string;
};

type LinkProps = CommonProps & {
  as?: 'link';
  href: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  /**
   * Scent accent. When set, clicking pours the screen full of that colour and
   * navigates under the cover; without it the link navigates as a normal Link.
   */
  pour?: string;
};

type ButtonProps = CommonProps & {
  as: 'button';
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  type?: 'button' | 'submit';
};

/**
 * A link or button that spawns a liquid ripple from the cursor entry point
 * on hover, and a larger ripple on click. Clips to the element's bounds,
 * so round/pill corners work naturally.
 */
export function RippleLink(props: LinkProps | ButtonProps) {
  const ref = useRef<HTMLElement>(null);
  const router = useRouter();
  const rippleColor = props.rippleColor ?? 'currentColor';

  const spawnRipple = (
    clientX: number,
    clientY: number,
    radius: number,
    duration: number,
    intensity: number
  ) => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) return;

    const rect = el.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.setAttribute('aria-hidden', 'true');

    const size = radius * 2 * intensity;
    Object.assign(ripple.style, {
      position: 'absolute',
      left: `${clientX - rect.left - (size / 2)}px`,
      top: `${clientY - rect.top - (size / 2)}px`,
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: '50%',
      background: rippleColor,
      pointerEvents: 'none',
      opacity: '0.32',
      transform: 'scale(0)',
      willChange: 'transform, opacity',
    });
    // First child, so the drop washes the background and not the label.
    el.insertBefore(ripple, el.firstChild);

    const anim = ripple.animate(
      [
        { transform: 'scale(0.2)', opacity: 0.32 },
        { transform: 'scale(1)', opacity: 0 },
      ],
      { duration, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
    );
    anim.onfinish = () => ripple.remove();
    anim.oncancel = () => ripple.remove();
  };

  const handleEnter = (e: React.PointerEvent) => {
    spawnRipple(e.clientX, e.clientY, 90, 700, 1);
  };

  const handleClick = (e: React.MouseEvent) => {
    spawnRipple(e.clientX, e.clientY, 100, 900, 1.6);
  };

  const baseStyle: React.CSSProperties = {
    position: 'relative',
    overflow: 'hidden',
    isolation: 'isolate',
    ...props.style,
  };

  if (props.as === 'button') {
    return (
      <button
        ref={ref as React.RefObject<HTMLButtonElement>}
        type={props.type ?? 'button'}
        className={props.className}
        style={baseStyle}
        data-cursor={props['data-cursor']}
        onPointerEnter={handleEnter}
        onClick={(e) => {
          handleClick(e);
          props.onClick?.(e);
        }}
      >
        {props.children}
      </button>
    );
  }

  const link = props;

  return (
    <Link
      href={link.href}
      ref={ref as React.RefObject<HTMLAnchorElement>}
      className={link.className}
      style={baseStyle}
      data-cursor={link['data-cursor']}
      data-cursor-label={link.pour ? 'Pour' : undefined}
      onPointerEnter={handleEnter}
      onClick={(e) => {
        handleClick(e);
        link.onClick?.(e);
        if (!link.pour || e.defaultPrevented) return;
        // Let the browser handle modified clicks (new tab, download, etc).
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        void pourTransition({
          origin: e.currentTarget,
          color: link.pour,
          navigate: () => router.push(link.href),
        });
      }}
    >
      {link.children}
    </Link>
  );
}
