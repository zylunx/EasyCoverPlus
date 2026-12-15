'use client';
import { useCoverStore } from '@/store/useCoverStore';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { ColorPicker } from '@/components/ui/color-picker';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  RotateCcw,
  Upload,
  HardDrive,
  Search,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Lock,
  Unlock,
  ArrowLeftRight,
  MoveRight,
} from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ResetButton, SliderWithInput, usePixelRange } from './Fields';
import { notify } from '@/components/studio/Notice';
import React from 'react';

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error(`Failed to read ${file.name}`));
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(file);
  });

const FONTS = [
  {
    name: 'MiSans (默认)',
    value: 'MiSans, sans-serif',
    weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
  },
  { name: 'Inter', value: 'Inter, sans-serif', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: 'HarmonyOS Sans', value: '"HarmonyOS Sans", sans-serif', weights: [100, 400, 700] },
  { name: '得意黑 (Smiley Sans)', value: 'SmileySans, sans-serif', weights: [400] },
  { name: 'OPPO Sans', value: 'OPPOSans, sans-serif', weights: [400] },
  {
    name: 'Geist Sans',
    value: 'var(--font-geist-sans), sans-serif',
    weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
  },
  {
    name: 'Geist Mono',
    value: 'var(--font-geist-mono), monospace',
    weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
  },
  { name: 'Arial', value: 'Arial, sans-serif', weights: [400, 700] },
  { name: 'Times New Roman', value: '"Times New Roman", serif', weights: [400, 700] },
  { name: 'Courier New', value: '"Courier New", monospace', weights: [400, 700] },
  { name: '微软雅黑', value: '"Microsoft YaHei", sans-serif', weights: [300, 400, 700] },
  { name: '黑体', value: 'SimHei, sans-serif', weights: [400] },
  { name: '楷体', value: 'KaiTi, serif', weights: [400] },
];

