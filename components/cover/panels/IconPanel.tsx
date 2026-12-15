'use client';
import { useCoverStore } from '@/store/useCoverStore';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { ColorPicker } from '@/components/ui/color-picker';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { IconPicker } from '@/components/cover/IconPicker';
import { ImageSourceZone } from '@/components/cover/ImageSourceZone';
import { RotateCcw, ExternalLink } from 'lucide-react';
import { ResetButton, SliderWithInput, usePixelRange } from './Fields';
import React from 'react';

export default function IconPanel() {
  const store = useCoverStore();
  const pct = usePixelRange();
  const [activeTab, setActiveTab] = React.useState('picker');
  return (
    <div className="property-body">
      {' '}
      <div className="flex items-center justify-between">
        <Label>显示图标</Label>{' '}
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            title="复位图标位置"
            onClick={() => store.updateIcon({ x: 0, y: 0 })}
          >
            <RotateCcw className="h-3 w-3" />
          </Button>
          <Switch
            aria-label="显示图标"
            checked={store.icon.visible}
            onCheckedChange={(c) => store.updateIcon({ visible: c })}
          />
        </div>
      </div>
      {store.icon.visible && (
        <>
          <div className="flex items-center justify-between">
            <Label>图标层级</Label>
            <div className="flex gap-1">
              {(
                [
                  { value: 'left', label: '左侧' },
                  { value: 'front', label: '前面' },
                  { value: 'behind', label: '后面' },
                  { value: 'right', label: '右侧' },
                ] as const
              ).map((opt) => (
                <Button
                  key={opt.value}
                  variant={store.icon.placement === opt.value ? 'default' : 'outline'}
                  size="sm"
                  aria-pressed={store.icon.placement === opt.value}
                  className="h-8 text-xs px-2"
                  onClick={() => store.updateIcon({ placement: opt.value })}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </div>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="picker">选择图标</TabsTrigger>
              <TabsTrigger value="upload">上传图标</TabsTrigger>
            </TabsList>

            <TabsContent value="picker" className="space-y-2 mt-2">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label>搜索图标</Label>
                  <a
                    href="https://yesicon.app/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-muted-foreground flex items-center hover:text-primary hover:underline"
                  >
                    查找图标名称 <ExternalLink className="w-3 h-3 ml-0.5" />
                  </a>
                </div>
                <IconPicker
                  value={store.icon.name}
                  onChange={(v) => {
                    store.updateIcon({ name: v, customIconUrl: undefined }); // Clear custom icon when picking new one
                  }}
                />
                <div className="text-center pt-1">
                  <button
                    className="text-xs text-muted-foreground hover:text-primary hover:underline cursor-pointer"
                    onClick={() => setActiveTab('upload')}
                  >
                    没有找到想要的？手动上传！
                  </button>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="upload" className="space-y-2 mt-2">
              <div className="space-y-2">
                <Label>上传图片</Label>
                <ImageSourceZone
                  hasImage={Boolean(store.icon.customIconUrl)}
                  onImage={(url) => {
                    store.updateIcon({ customIconUrl: url, visible: true });
                    setActiveTab('upload');
                  }}
                />
                {store.icon.customIconUrl && (
                  <>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <Label className="text-xs">图片圆角 ({store.icon.customIconRadius}%)</Label>
                        <ResetButton onClick={() => store.updateIcon({ customIconRadius: 0 })} />
                      </div>
                      <Slider
                        aria-label="图片圆角"
                        value={[store.icon.customIconRadius]}
                        min={0}
                        max={100}
                        step={1}
                        onValueChange={(v) => store.updateIcon({ customIconRadius: v[0] })}
                      />
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-xs"
                      onClick={() => store.updateIcon({ customIconUrl: undefined })}
                    >
                      清除自定义图标 (使用默认图标)
                    </Button>
                  </>
                )}
              </div>
            </TabsContent>
          </Tabs>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <Label>大小 ({store.icon.size}px)</Label>
              <ResetButton onClick={() => store.updateIcon({ size: 300 })} />
            </div>
            <Slider
              aria-label="大小"
              value={[store.icon.size]}
              min={20}
              max={pct(1.5)}
              step={5}
              onValueChange={(v) => store.updateIcon({ size: v[0] })}
            />
          </div>
          <SliderWithInput
            label={`水平位置 (${store.icon.x})`}
            value={store.icon.x}
            min={-pct(0.5)}
            max={pct(0.5)}
            onChange={(v) => store.updateIcon({ x: v })}
          />
          <SliderWithInput
            label={`垂直位置 (${store.icon.y})`}
            value={store.icon.y}
            min={-pct(0.5)}
            max={pct(0.5)}
            onChange={(v) => store.updateIcon({ y: v })}
          />
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <Label>旋转 ({store.icon.rotation}°)</Label>
              <ResetButton onClick={() => store.updateIcon({ rotation: 0 })} />
            </div>
            <Slider
              aria-label="旋转"
              value={[store.icon.rotation]}
              min={0}
              max={360}
              step={1}
              onValueChange={(v) => store.updateIcon({ rotation: v[0] })}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label>图标着色</Label>
            <ColorPicker color={store.icon.color} onChange={(c) => store.updateIcon({ color: c })} />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="icon-shadow">阴影</Label>
            <Switch
              id="icon-shadow"
              checked={store.icon.shadow}
              onCheckedChange={(c) => store.updateIcon({ shadow: c })}
            />
          </div>
          {store.icon.shadow && (
            <div className="space-y-2 p-3 bg-muted/30 rounded-lg border">
              <div className="flex items-center justify-between">
                <Label className="text-xs">阴影颜色</Label>
                <ColorPicker
                  color={store.icon.shadowColor}
                  onChange={(c) => store.updateIcon({ shadowColor: c })}
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <Label className="text-xs">模糊 ({store.icon.shadowBlur}px)</Label>
                  <ResetButton onClick={() => store.updateIcon({ shadowBlur: 40 })} />
                </div>
                <Slider
                  aria-label="模糊"
                  value={[store.icon.shadowBlur]}
                  min={0}
                  max={pct(0.1)}
                  step={1}
                  onValueChange={(v) => store.updateIcon({ shadowBlur: v[0] })}
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <Label className="text-xs">垂直偏移 ({store.icon.shadowOffsetY}px)</Label>
                  <ResetButton onClick={() => store.updateIcon({ shadowOffsetY: 12 })} />
                </div>
                <Slider
                  aria-label="垂直偏移"
                  value={[store.icon.shadowOffsetY]}
                  min={-pct(0.05)}
                  max={pct(0.05)}
                  step={1}
                  onValueChange={(v) => store.updateIcon({ shadowOffsetY: v[0] })}
                />
              </div>
            </div>
          )}
          <details>
            <summary>容器形状与玻璃效果</summary>
            <div className="property-body">
              {' '}
              <div className="space-y-2">
                <Label>图标容器形状</Label>
                <Select
                  value={store.icon.bgShape}
                  onValueChange={(v) => store.updateIcon({ bgShape: v as typeof store.icon.bgShape })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="容器形状" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">无</SelectItem>
                    <SelectItem value="circle">圆形</SelectItem>
                    <SelectItem value="square">方形</SelectItem>
                    <SelectItem value="rounded-square">圆角矩形</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {store.icon.bgShape !== 'none' && (
                <>
                  <div className="flex items-center justify-between">
                    <Label>容器颜色</Label>
                    <ColorPicker
                      color={store.icon.bgColor}
                      onChange={(c) => store.updateIcon({ bgColor: c })}
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <Label>内边距 ({store.icon.padding}%)</Label>
                      <ResetButton onClick={() => store.updateIcon({ padding: 5 })} />
                    </div>
                    <Slider
                      aria-label="内边距"
                      value={[store.icon.padding]}
                      min={0}
                      max={100}
                      step={1}
                      onValueChange={(v) => store.updateIcon({ padding: v[0] })}
                    />
                  </div>
                  {store.icon.bgShape === 'rounded-square' && (
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <Label>容器圆角 ({store.icon.radius}%)</Label>
                        <ResetButton onClick={() => store.updateIcon({ radius: 44 })} />
                      </div>
                      <Slider
                        aria-label="容器圆角"
                        value={[store.icon.radius]}
                        min={0}
                        max={100}
                        step={1}
                        onValueChange={(v) => store.updateIcon({ radius: v[0] })}
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <Label>容器透明度 ({(store.icon.bgOpacity * 100).toFixed(0)}%)</Label>
                      <ResetButton onClick={() => store.updateIcon({ bgOpacity: 0.08 })} />
                    </div>
                    <Slider
                      aria-label="容器透明度"
                      value={[store.icon.bgOpacity]}
                      min={0}
                      max={1}
                      step={0.01}
                      onValueChange={(v) => store.updateIcon({ bgOpacity: v[0] })}
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <Label>容器模糊 ({store.icon.bgBlur}px)</Label>
                      <ResetButton onClick={() => store.updateIcon({ bgBlur: 22 })} />
                    </div>
                    <Slider
                      aria-label="容器模糊"
                      value={[store.icon.bgBlur]}
                      min={0}
                      max={pct(0.05)}
                      step={1}
                      onValueChange={(v) => store.updateIcon({ bgBlur: v[0] })}
                    />
                  </div>
                </>
              )}
            </div>
          </details>{' '}
        </>
      )}
    </div>
  );
}
