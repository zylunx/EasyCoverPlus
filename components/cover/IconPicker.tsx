'use client';

import React, { useState, useEffect } from 'react';
import { Icon } from '@iconify/react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Search, Loader2 } from 'lucide-react';

const FEATURED_ICONS = [
  'logos:react',
  'logos:nextjs-icon',
  'logos:typescript-icon',
  'logos:tailwindcss-icon',
  'logos:github-icon',
  'logos:twitter',
  'logos:google-icon',
  'logos:apple',
  'ph:star-fill',
  'ph:heart-fill',
  'ph:check-circle-fill',
  'ph:warning-fill',
  'mdi:home',
  'mdi:account',
  'mdi:cog',
  'mdi:bell',
  'fluent:emoji-smile-slight-24-filled',
  'fluent:weather-sunny-24-filled',
  'simple-icons:shadcnui',
  'simple-icons:vercel',
];

interface IconSearchResponse {
  icons?: string[];
}

// Simple debounce implementation inside the component for simplicity if we don't want a separate file
function useDebounceValue<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

interface IconPickerProps {
  value: string;
  onChange: (value: string) => void;
}

export function IconPicker({ value, onChange }: IconPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [icons, setIcons] = useState<string[]>(FEATURED_ICONS);
  const [loading, setLoading] = useState(false);

  const [failed, setFailed] = useState(false);
  const debouncedQuery = useDebounceValue(query.trim(), 300);

  useEffect(() => {
    if (!open || !debouncedQuery || debouncedQuery !== query.trim()) {
      return;
    }

    const controller = new AbortController();
    const searchIcons = async () => {
      setLoading(true);
      setFailed(false);
      try {
        const res = await fetch(
          `https://api.iconify.design/search?query=${encodeURIComponent(debouncedQuery)}&limit=50`,
          { signal: controller.signal },
        );
        if (!res.ok) throw new Error('Iconify unavailable');
        const data = (await res.json()) as IconSearchResponse;
        if (!controller.signal.aborted) setIcons(data.icons ?? []);
      } catch (error) {
        if (!controller.signal.aborted) {
          setFailed(true);
          setIcons([]);
          console.error('Failed to fetch icons:', error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void searchIcons();
    return () => controller.abort();
  }, [debouncedQuery, query, open]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-full justify-start text-left font-normal px-3">
          <div className="flex items-center gap-2 overflow-hidden">
            <Icon icon={value} className="w-5 h-5 flex-shrink-0" />
            <span className="truncate">{value || '选择图标...'}</span>
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[320px] p-0" align="start" collisionPadding={10}>
        <div className="p-4 pb-0">
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              aria-label="搜索图标"
              placeholder="搜索图标，例如 react、home"
              className="pl-8"
              value={query}
              onChange={(e) => {
                const nextQuery = e.target.value;
                setQuery(nextQuery);
                setFailed(false);
                setLoading(!!nextQuery.trim());
                if (!nextQuery.trim()) {
                  setIcons(FEATURED_ICONS);
                  setLoading(false);
                }
              }}
            />
          </div>
        </div>
        <ScrollArea className="h-[min(300px,40dvh)] p-4">
          {loading ? (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin mr-2" />
              加载中...
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-2">
              {icons.map((iconName) => (
                <button
                  key={iconName}
                  className={`p-2 rounded-md hover:bg-accent flex items-center justify-center transition-colors aspect-square ${value === iconName ? 'bg-accent ring-2 ring-primary' : ''}`}
                  onClick={() => {
                    onChange(iconName);
                    setOpen(false);
                  }}
                  aria-pressed={value === iconName}
                  aria-label={iconName}
                  title={iconName}
                >
                  <Icon icon={iconName} className="w-6 h-6" />
                </button>
              ))}
              {icons.length === 0 && (
                <div className="col-span-5 text-center py-8 text-sm text-muted-foreground">
                  {failed ? '图标服务暂时不可用，请稍后重试' : '没有匹配的图标，试试英文关键词'}
                </div>
              )}
            </div>
          )}
        </ScrollArea>
        <div className="p-2 border-t text-xs text-center text-muted-foreground bg-muted/50">
          Powered by Iconify
        </div>
      </PopoverContent>
    </Popover>
  );
}
