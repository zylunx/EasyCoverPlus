'use client';

import { HexColorPicker } from 'react-colorful';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface ColorPickerProps {
  color: string;
  onChange: (color: string) => void;
  label?: string;
}

export function ColorPicker({ color, onChange, label }: ColorPickerProps) {
  return (
    <div className="flex items-center gap-2">
      {label && <span className="text-sm font-medium">{label}</span>}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            aria-label={label ? `选择${label}` : '选择颜色'}
            variant="outline"
            className="min-w-24 h-9 px-2 gap-2 text-xs font-mono"
            title={color}
          >
            <span
              className="size-5 shrink-0 rounded-md ring-1 ring-border"
              style={{ backgroundColor: color }}
            />
            <span className="max-w-28 truncate">
              {color.startsWith('#') ? color.toUpperCase() : color}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-3">
          <HexColorPicker color={color} onChange={onChange} />
          <Input
            aria-label="颜色值"
            value={color}
            onChange={(e) => onChange(e.target.value)}
            className="mt-2 h-8 text-center"
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
