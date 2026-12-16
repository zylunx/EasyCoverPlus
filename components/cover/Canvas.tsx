'use client';

import React, { useRef, useState, useEffect, useLayoutEffect } from 'react';
import { useCoverStore, RATIOS } from '@/store/useCoverStore';
import { Icon } from '@iconify/react';
import { extractAutoGradient } from '@/lib/color-extraction';
import { LiquidGlass } from '@/components/liquid-glass/LiquidGlass';
import {
  Grid2X2,
  Scan,
  Plus,
  Minus,
  Maximize,
  ChevronDown,
  Check,
  Image as ImageIcon,
} from 'lucide-react';

import { useDimensions } from '@/components/studio/dimensions';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface FittedTextProps {
  content: string;
  maxFontSize: number;
  autoFit: boolean;
  offsetX: number;
  offsetY: number;
  rotation: number;
  color: string;
  opacity: number;
  fontWeight: number;
  fontFamily: string;
  align: 'left' | 'center' | 'right';
  strokeWidth: number;
  strokeColor: string;
}

function FittedText({
  content,
  maxFontSize,
  autoFit,
  offsetX,
  offsetY,
  rotation,
  color,
  opacity,
  fontWeight,
  fontFamily,
  align,
  strokeWidth,
  strokeColor,
}: FittedTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const element = textRef.current;
    if (!container || !element) return;

    const fit = () => {
      element.style.fontSize = `${maxFontSize}px`;
      if (!autoFit) return;

      const availableWidth = Math.max(container.clientWidth - 32, 1);
      const naturalWidth = element.scrollWidth;
      if (naturalWidth > availableWidth) {
        element.style.fontSize = `${Math.max(12, (maxFontSize * availableWidth) / naturalWidth)}px`;
      }
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(container);
    document.fonts?.ready.then(fit);
    return () => observer.disconnect();
  }, [autoFit, content, fontFamily, fontWeight, maxFontSize]);

  return (
    <div
      ref={containerRef}
      data-cover-text-layer
      className="w-full min-w-0"
      style={{
        transform: `translate(${offsetX}px, ${offsetY}px) rotate(${rotation}deg)`,
        color,
        opacity,
        fontWeight,
        fontFamily,
        textAlign: align,
      }}
    >
      <span
        ref={textRef}
        className="inline-block whitespace-pre leading-tight"
        style={{
          fontSize: `${maxFontSize}px`,
          WebkitTextStroke: strokeWidth > 0 ? `${strokeWidth}px ${strokeColor}` : undefined,
        }}
      >
        {content}
      </span>
    </div>
  );
}

