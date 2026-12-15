'use client';
import { useCoverStore, RATIOS } from '@/store/useCoverStore';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { ColorPicker } from '@/components/ui/color-picker';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ImageSourceZone } from '@/components/cover/ImageSourceZone';
import { Maximize } from 'lucide-react';
import { ResetButton, usePixelRange } from './Fields';

export default function BackgroundPanel() {
  const store = useCoverStore();
  const pct = usePixelRange();
  const handleFit = (mode: 'contain' | 'cover') => {
    // We will simply reset scale to 1 and let user manually adjust if they want 'contain'.
    // But for 'cover', we try to calculate a scale that fills the canvas.

    if (mode === 'contain') {
      store.updateBackground({ positionX: 50, positionY: 50, rotation: 0, scale: 1 });
    } else {
      // Calculate scale to cover
      // 1. Get current canvas dimensions
      const activeRatios = RATIOS.filter((r) => store.selectedRatios.includes(r.label));
      if (activeRatios.length > 0 && store.background.imageUrl) {
        const maxWidth = Math.max(...activeRatios.map((r) => r.width));
        const maxHeight = Math.max(...activeRatios.map((r) => r.height));
        const canvasRatio = maxWidth / maxHeight;

        // 2. Get image dimensions
        const img = new Image();
        img.src = store.background.imageUrl;
        img.onload = () => {
          const imgRatio = img.naturalWidth / img.naturalHeight;

          let newScale = 1;
          if (imgRatio > canvasRatio) {
            // Image is wider than canvas: Scale based on Height
            // Contain logic makes width match canvas (if img wider? No.)
            // Let's revisit:
            // In 'contain' (object-fit), img is scaled so it fits inside.
            // If imgRatio > canvasRatio (Image is flatter):
            //   It hits the sides first. Width = CanvasWidth. Height = Width / imgRatio.
            //   To cover, we need Height = CanvasHeight.
            //   Scale = CanvasHeight / CurrentHeight = CanvasHeight / (CanvasWidth / imgRatio)
            //         = (CanvasHeight / CanvasWidth) * imgRatio = imgRatio / canvasRatio.
            newScale = imgRatio / canvasRatio;
          } else {
            // Image is taller than canvas:
            //   It hits top/bottom first. Height = CanvasHeight. Width = Height * imgRatio.
            //   To cover, we need Width = CanvasWidth.
            //   Scale = CanvasWidth / CurrentWidth = CanvasWidth / (CanvasHeight * imgRatio)
            //         = (CanvasWidth / CanvasHeight) / imgRatio = canvasRatio / imgRatio.
            newScale = canvasRatio / imgRatio;
          }

          // Apply with a slight buffer to avoid sub-pixel gaps
          store.updateBackground({
            positionX: 50,
            positionY: 50,
            rotation: 0,
            scale: newScale * 1.01,
          });
        };
        return; // Async update
      } else {
        store.updateBackground({ positionX: 50, positionY: 50, rotation: 0, scale: 1 });
      }
    }
  };

  return (
    <div className="property-body">
      {' '}
      <Tabs
        value={store.background.type}
        onValueChange={(v) => store.updateBackground({ type: v as 'solid' | 'image' | 'auto' })}
      >
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="solid">纯色背景</TabsTrigger>
          <TabsTrigger value="image">图片背景</TabsTrigger>
          <TabsTrigger value="auto">自动取色</TabsTrigger>
        </TabsList>

        <TabsContent value="solid" className="space-y-2 mt-2">
          <div className="flex items-center justify-between">
            <Label>颜色</Label>
            <ColorPicker
              color={store.background.color}
              onChange={(c) => store.updateBackground({ color: c })}
            />
          </div>
        </TabsContent>

        <TabsContent value="image" className="space-y-2 mt-2">
          <ImageSourceZone
            hasImage={Boolean(store.background.imageUrl)}
            onImage={(url) => {
              store.updateBackground({ type: 'image', imageUrl: url });
            }}
          />

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <Label>高斯模糊 ({store.background.blur}px)</Label>
              <ResetButton onClick={() => store.updateBackground({ blur: 0 })} />
            </div>
            <Slider
              aria-label="高斯模糊"
              value={[store.background.blur]}
              min={0}
              max={pct(0.05)}
              step={1}
              onValueChange={(v) => store.updateBackground({ blur: v[0] })}
            />
          </div>

          <div className="space-y-2 pt-2 border-t">
            <div className="flex items-center justify-between gap-1 flex-wrap">
              <Label className="text-xs font-semibold text-muted-foreground w-full mb-1">图片变换</Label>
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs flex-1"
                onClick={() => handleFit('contain')}
              >
                <Maximize className="w-3 h-3 mr-1" />
                适应
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs flex-1"
                onClick={() => handleFit('cover')}
              >
                <Maximize className="w-3 h-3 mr-1 rotate-90" />
                铺满
              </Button>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <Label className="text-xs">缩放 ({store.background.scale.toFixed(1)}x)</Label>
                <ResetButton onClick={() => store.updateBackground({ scale: 1 })} />
              </div>
              <Slider
                aria-label="缩放"
                value={[store.background.scale]}
                min={0.1}
                max={10}
                step={0.1}
                onValueChange={(v) => store.updateBackground({ scale: v[0] })}
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <Label className="text-xs">水平位置 ({store.background.positionX}%)</Label>
                <ResetButton onClick={() => store.updateBackground({ positionX: 50 })} />
              </div>
              <Slider
                aria-label="水平位置"
                value={[store.background.positionX]}
                min={-500}
                max={500}
                step={1}
                onValueChange={(v) => store.updateBackground({ positionX: v[0] })}
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <Label className="text-xs">垂直位置 ({store.background.positionY}%)</Label>
                <ResetButton onClick={() => store.updateBackground({ positionY: 50 })} />
              </div>
              <Slider
                aria-label="垂直位置"
                value={[store.background.positionY]}
                min={-500}
                max={500}
                step={1}
                onValueChange={(v) => store.updateBackground({ positionY: v[0] })}
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <Label className="text-xs">旋转 ({store.background.rotation}°)</Label>
                <ResetButton onClick={() => store.updateBackground({ rotation: 0 })} />
              </div>
              <Slider
                aria-label="旋转"
                value={[store.background.rotation]}
                min={0}
                max={360}
                step={1}
                onValueChange={(v) => store.updateBackground({ rotation: v[0] })}
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="auto" className="space-y-2 mt-2">
          <Tabs
            value={store.background.autoLightSide}
            onValueChange={(v) => store.updateBackground({ autoLightSide: v as 'left' | 'right' })}
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="left">浅色在左</TabsTrigger>
              <TabsTrigger value="right">浅色在右</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center justify-between gap-2 rounded-md border p-2">
              <Label className="text-xs">主色</Label>
              <span
                className="size-6 shrink-0 rounded-sm border"
                style={{ backgroundColor: store.background.autoPrimary }}
                title={store.background.autoPrimary}
              />
            </div>
            <div className="flex items-center justify-between gap-2 rounded-md border p-2">
              <Label className="text-xs">浅色</Label>
              <span
                className="size-6 shrink-0 rounded-sm border"
                style={{ backgroundColor: store.background.autoSecondary }}
                title={store.background.autoSecondary}
              />
            </div>
          </div>
        </TabsContent>
      </Tabs>
      <div className="flex items-center justify-between mt-2">
        <Label htmlFor="bg-shadow">背景阴影</Label>
        <Switch
          id="bg-shadow"
          checked={store.background.shadow}
          onCheckedChange={(c) => store.updateBackground({ shadow: c })}
        />
      </div>
      {store.background.shadow && (
        <div className="space-y-2 p-3 bg-muted/30 rounded-lg border mt-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs">阴影颜色</Label>
            <ColorPicker
              color={store.background.shadowColor}
              onChange={(c) => store.updateBackground({ shadowColor: c })}
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <Label className="text-xs">模糊 ({store.background.shadowBlur}px)</Label>
              <ResetButton onClick={() => store.updateBackground({ shadowBlur: 30 })} />
            </div>
            <Slider
              aria-label="模糊"
              value={[store.background.shadowBlur]}
              min={0}
              max={pct(0.2)}
              step={1}
              onValueChange={(v) => store.updateBackground({ shadowBlur: v[0] })}
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <Label className="text-xs">垂直偏移 ({store.background.shadowOffsetY}px)</Label>
              <ResetButton onClick={() => store.updateBackground({ shadowOffsetY: 10 })} />
            </div>
            <Slider
              aria-label="垂直偏移"
              value={[store.background.shadowOffsetY]}
              min={-pct(0.1)}
              max={pct(0.1)}
              step={1}
              onValueChange={(v) => store.updateBackground({ shadowOffsetY: v[0] })}
            />
          </div>
        </div>
      )}
    </div>
  );
}