export default function TextPanel() {
  const store = useCoverStore();
  const pct = usePixelRange();
  const handleFontUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const fontName = `CustomFont_${Date.now()}`;
        const url = await readFileAsDataUrl(file);
        const font = new FontFace(fontName, `url(${url})`);
        await font.load();
        document.fonts.add(font);
        // FontFaceSet entries are not visible inside the standalone SVG
        // that html-to-image creates. Mirror the uploaded face as a CSS
        // rule so the exporter can discover and embed the exact font.
        const fontStyle = document.createElement('style');
        fontStyle.dataset.exportFont = fontName;
        fontStyle.textContent = `@font-face { font-family: "${fontName}"; src: url("${url}"); font-style: normal; }`;
        document.head.appendChild(fontStyle);
        store.updateText({ font: fontName });
      } catch (err) {
        console.error('Failed to load font', err);
        notify('字体加载失败，请尝试其他字体文件');
      }
    }
  };

  const [localFonts, setLocalFonts] = React.useState<
    { family: string; fullName: string; postscriptName: string }[]
  >([]);
  const [localFontsOpen, setLocalFontsOpen] = React.useState(false);
  const [localFontQuery, setLocalFontQuery] = React.useState('');
  const [localFontsLoading, setLocalFontsLoading] = React.useState(false);

  const isLocalFontApiSupported = React.useSyncExternalStore(
    () => () => undefined,
    () => 'queryLocalFonts' in window,
    () => false,
  );

  const handleLoadLocalFonts = async () => {
    if (!isLocalFontApiSupported) {
      notify(
        '当前浏览器不支持本地字体读取 API（需要 Chromium 系浏览器，且页面运行于 HTTPS 或 localhost）。',
      );
      return;
    }
    try {
      setLocalFontsLoading(true);
      type FontInfo = { family: string; fullName: string; postscriptName: string };
      const api: Window & { queryLocalFonts?: () => Promise<FontInfo[]> } = window;
      if (!api.queryLocalFonts) throw new Error('浏览器不支持本机字体');
      const fonts = await api.queryLocalFonts();
      // Deduplicate by family
      const seen = new Set<string>();
      const unique = fonts.filter((f) => {
        if (seen.has(f.family)) return false;
        seen.add(f.family);
        return true;
      });
      unique.sort((a, b) => a.family.localeCompare(b.family));
      setLocalFonts(unique);
      setLocalFontsOpen(true);
    } catch (err) {
      console.error('Failed to query local fonts', err);
      notify('读取本地字体失败：' + (err instanceof Error ? err.message : '未知错误'));
    } finally {
      setLocalFontsLoading(false);
    }
  };

  const handlePickLocalFont = (family: string) => {
    const value = `"${family}", sans-serif`;
    store.updateText({ font: value });
    setLocalFontsOpen(false);
    setLocalFontQuery('');
  };

  const [lockedAxes, setLockedAxes] = React.useState<Record<string, boolean>>({
    offsetX: true,
    offsetY: true,
  });
  // false = mirror (正反, default: left +X → right -X), true = same direction (正正, left +X → right +X)
  const [lockMode, setLockMode] = React.useState<Record<string, boolean>>({
    offsetX: false,
    offsetY: false,
  });
  const toggleLock = (key: string) => setLockedAxes((prev) => ({ ...prev, [key]: !prev[key] }));
  const toggleLockMode = (key: string) => setLockMode((prev) => ({ ...prev, [key]: !prev[key] }));

  const handleLeftOffsetChange = (axis: 'x' | 'y', val: number) => {
    const key = axis === 'x' ? 'offsetX' : 'offsetY';
    const pairedValue = lockMode[key] ? val : -val;
    if (axis === 'x') {
      store.updateText(
        lockedAxes[key] ? { leftOffsetX: val, rightOffsetX: pairedValue } : { leftOffsetX: val },
      );
    } else {
      store.updateText(
        lockedAxes[key] ? { leftOffsetY: val, rightOffsetY: pairedValue } : { leftOffsetY: val },
      );
    }
  };

  const handleRightOffsetChange = (axis: 'x' | 'y', val: number) => {
    const key = axis === 'x' ? 'offsetX' : 'offsetY';
    const pairedValue = lockMode[key] ? val : -val;
    if (axis === 'x') {
      store.updateText(
        lockedAxes[key] ? { rightOffsetX: val, leftOffsetX: pairedValue } : { rightOffsetX: val },
      );
    } else {
      store.updateText(
        lockedAxes[key] ? { rightOffsetY: val, leftOffsetY: pairedValue } : { rightOffsetY: val },
      );
    }
  };

  return (
    <div className="property-body">
      {' '}
      <div className="text-pair">
        <Label htmlFor="cover-text-left">左侧内容</Label>
        <Input
          id="cover-text-left"
          aria-label="左侧内容"
          value={store.text.leftContent}
          onChange={(e) => store.updateText({ leftContent: e.target.value })}
        />
        <Label htmlFor="cover-text-right">右侧内容</Label>
        <Input
          id="cover-text-right"
          aria-label="右侧内容"
          value={store.text.rightContent}
          onChange={(e) => store.updateText({ rightContent: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label>字体</Label>
        <div className="flex gap-2">
          <Select
            value={store.text.font.startsWith('CustomFont') ? 'custom' : store.text.font}
            onValueChange={(v) => {
              if (v !== 'custom') store.updateText({ font: v });
            }}
          >
            <SelectTrigger className="flex-1">
              <SelectValue placeholder="选择字体" />
            </SelectTrigger>
            <SelectContent>
              {FONTS.map((font) => (
                <SelectItem key={font.name} value={font.value} style={{ fontFamily: font.value }}>
                  {font.name}
                </SelectItem>
              ))}
              {store.text.font.startsWith('CustomFont') && (
                <SelectItem value="custom">自定义字体</SelectItem>
              )}
            </SelectContent>
          </Select>

          <div className="relative">
            <Input
              type="file"
              accept=".ttf,.otf,.woff,.woff2"
              className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
              onChange={handleFontUpload}
              title="上传字体"
            />
            <Button variant="outline" size="icon" className="w-10 px-0">
              <Upload className="h-4 w-4" />
            </Button>
          </div>

          <Popover open={localFontsOpen} onOpenChange={setLocalFontsOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="w-10 px-0"
                title={isLocalFontApiSupported ? '从本机字体中选择' : '当前浏览器不支持本地字体 API'}
                disabled={!isLocalFontApiSupported}
                onClick={(e) => {
                  if (localFonts.length === 0) {
                    e.preventDefault();
                    handleLoadLocalFonts();
                  }
                }}
              >
                {localFontsLoading ? (
                  <RotateCcw className="h-4 w-4 animate-spin" />
                ) : (
                  <HardDrive className="h-4 w-4" />
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[280px] p-0" align="end">
              <div className="p-2 border-b">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="搜索本机字体..."
                    className="pl-7 h-8 text-xs"
                    value={localFontQuery}
                    onChange={(e) => setLocalFontQuery(e.target.value)}
                  />
                </div>
                <div className="text-[10px] text-muted-foreground mt-1 px-1">
                  共 {localFonts.length} 个字体族
                </div>
              </div>
              <ScrollArea className="h-[280px]">
                <div className="p-1">
                  {localFonts
                    .filter(
                      (f) =>
                        !localFontQuery || f.family.toLowerCase().includes(localFontQuery.toLowerCase()),
                    )
                    .slice(0, 200)
                    .map((f) => (
                      <button
                        key={f.postscriptName || f.family}
                        className="w-full text-left px-2 py-1.5 text-sm rounded hover:bg-accent flex items-center justify-between gap-2"
                        onClick={() => handlePickLocalFont(f.family)}
                      >
                        <span className="truncate" style={{ fontFamily: `"${f.family}"` }}>
                          {f.family}
                        </span>
                      </button>
                    ))}
                  {localFonts.length === 0 && (
                    <div className="text-center text-xs text-muted-foreground py-6">
                      点击按钮加载本机字体
                    </div>
                  )}
                </div>
              </ScrollArea>
            </PopoverContent>
          </Popover>
        </div>
      </div>
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <Label>字重 ({store.text.fontWeight})</Label>
          <ResetButton onClick={() => store.updateText({ fontWeight: 800 })} />
        </div>
        <Slider
          aria-label="字重"
          value={[store.text.fontWeight]}
          min={100}
          max={900}
          step={1}
          onValueChange={(v) => store.updateText({ fontWeight: v[0] })}
        />
      </div>
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <Label>大小 ({store.text.fontSize}px)</Label>
          <ResetButton onClick={() => store.updateText({ fontSize: 250 })} />
        </div>
        <Slider
          aria-label="大小"
          value={[store.text.fontSize]}
          min={12}
          max={pct(1.5)}
          step={1}
          onValueChange={(v) => store.updateText({ fontSize: v[0] })}
        />
      </div>
      <div className="flex items-center justify-between">
        <Label htmlFor="text-auto-fit">自动适应</Label>
        <Switch
          id="text-auto-fit"
          checked={store.text.autoFit}
          onCheckedChange={(checked) => store.updateText({ autoFit: checked })}
        />
      </div>
      <div className="flex items-center justify-between">
        <Label>颜色</Label>
        <ColorPicker color={store.text.color} onChange={(c) => store.updateText({ color: c })} />
      </div>
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <Label>透明度 ({Math.round(store.text.opacity * 100)}%)</Label>
          <ResetButton onClick={() => store.updateText({ opacity: 0.5 })} />
        </div>
        <Slider
          aria-label="透明度"
          value={[store.text.opacity]}
          min={0}
          max={1}
          step={0.01}
          onValueChange={(value) => store.updateText({ opacity: value[0] })}
        />
      </div>
      <details>
        <summary>文字描边</summary>
        <div className="property-body">
          {' '}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <Label>描边宽度 ({store.text.strokeWidth}px)</Label>
              <ResetButton onClick={() => store.updateText({ strokeWidth: 0 })} />
            </div>
            <Slider
              aria-label="描边宽度"
              value={[store.text.strokeWidth]}
              min={0}
              max={pct(0.01)}
              step={0.5}
              onValueChange={(v) => store.updateText({ strokeWidth: v[0] })}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label>描边颜色</Label>
            <ColorPicker
              color={store.text.strokeColor}
              onChange={(c) => store.updateText({ strokeColor: c })}
            />
          </div>
        </div>
      </details>
      <details>
        <summary>对齐、位置与旋转</summary>
        <div className="property-body">
          {' '}
          <div className="space-y-3 p-3 bg-muted/30 rounded-lg border">
            <div className="flex items-center justify-between mb-1">
              <Label className="text-xs font-semibold">文字错位 / 分离</Label>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-[10px]"
                onClick={() =>
                  store.updateText({
                    leftOffsetX: 22,
                    leftOffsetY: 0,
                    rightOffsetX: -22,
                    rightOffsetY: 0,
                    leftAlign: 'center',
                    rightAlign: 'center',
                  })
                }
              >
                <RotateCcw className="h-3 w-3 mr-1" />
                重置
              </Button>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-semibold">左侧文字</Label>
              <div className="flex items-center justify-between">
                <Label className="text-[10px] text-muted-foreground">对齐</Label>
                <div className="flex gap-1">
                  {(['left', 'center', 'right'] as const).map((a) => {
                    const Icon = a === 'left' ? AlignLeft : a === 'center' ? AlignCenter : AlignRight;
                    return (
                      <Button
                        key={a}
                        variant={store.text.leftAlign === a ? 'default' : 'outline'}
                        size="icon"
                        className="h-6 w-6"
                        aria-label={`左侧文字${a === 'left' ? '左对齐' : a === 'right' ? '右对齐' : '居中'}`}
                        aria-pressed={store.text.leftAlign === a}
                        onClick={() => store.updateText({ leftAlign: a })}
                      >
                        <Icon className="h-3 w-3" />
                      </Button>
                    );
                  })}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <div className="flex-1">
                  <SliderWithInput
                    label="水平偏移"
                    value={store.text.leftOffsetX}
                    min={-pct(0.3)}
                    max={pct(0.3)}
                    onChange={(v) => handleLeftOffsetChange('x', v)}
                  />
                </div>
                <div className="flex flex-col items-center gap-0.5 mt-4">
                  <button
                    className="p-0.5 rounded hover:bg-accent"
                    onClick={() => toggleLock('offsetX')}
                    title={lockedAxes.offsetX ? '已锁定：左右水平同步' : '未锁定'}
                  >
                    {lockedAxes.offsetX ? (
                      <Lock className="h-3.5 w-3.5 text-primary" />
                    ) : (
                      <Unlock className="h-3.5 w-3.5 text-muted-foreground" />
                    )}
                  </button>
                  {lockedAxes.offsetX && (
                    <button
                      className="p-0.5 rounded hover:bg-accent"
                      onClick={() => toggleLockMode('offsetX')}
                      title={lockMode.offsetX ? '正正：同向移动' : '正反：镜像移动'}
                    >
                      {lockMode.offsetX ? (
                        <MoveRight className="h-3 w-3 text-primary" />
                      ) : (
                        <ArrowLeftRight className="h-3 w-3 text-primary" />
                      )}
                    </button>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <div className="flex-1">
                  <SliderWithInput
                    label="垂直偏移"
                    value={store.text.leftOffsetY}
                    min={-pct(0.3)}
                    max={pct(0.3)}
                    onChange={(v) => handleLeftOffsetChange('y', v)}
                  />
                </div>
                <div className="flex flex-col items-center gap-0.5 mt-4">
                  <button
                    className="p-0.5 rounded hover:bg-accent"
                    onClick={() => toggleLock('offsetY')}
                    title={lockedAxes.offsetY ? '已锁定：左右垂直同步' : '未锁定'}
                  >
                    {lockedAxes.offsetY ? (
                      <Lock className="h-3.5 w-3.5 text-primary" />
                    ) : (
                      <Unlock className="h-3.5 w-3.5 text-muted-foreground" />
                    )}
                  </button>
                  {lockedAxes.offsetY && (
                    <button
                      className="p-0.5 rounded hover:bg-accent"
                      onClick={() => toggleLockMode('offsetY')}
                      title={lockMode.offsetY ? '正正：同向移动' : '正反：镜像移动'}
                    >
                      {lockMode.offsetY ? (
                        <MoveRight className="h-3 w-3 text-primary" />
                      ) : (
                        <ArrowLeftRight className="h-3 w-3 text-primary" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-dashed">
              <Label className="text-xs font-semibold">右侧文字</Label>
              <div className="flex items-center justify-between">
                <Label className="text-[10px] text-muted-foreground">对齐</Label>
                <div className="flex gap-1">
                  {(['left', 'center', 'right'] as const).map((a) => {
                    const Icon = a === 'left' ? AlignLeft : a === 'center' ? AlignCenter : AlignRight;
                    return (
                      <Button
                        key={a}
                        variant={store.text.rightAlign === a ? 'default' : 'outline'}
                        size="icon"
                        className="h-6 w-6"
                        aria-label={`右侧文字${a === 'left' ? '左对齐' : a === 'right' ? '右对齐' : '居中'}`}
                        aria-pressed={store.text.rightAlign === a}
                        onClick={() => store.updateText({ rightAlign: a })}
                      >
                        <Icon className="h-3 w-3" />
                      </Button>
                    );
                  })}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <div className="flex-1">
                  <SliderWithInput
                    label="水平偏移"
                    value={store.text.rightOffsetX}
                    min={-pct(0.3)}
                    max={pct(0.3)}
                    onChange={(v) => handleRightOffsetChange('x', v)}
                  />
                </div>
                <div className="flex flex-col items-center gap-0.5 mt-4">
                  <button
                    className="p-0.5 rounded hover:bg-accent"
                    onClick={() => toggleLock('offsetX')}
                    title={lockedAxes.offsetX ? '已锁定：左右水平同步' : '未锁定'}
                  >
                    {lockedAxes.offsetX ? (
                      <Lock className="h-3.5 w-3.5 text-primary" />
                    ) : (
                      <Unlock className="h-3.5 w-3.5 text-muted-foreground" />
                    )}
                  </button>
                  {lockedAxes.offsetX && (
                    <button
                      className="p-0.5 rounded hover:bg-accent"
                      onClick={() => toggleLockMode('offsetX')}
                      title={lockMode.offsetX ? '正正：同向移动' : '正反：镜像移动'}
                    >
                      {lockMode.offsetX ? (
                        <MoveRight className="h-3 w-3 text-primary" />
                      ) : (
                        <ArrowLeftRight className="h-3 w-3 text-primary" />
                      )}
                    </button>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <div className="flex-1">
                  <SliderWithInput
                    label="垂直偏移"
                    value={store.text.rightOffsetY}
                    min={-pct(0.3)}
                    max={pct(0.3)}
                    onChange={(v) => handleRightOffsetChange('y', v)}
                  />
                </div>
                <div className="flex flex-col items-center gap-0.5 mt-4">
                  <button
                    className="p-0.5 rounded hover:bg-accent"
                    onClick={() => toggleLock('offsetY')}
                    title={lockedAxes.offsetY ? '已锁定：左右垂直同步' : '未锁定'}
                  >
                    {lockedAxes.offsetY ? (
                      <Lock className="h-3.5 w-3.5 text-primary" />
                    ) : (
                      <Unlock className="h-3.5 w-3.5 text-muted-foreground" />
                    )}
                  </button>
                  {lockedAxes.offsetY && (
                    <button
                      className="p-0.5 rounded hover:bg-accent"
                      onClick={() => toggleLockMode('offsetY')}
                      title={lockMode.offsetY ? '正正：同向移动' : '正反：镜像移动'}
                    >
                      {lockMode.offsetY ? (
                        <MoveRight className="h-3 w-3 text-primary" />
                      ) : (
                        <ArrowLeftRight className="h-3 w-3 text-primary" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <Label>旋转 ({store.text.rotation}°)</Label>
              <ResetButton onClick={() => store.updateText({ rotation: 0 })} />
            </div>
            <Slider
              aria-label="旋转"
              value={[store.text.rotation]}
              min={0}
              max={360}
              step={1}
              onValueChange={(v) => store.updateText({ rotation: v[0] })}
            />
          </div>
        </div>
      </details>
    </div>
  );
}