export default function Canvas({ frosted }: { frosted: boolean }) {
  const { selectedRatios, showRuler, text, icon, background } = useCoverStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  const [zoom, setZoom] = useState(1);
  const scale = fit * zoom;
  const viewport = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const pan = useRef({ x: 0, y: 0 });
  const dimensions = useDimensions();
  const [dockOffset, setDockOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dockDrag = useRef<{ x: number; offset: number; pointer: number } | null>(null);
  const dockLimit = () =>
    Math.max(0, ((viewport.current?.clientWidth ?? 0) - (dock.current?.offsetWidth ?? 0)) / 2 - 10);
  useLayoutEffect(() => {
    const area = viewport.current!;
    const resize = () => {
      const pad = area.clientWidth > 680 ? 64 : 24;
      setFit(
        Math.max(
          0.01,
          Math.min(
            (area.clientWidth - pad) / dimensions.width,
            (area.clientHeight - 20) / dimensions.height,
          ),
        ),
      );
      const limit = dockLimit();
      setDockOffset((x) => Math.min(limit, Math.max(-limit, x)));
    };
    const observer = new ResizeObserver(resize);
    observer.observe(area);
    observer.observe(dock.current!);
    resize();
    return () => observer.disconnect();
  }, [dimensions]);
  useLayoutEffect(() => {
    const el = viewport.current!;
    el.scrollTo((el.scrollWidth - el.clientWidth) / 2, (el.scrollHeight - el.clientHeight) / 2);
  }, [scale, dimensions]);

  useEffect(() => {
    if (background.type !== 'auto' || !icon.visible) return;

    let cancelled = false;
    let timeoutId: number | undefined;
    let sampleSequence = 0;
    const root = containerRef.current;
    if (!root) return;

    const sampleIcon = async () => {
      const sequence = sampleSequence;
      const source = root.querySelector<SVGSVGElement | HTMLImageElement>(
        '[data-cover-icon-source] svg, [data-cover-icon-source] img',
      );
      if (!source) return;

      try {
        const colors = await extractAutoGradient(source);
        const currentSource = root.querySelector<SVGSVGElement | HTMLImageElement>(
          '[data-cover-icon-source] svg, [data-cover-icon-source] img',
        );
        if (!colors || cancelled || sequence !== sampleSequence || currentSource !== source) return;
        const current = useCoverStore.getState().background;
        if (current.autoPrimary !== colors.primary || current.autoSecondary !== colors.secondary) {
          useCoverStore.getState().updateBackground({
            autoPrimary: colors.primary,
            autoSecondary: colors.secondary,
          });
        }
      } catch (error) {
        console.warn('Automatic icon color extraction failed', error);
      }
    };

    const scheduleSample = () => {
      sampleSequence += 1;
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(sampleIcon, 30);
    };
    const observer = new MutationObserver(scheduleSample);
    observer.observe(root, { childList: true, subtree: true });
    scheduleSample();

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      observer.disconnect();
    };
  }, [background.type, icon.color, icon.customIconUrl, icon.name, icon.visible]);

  // Helper to convert hex to rgba
  const hexToRgba = (hex: string, alpha: number) => {
    let r = 0,
      g = 0,
      b = 0;
    if (hex.length === 4) {
      r = parseInt(hex[1] + hex[1], 16);
      g = parseInt(hex[2] + hex[2], 16);
      b = parseInt(hex[3] + hex[3], 16);
    } else if (hex.length === 7) {
      r = parseInt(hex.slice(1, 3), 16);
      g = parseInt(hex.slice(3, 5), 16);
      b = parseInt(hex.slice(5, 7), 16);
    }
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  // Helper to render the Icon with its container settings
  const renderIcon = () => {
    const bgColor = icon.bgShape !== 'none' ? hexToRgba(icon.bgColor, icon.bgOpacity) : 'transparent';

    return (
      <div
        data-cover-icon-source
        className="flex items-center justify-center"
        style={{
          transform: `rotate(${icon.rotation}deg)`,
          filter: icon.shadow
            ? `drop-shadow(0 ${icon.shadowOffsetY}px ${icon.shadowBlur}px ${icon.shadowColor})`
            : 'none',
          boxShadow:
            icon.shadow && background.type === 'auto'
              ? `0 0 ${Math.round(icon.size * 0.28)}px ${hexToRgba(background.autoPrimary, 0.25)}, inset 0 0 ${Math.round(icon.size * 0.22)}px rgba(255,255,255,0.15)`
              : 'none',
          backgroundColor: bgColor,
          backdropFilter: icon.bgShape !== 'none' && icon.bgBlur > 0 ? `blur(${icon.bgBlur}px)` : 'none',
          WebkitBackdropFilter:
            icon.bgShape !== 'none' && icon.bgBlur > 0 ? `blur(${icon.bgBlur}px)` : 'none',
          padding: icon.bgShape !== 'none' ? `${(icon.size * icon.padding) / 100}px` : 0,
          borderRadius:
            icon.bgShape === 'circle'
              ? '50%'
              : icon.bgShape === 'rounded-square'
                ? `${icon.radius / 2}%`
                : icon.bgShape === 'square'
                  ? '0'
                  : '0',
        }}
      >
        {icon.customIconUrl ? (
          // A native image node is intentional: html-to-image clones it for export.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={icon.customIconUrl}
            alt="Custom Icon"
            className="w-full h-full object-contain"
            style={{
              width: `${icon.size}px`,
              height: `${icon.size}px`,
              borderRadius: `${icon.customIconRadius / 2}%`,
            }}
          />
        ) : (
          <Icon
            key={`${icon.name}-${icon.color}`}
            icon={icon.name}
            width={icon.size}
            height={icon.size}
            color={icon.color}
          />
        )}
      </div>
    );
  };

  // Helper to render Text
  const renderText = (
    content: string,
    offsetX: number = 0,
    offsetY: number = 0,
    align: 'left' | 'center' | 'right' = 'center',
  ) => (
    <FittedText
      content={content}
      maxFontSize={text.fontSize}
      autoFit={text.autoFit}
      offsetX={offsetX}
      offsetY={offsetY}
      rotation={text.rotation}
      color={text.color}
      opacity={text.opacity}
      fontWeight={text.fontWeight}
      fontFamily={text.font}
      align={align}
      strokeWidth={text.strokeWidth}
      strokeColor={text.strokeColor}
    />
  );

  // Layout: split text anchored to the canvas centerline.
  // Left half hosts left text, right half hosts right text;
  // per-side textAlign controls whether the inner text hugs the centerline.
  const renderAbsoluteIcon = () =>
    icon.visible && (icon.placement === 'front' || icon.placement === 'behind') ? (
      <div
        className="absolute top-1/2 left-1/2"
        style={{
          transform: `translate(calc(-50% + ${icon.x}px), calc(-50% + ${icon.y}px))`,
          zIndex: icon.placement === 'front' ? 20 : 5,
        }}
      >
        {renderIcon()}
      </div>
    ) : null;

  const renderInlineIcon = () =>
    icon.visible ? (
      <div className="flex-shrink-0" style={{ transform: `translate(${icon.x}px, ${icon.y}px)` }}>
        {renderIcon()}
      </div>
    ) : null;

  const isInline = icon.visible && (icon.placement === 'left' || icon.placement === 'right');

  const renderContent = () => (
    <div className="absolute inset-0 pointer-events-none">
      {renderAbsoluteIcon()}
      {isInline ? (
        <div className="absolute inset-0 flex items-center justify-center" style={{ zIndex: 10 }}>
          {icon.placement === 'left' && renderInlineIcon()}
          <div className="flex flex-1 min-w-0 items-center">
            <div
              className="w-1/2 min-w-0"
              style={{
                justifyContent:
                  text.leftAlign === 'left'
                    ? 'flex-start'
                    : text.leftAlign === 'right'
                      ? 'flex-end'
                      : 'center',
                display: 'flex',
              }}
            >
              {renderText(text.leftContent, text.leftOffsetX, text.leftOffsetY, text.leftAlign)}
            </div>
            <div
              className="w-1/2 min-w-0"
              style={{
                justifyContent:
                  text.rightAlign === 'left'
                    ? 'flex-start'
                    : text.rightAlign === 'right'
                      ? 'flex-end'
                      : 'center',
                display: 'flex',
              }}
            >
              {renderText(text.rightContent, text.rightOffsetX, text.rightOffsetY, text.rightAlign)}
            </div>
          </div>
          {icon.placement === 'right' && renderInlineIcon()}
        </div>
      ) : (
        <>
          <div
            className="absolute top-1/2 -translate-y-1/2 flex items-center"
            style={{
              left: 0,
              width: '50%',
              minWidth: 0,
              zIndex: 10,
              justifyContent:
                text.leftAlign === 'left'
                  ? 'flex-start'
                  : text.leftAlign === 'right'
                    ? 'flex-end'
                    : 'center',
            }}
          >
            {renderText(text.leftContent, text.leftOffsetX, text.leftOffsetY, text.leftAlign)}
          </div>
          <div
            className="absolute top-1/2 -translate-y-1/2 flex items-center"
            style={{
              left: '50%',
              width: '50%',
              minWidth: 0,
              zIndex: 10,
              justifyContent:
                text.rightAlign === 'left'
                  ? 'flex-start'
                  : text.rightAlign === 'right'
                    ? 'flex-end'
                    : 'center',
            }}
          >
            {renderText(text.rightContent, text.rightOffsetX, text.rightOffsetY, text.rightAlign)}
          </div>
        </>
      )}
    </div>
  );

  const autoGradientImage = (() => {
    if (background.type !== 'auto') return undefined;
    const [from, to] =
      background.autoLightSide === 'left'
        ? [background.autoSecondary, background.autoPrimary]
        : [background.autoPrimary, background.autoSecondary];
    return `linear-gradient(135deg, ${from} 0%, ${to} 100%)`;
  })();

  return (
    <section className="preview-stage" aria-label="封面实时预览">
      <div className="canvas-caption">
        <ImageIcon size={14} />
        {dimensions.width} × {dimensions.height} px
      </div>
      <div
        ref={viewport}
        className="preview-viewport"
        data-zoomed={zoom > 1}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse' && zoom > 1) {
            const el = e.currentTarget;
            el.setPointerCapture(e.pointerId);
            pan.current = { x: el.scrollLeft + e.clientX, y: el.scrollTop + e.clientY };
          }
        }}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse' && e.currentTarget.hasPointerCapture(e.pointerId))
            e.currentTarget.scrollTo(pan.current.x - e.clientX, pan.current.y - e.clientY);
        }}
      >
        <div
          className="scaled-page"
          style={{ width: dimensions.width * scale, height: dimensions.height * scale }}
        >
          <div
            ref={containerRef}
            style={{
              width: dimensions.width,
              height: dimensions.height,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
            className="cover-frame"
          >
            <div
              id="canvas-export-target"
              className="w-full h-full relative overflow-hidden flex flex-col items-center justify-center"
            >
              {/* Background Layer */}
              <div
                data-cover-background-layer
                className="absolute inset-0"
                style={{
                  backgroundColor: background.type === 'solid' ? background.color : '#ffffff',
                  backgroundImage: autoGradientImage,
                  borderRadius: `${background.radius}px`,
                }}
              >
                {background.type === 'image' && background.imageUrl && (
                  // A native image node is intentional: html-to-image clones it for export.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={background.imageUrl}
                    alt="Background"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                    style={{
                      filter: `blur(${background.blur}px)`,
                      transform: `scale(${background.scale}) translate(${background.positionX - 50}%, ${background.positionY - 50}%) rotate(${background.rotation}deg)`,
                      transformOrigin: 'center',
                    }}
                  />
                )}
              </div>

              {/* Inner Shadow Layer */}
              {background.shadow && (
                <div
                  data-cover-inner-shadow-layer
                  className="absolute inset-0 pointer-events-none z-0"
                  style={{
                    boxShadow: `inset 0 ${background.shadowOffsetY}px ${background.shadowBlur}px ${background.shadowColor}`,
                  }}
                />
              )}

              {/* Content Layer */}
              <div className="z-10 pointer-events-none">{renderContent()}</div>

              {/* Overlays / Guides Layer */}
              {selectedRatios.length > 1 &&
                selectedRatios.map((ratioLabel) => {
                  const ratio = RATIOS.find((r) => r.label === ratioLabel);
                  if (!ratio) return null;

                  // Calculate position to center it
                  const left = (dimensions.width - ratio.width) / 2;
                  const top = (dimensions.height - ratio.height) / 2;

                  return (
                    <div
                      key={ratioLabel}
                      className="ratio-guide absolute border border-dashed pointer-events-none flex items-start justify-start export-exclude"
                      style={{
                        width: ratio.width,
                        height: ratio.height,
                        left: left,
                        top: top,
                        zIndex: 50,
                      }}
                    >
                      <span className="ratio-guide-label text-xs px-2 py-1">{ratioLabel}</span>
                    </div>
                  );
                })}

              {/* Ruler Overlay */}
              {showRuler && (
                <div
                  className="absolute inset-0 pointer-events-none opacity-30 z-40 export-exclude"
                  style={{
                    backgroundImage:
                      'linear-gradient(90deg, #000 1px, transparent 1px), linear-gradient(0deg, #000 1px, transparent 1px)',
                    backgroundSize: '100px 100px',
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </div>
      <div
        ref={dock}
        className="preview-dock-position"
        style={{ transform: `translateX(${dockOffset}px)` }}
      >
        <LiquidGlass className="preview-dock" frosted={frosted} data-dragging={dragging}>
          <Popover>
            <PopoverTrigger className="dock-button ratio-trigger" aria-label="切换画布比例">
              <Scan size={17} />
              {selectedRatios.length > 1 ? `${selectedRatios.length} 项` : selectedRatios[0]}
              <ChevronDown size={12} />
            </PopoverTrigger>
            <PopoverContent
              side="top"
              collisionPadding={10}
              className="ratio-menu"
              aria-label="画布比例"
            >
              <strong>画布比例 · 可多选</strong>
              {RATIOS.map((r) => (
                <button
                  key={r.label}
                  aria-pressed={selectedRatios.includes(r.label)}
                  onClick={() => useCoverStore.getState().toggleRatio(r.label)}
                >
                  {r.label}
                  <small>
                    {r.width} × {r.height}
                  </small>
                  {selectedRatios.includes(r.label) && <Check size={14} />}
                </button>
              ))}
            </PopoverContent>
          </Popover>
          <span className="dock-divider" />
          <button
            className="dock-button"
            aria-label="显示标尺和网格"
            title="标尺 / 网格"
            aria-pressed={showRuler}
            onClick={() => useCoverStore.getState().setShowRuler(!showRuler)}
          >
            <Grid2X2 size={18} />
            <span className="dock-label">网格</span>
          </button>
          <span className="dock-divider" />
          <button
            className="dock-button"
            title="缩小"
            aria-label="缩小"
            disabled={zoom <= 0.5}
            onClick={() => setZoom((v) => Math.max(0.5, v - 0.25))}
          >
            <Minus size={16} />
          </button>
          <button className="dock-button zoom-value" title="恢复适应窗口" onClick={() => setZoom(1)}>
            {Math.round(scale * 100)}%
          </button>
          <button
            className="dock-button"
            title="放大"
            aria-label="放大"
            disabled={zoom >= 6}
            onClick={() => setZoom((v) => Math.min(6, v + 0.25))}
          >
            <Plus size={16} />
          </button>
          <button
            className="dock-button"
            title="适应窗口"
            aria-label="适应窗口"
            onClick={() => setZoom(1)}
          >
            <Maximize size={16} />
          </button>
          <button
            className="dock-handle"
            aria-label="移动悬浮工具栏，左右方向键移动，Home 复位"
            title="拖动工具栏"
            onKeyDown={(event) => {
              const limit = dockLimit();
              if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'Home') {
                event.preventDefault();
                setDockOffset((value) =>
                  event.key === 'Home'
                    ? 0
                    : Math.max(-limit, Math.min(limit, value + (event.key === 'ArrowRight' ? 16 : -16))),
                );
              }
              if (event.key === 'Escape') setDockOffset(0);
            }}
            onPointerDown={(event) => {
              dockDrag.current = { x: event.clientX, offset: dockOffset, pointer: event.pointerId };
              event.currentTarget.setPointerCapture(event.pointerId);
              setDragging(true);
            }}
            onPointerMove={(event) => {
              const drag = dockDrag.current;
              if (!drag || drag.pointer !== event.pointerId) return;
              const limit = dockLimit();
              setDockOffset(Math.max(-limit, Math.min(limit, drag.offset + event.clientX - drag.x)));
            }}
            onPointerUp={() => {
              dockDrag.current = null;
              setDragging(false);
            }}
            onPointerCancel={() => {
              if (dockDrag.current) setDockOffset(dockDrag.current.offset);
              dockDrag.current = null;
              setDragging(false);
            }}
            onLostPointerCapture={() => {
              if (dockDrag.current) setDockOffset(dockDrag.current.offset);
              dockDrag.current = null;
              setDragging(false);
            }}
          >
            <span />
            <span />
          </button>
        </LiquidGlass>
      </div>
    </section>
  );
}
