'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type ComponentProps } from 'react';
import { createRefractionMap } from '@/lib/liquid-glass/optics';
import { cn } from '@/lib/utils';

type OpticalMap = NonNullable<ReturnType<typeof createRefractionMap>>;

export function LiquidGlass({ className, children, frosted = false, ...props }: ComponentProps<'div'> & { frosted?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = `glass-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [map, setMap] = useState<OpticalMap | null>(null);
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const transparency = matchMedia('(prefers-reduced-transparency: reduce)');
    // Generic CSS url() support is insufficient on Safari and Firefox.
    const chromium = /Chrome|Chromium|Edg/.test(navigator.userAgent) && !/Firefox|FxiOS|CriOS/.test(navigator.userAgent);
    const update = () => setSupported(chromium && CSS.supports('backdrop-filter', 'url(#filter)') && !transparency.matches);
    update();
    transparency.addEventListener('change', update);
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const width = element.clientWidth;
        const height = element.clientHeight;
        if (width < 1 || height < 1) return;
        const radius = parseFloat(getComputedStyle(element).borderTopLeftRadius) || 28;
        setMap(createRefractionMap(width, height, radius));
      });
    });
    observer.observe(element);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); transparency.removeEventListener('change', update); };
  }, []);
  const refracting = supported && !!map && !frosted;
  return (
    <div ref={ref} className={cn('liquid-glass', className)} data-material={refracting ? 'refracting' : 'frosted'} title={refracting ? undefined : '磨砂玻璃'} style={{ '--glass-filter': `url("#${id}")` } as CSSProperties} onPointerMove={(event) => {
      const bounds = event.currentTarget.getBoundingClientRect();
      event.currentTarget.style.setProperty('--glint-x', `${(event.clientX - bounds.left) / bounds.width * 100}%`);
    }} {...props}>
      {refracting && map && <svg className="glass-filter-defs" aria-hidden="true" width="0" height="0">
        <defs><filter id={id} x="-10%" y="-30%" width="120%" height="160%" colorInterpolationFilters="sRGB">
          <feImage href={map.src} x="0" y="0" width={map.width} height={map.height} result="rim" preserveAspectRatio="none" />
          <feDisplacementMap in="SourceGraphic" in2="rim" scale={map.scale} xChannelSelector="R" yChannelSelector="G" />
        </filter></defs>
      </svg>}
      {children}
    </div>
  );
}
