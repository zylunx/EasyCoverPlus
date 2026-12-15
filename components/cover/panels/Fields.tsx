'use client';
import { useDimensions } from '@/components/studio/dimensions';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { RotateCcw } from 'lucide-react';
import React from 'react';

// Helper component for Reset Button
export const ResetButton = ({
  onClick,
  tooltip = '重置',
}: {
  onClick: () => void;
  tooltip?: string;
}) => (
  <Button
    variant="ghost"
    size="icon"
    className="h-6 w-6 ml-2"
    onClick={onClick}
    title={tooltip}
    aria-label={tooltip}
  >
    <RotateCcw className="h-3 w-3" />
  </Button>
);

export const SliderWithInput = ({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
}: {
  label: string;
  value: number;
  onChange: (val: number) => void;
  min: number;
  max: number;
  step?: number;
}) => {
  const [draft, setDraft] = React.useState<string | null>(null);
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center">
        <Label className="text-[10px] text-muted-foreground">{label}</Label>
        <Input
          aria-label={label}
          type="number"
          value={draft ?? value}
          min={min}
          max={max}
          step={step}
          onBlur={() => setDraft(null)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
          }}
          onChange={(e) => {
            setDraft(e.target.value);
            const val = e.currentTarget.valueAsNumber;
            if (Number.isFinite(val)) onChange(Math.max(min, Math.min(max, val)));
          }}
          className="h-7 w-16 text-xs px-1 text-right"
        />
      </div>
      <Slider
        aria-label={label}
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(v) => onChange(v[0])}
      />
    </div>
  );
};

export function usePixelRange() {
  const { width, height } = useDimensions();
  return (fraction: number) => Math.max(1, Math.round(Math.max(width, height) * fraction));
}
