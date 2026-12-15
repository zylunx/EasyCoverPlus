import { RATIOS, useCoverStore } from '@/store/useCoverStore';
import { useMemo } from 'react';

// All selected guides share a single output canvas.
export function useDimensions() {
  const selected = useCoverStore((s) => s.selectedRatios);
  return useMemo(() => {
    const active = RATIOS.filter((r) => selected.includes(r.label));
    return {
      width: Math.max(...active.map((r) => r.width)),
      height: Math.max(...active.map((r) => r.height)),
    };
  }, [selected]);
}
