'use client';
import { useCoverStore } from '@/store/useCoverStore';
import { type ImgBedControlsHandle } from '@/components/cover/ImgBedControls';
import { toCanvas } from 'html-to-image';
import { compositeContainerBlur } from '@/lib/export-container-blur';
import { notify } from '@/components/studio/Notice';
import React from 'react';

export type ExportFormat = 'png' | 'webp' | 'avif';
type ExportSupport = 'checking' | 'native' | 'wasm' | 'unsupported';

export const EXPORT_FORMATS: ExportFormat[] = ['png', 'webp', 'avif'];

const EXPORT_MIME_TYPES: Record<ExportFormat, string> = {
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
};

const EXPORT_QUALITY = 0.95;
// AVIF 压缩效率高，略降质量可明显减小体积，对封面文字边缘影响有限。
const AVIF_EXPORT_QUALITY = 0.8;

let avifEncoderModulePromise: Promise<import('@jsquash/avif/codec/enc/avif_enc.js').AVIFModule> | null =
  null;

const loadAvifEncoder = async () => {
  if (!avifEncoderModulePromise) {
    avifEncoderModulePromise = Promise.all([
      import('@jsquash/avif/codec/enc/avif_enc.js'),
      import('@jsquash/avif/utils.js'),
    ])
      .then(([codec, utils]) => utils.initEmscriptenModule(codec.default))
      .catch((error) => {
        // A failed dynamic import (for example, a temporarily unavailable WASM
        // asset) must not poison every later export attempt.
        avifEncoderModulePromise = null;
        throw error;
      });
  }
  return avifEncoderModulePromise;
};

const canvasToBlob = (canvas: HTMLCanvasElement, format: ExportFormat): Promise<Blob> =>
  new Promise((resolve, reject) => {
    const mimeType = EXPORT_MIME_TYPES[format];
    const quality = format === 'avif' ? AVIF_EXPORT_QUALITY : EXPORT_QUALITY;
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`${format.toUpperCase()} encoder returned no data`));
          return;
        }

        // Unsupported encoders commonly fall back to PNG instead of throwing.
        // Never download that fallback with a misleading .webp/.avif extension.
        const actualMimeType = blob.type.split(';', 1)[0].toLowerCase();
        if (actualMimeType !== mimeType) {
          reject(
            new Error(
              `${format.toUpperCase()} encoding is not supported (returned ${actualMimeType || 'an unknown format'})`,
            ),
          );
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality,
    );
  });

const detectCanvasEncoder = async (format: ExportFormat): Promise<boolean> => {
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 2;
  const context = canvas.getContext('2d');
  if (!context) return false;

  // Use non-transparent pixels so the browser has to run a real encoder.
  context.fillStyle = '#ff00aa';
  context.fillRect(0, 0, canvas.width, canvas.height);
  try {
    await canvasToBlob(canvas, format);
    return true;
  } catch {
    return false;
  }
};

const canvasToAvifBlob = async (canvas: HTMLCanvasElement): Promise<Blob> => {
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) {
    throw new Error('Unable to read the rendered canvas for AVIF encoding');
  }

  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  // Load only the single-threaded codec. It works without COOP/COEP headers,
  // which makes it reliable on static hosting and avoids bundling worker code.
  const encoder = await loadAvifEncoder();
  const pixels = new Uint8Array(
    imageData.data.buffer as ArrayBuffer,
    imageData.data.byteOffset,
    imageData.data.byteLength,
  );
  const encoded = encoder.encode(pixels, imageData.width, imageData.height, {
    quality: Math.round(AVIF_EXPORT_QUALITY * 100),
    qualityAlpha: 90,
    denoiseLevel: 0,
    tileColsLog2: 0,
    tileRowsLog2: 0,
    speed: 6,
    subsample: 3, // YUV 4:4:4 keeps text and sharp coloured edges cleaner.
    chromaDeltaQ: false,
    sharpness: 0,
    enableSharpYUV: true,
    tune: 0,
    bitDepth: 8,
  });

  if (!encoded || encoded.byteLength === 0) {
    throw new Error('The AVIF WASM encoder returned no data');
  }

  // Embind may return a view backed by WASM memory. Copy it before the next
  // encoder call can grow or reuse that memory, then verify that the result is
  // an ISO BMFF file containing an AVIF-compatible brand.
  const encodedBytes = Uint8Array.from(encoded);
  const header = new TextDecoder('ascii').decode(encodedBytes.subarray(4, 32));
  if (encodedBytes.byteLength < 16 || !header.includes('ftyp') || !/avi[fs]/.test(header)) {
    throw new Error('The AVIF WASM encoder returned an invalid file');
  }
  const encodedBuffer = encodedBytes.buffer;
  return new Blob([encodedBuffer], { type: EXPORT_MIME_TYPES.avif });
};

const detectExportSupport = async (format: ExportFormat): Promise<ExportSupport> => {
  if (await detectCanvasEncoder(format)) return 'native';
  if (format !== 'avif' || typeof WebAssembly === 'undefined') return 'unsupported';

  // Do a real encode instead of treating the mere presence of WebAssembly as
  // AVIF support. This catches missing/blocked codec chunks before the button
  // is enabled and avoids an export that only fails after rendering the cover.
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 2;
  const context = canvas.getContext('2d');
  if (!context) return 'unsupported';
  context.fillStyle = '#ff00aa';
  context.fillRect(0, 0, canvas.width, canvas.height);

  try {
    await canvasToAvifBlob(canvas);
    return 'wasm';
  } catch (error) {
    console.error('AVIF WASM encoder self-check failed', error);
    return 'unsupported';
  }
};

const canvasToExportBlob = async (canvas: HTMLCanvasElement, format: ExportFormat): Promise<Blob> => {
  if (format !== 'avif') {
    return canvasToBlob(canvas, format);
  }

  // Prefer the browser encoder when present. Most Chromium-based browsers can
  // decode AVIF but cannot encode it, so use jSquash as the reliable fallback.
  try {
    return await canvasToBlob(canvas, 'avif');
  } catch (nativeError) {
    try {
      return await canvasToAvifBlob(canvas);
    } catch (wasmError) {
      console.error('Native and WASM AVIF encoding both failed', { nativeError, wasmError });
      throw new Error('AVIF 编码器加载或执行失败', { cause: wasmError });
    }
  }
};

const sanitizeExportFilename = (leftText: string, rightText: string) => {
  const normalize = (value: string) => value.replace(/[\r\n]+/g, ' ').trim();
  const combined = `${normalize(leftText)}${normalize(rightText)}`
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/[. ]+$/g, '')
    .trim();
  return Array.from(combined || 'east-cover-plus')
    .slice(0, 80)
    .join('');
};

type ExportLayerVisibility = {
  backdrop: boolean;
  text: boolean;
  icon: boolean;
};

const setExportLayerVisibility = (root: HTMLElement, visibility: ExportLayerVisibility) => {
  root
    .querySelectorAll<HTMLElement>('[data-cover-background-layer], [data-cover-inner-shadow-layer]')
    .forEach((element) => {
      element.style.visibility = visibility.backdrop ? 'visible' : 'hidden';
    });
  root.querySelectorAll<HTMLElement>('[data-cover-text-layer]').forEach((element) => {
    element.style.visibility = visibility.text ? 'visible' : 'hidden';
  });
  root.querySelectorAll<HTMLElement>('[data-cover-icon-source]').forEach((element) => {
    element.style.visibility = visibility.icon ? 'visible' : 'hidden';
    // backdrop-filter is intentionally replaced by deterministic canvas
    // compositing during export; leaving it in any pass triggers a large,
    // incorrectly clipped foreignObject filter in some browsers.
    element.style.backdropFilter = 'none';
    element.style.setProperty('-webkit-backdrop-filter', 'none');
  });
};

export function useExport() {
  const store = useCoverStore();
  const [exportSupport, setExportSupport] = React.useState<Record<ExportFormat, ExportSupport>>({
    png: 'checking',
    webp: 'checking',
    avif: 'checking',
  });
  const [exportingFormat, setExportingFormat] = React.useState<ExportFormat | null>(null);
  const imgBedRef = React.useRef<ImgBedControlsHandle>(null);

  React.useEffect(() => {
    let cancelled = false;
    const detectFormats = async () => {
      const results = await Promise.all(EXPORT_FORMATS.map(detectExportSupport));
      if (!cancelled) {
        setExportSupport(
          Object.fromEntries(EXPORT_FORMATS.map((format, index) => [format, results[index]])) as Record<
            ExportFormat,
            ExportSupport
          >,
        );
      }
    };

    void detectFormats();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleExport = async (format: ExportFormat) => {
    const node = document.getElementById('canvas-export-target');
    if (!node) return;
    if (exportSupport[format] === 'checking' || exportSupport[format] === 'unsupported') {
      notify(`当前浏览器无法运行 ${format.toUpperCase()} 编码器，请选择其他格式。`);
      return;
    }

    const width = node.clientWidth;
    const height = node.clientHeight;
    const options = {
      quality: 0.95,
      pixelRatio: 1,
      width,
      height,
      canvasWidth: width,
      canvasHeight: height,
      // Local uploads are data URLs and same-origin assets are stable. Avoid
      // mutating resource URLs, especially blob/data URLs, during export.
      cacheBust: false,
      // Fonts must be embedded in the cloned SVG or its metrics and glyphs can
      // differ from the live preview.
      skipFonts: false,
      filter: (n: HTMLElement) => !(n.classList && n.classList.contains('export-exclude')),
    };

    setExportingFormat(format);
    try {
      if (document.fonts) {
        await document.fonts.ready;
      }

      const images = Array.from(node.querySelectorAll('img'));
      await Promise.all(
        images.map(async (img) => {
          if (!img.complete) {
            await new Promise<void>((resolve, reject) => {
              img.addEventListener('load', () => resolve(), { once: true });
              img.addEventListener(
                'error',
                () => reject(new Error(`Failed to load image: ${img.alt || img.src}`)),
                { once: true },
              );
            });
          }
          // A failed image is already `complete`, so waiting for another load or
          // error event would leave export stuck forever.
          if (img.naturalHeight === 0) {
            throw new Error(`Failed to load image: ${img.alt || img.src}`);
          }
          if (typeof img.decode === 'function') {
            await img.decode();
          }
        }),
      );

      let canvas: HTMLCanvasElement;
      const containerShape = store.icon.bgShape;
      const needsContainerBlur =
        store.icon.visible && containerShape !== 'none' && store.icon.bgBlur > 0;

      if (!needsContainerBlur) {
        // Keep the common path to one render when there is no backdrop blur.
        canvas = await toCanvas(node as HTMLElement, options);
      } else {
        // Render an off-screen clone so the live preview never flickers while
        // the individual compositing layers are hidden and shown.
        const exportHost = document.createElement('div');
        Object.assign(exportHost.style, {
          position: 'fixed',
          left: `${-(width + 100)}px`,
          top: '0',
          width: `${width}px`,
          height: `${height}px`,
          pointerEvents: 'none',
        });

        const exportRoot = node.cloneNode(true) as HTMLElement;
        exportRoot.removeAttribute('id');
        Object.assign(exportRoot.style, {
          // Keep the node being serialized at the host's origin. Putting the
          // root itself at a negative coordinate makes html-to-image preserve
          // that offset inside the SVG and paints every layer off-canvas.
          position: 'relative',
          left: '0',
          top: '0',
          width: `${width}px`,
          height: `${height}px`,
          transform: 'none',
          transition: 'none',
          pointerEvents: 'none',
        });
        exportHost.appendChild(exportRoot);
        document.body.appendChild(exportHost);

        try {
          const iconElement = exportRoot.querySelector<HTMLElement>('[data-cover-icon-source]');
          if (!iconElement) throw new Error('Export icon layer is unavailable');

          const rootRect = exportRoot.getBoundingClientRect();
          const iconRect = iconElement.getBoundingClientRect();
          const scaleX = rootRect.width / width;
          const scaleY = rootRect.height / height;
          const centerX = (iconRect.left + iconRect.right) / 2;
          const centerY = (iconRect.top + iconRect.bottom) / 2;

          // Elements below a "behind" icon must not be sampled from text that
          // is painted above it. Front/inline icons sample the composed text.
          const textIsForeground = store.icon.placement === 'behind';
          setExportLayerVisibility(exportRoot, {
            backdrop: true,
            text: !textIsForeground,
            icon: false,
          });
          const backdropCanvas = await toCanvas(exportRoot, options);

          setExportLayerVisibility(exportRoot, {
            backdrop: false,
            text: false,
            icon: true,
          });
          const iconCanvas = await toCanvas(exportRoot, options);

          let foregroundCanvas: HTMLCanvasElement | null = null;
          if (textIsForeground) {
            setExportLayerVisibility(exportRoot, {
              backdrop: false,
              text: true,
              icon: false,
            });
            foregroundCanvas = await toCanvas(exportRoot, options);
          }

          canvas = compositeContainerBlur(backdropCanvas, iconCanvas, foregroundCanvas, {
            centerX: (centerX - rootRect.left) / scaleX,
            centerY: (centerY - rootRect.top) / scaleY,
            width: iconElement.offsetWidth,
            height: iconElement.offsetHeight,
            rotation: store.icon.rotation,
            shape: containerShape,
            radiusPercent: store.icon.radius,
            blur: store.icon.bgBlur,
          });
        } finally {
          exportHost.remove();
        }
      }
      const blob = await canvasToExportBlob(canvas, format);
      const objectUrl = URL.createObjectURL(blob);
      const filename = sanitizeExportFilename(store.text.leftContent, store.text.rightContent);
      const downloadName = `${filename}.${format}`;

      const link = document.createElement('a');
      link.download = downloadName;
      link.href = objectUrl;
      document.body.appendChild(link);
      try {
        link.click();
      } finally {
        link.remove();
        // Firefox may not have consumed the URL when click() returns. Revoking
        // it in the same task can intermittently produce an empty download.
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
      }

      // Local download always happens first; optional ImgBed upload is best-effort.
      notify(`${format.toUpperCase()} 已发起本地下载`);
      await imgBedRef.current?.maybeUpload(blob, downloadName, format);
    } catch (err) {
      console.error('Export failed', err);
      notify(`导出 ${format.toUpperCase()} 失败，请重试`);
    } finally {
      setExportingFormat(null);
    }
  };

  return { exportSupport, exportingFormat, imgBedRef, handleExport };
}
