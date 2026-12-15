'use client';
import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Download, Check, LoaderCircle, CloudUpload } from 'lucide-react';

import { ImgBedControls } from '@/components/cover/ImgBedControls';
import { EXPORT_FORMATS, type ExportFormat, useExport } from './useExport';
import { useDimensions } from './dimensions';

export default function ExportMenu() {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (
        e.target instanceof Element &&
        !menu.current?.contains(e.target) &&
        !e.target.closest('[role=dialog],[role=listbox],[data-radix-popper-content-wrapper]')
      )
        setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[role=dialog],[role=listbox]')) {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  const [format, setFormat] = useState<ExportFormat>('png');
  const [upload, setUpload] = useState(false);
  const { exportSupport, exportingFormat, imgBedRef, handleExport } = useExport();
  const { width, height } = useDimensions();
  const busy = !!exportingFormat || exportSupport[format] === 'checking';
  const disabled = busy || exportSupport[format] === 'unsupported';
  const download = () => {
    setOpen(false);
    void handleExport(format);
  };
  const label = exportingFormat ? '导出中…' : `导出 ${format.toUpperCase()}`;
  return (
    <div className="export-split" ref={menu}>
      <button disabled={disabled} onClick={download} aria-label={label + (upload ? '，同时上传' : '')}>
        {busy ? (
          <LoaderCircle className="animate-spin" size={16} />
        ) : upload ? (
          <CloudUpload size={16} />
        ) : (
          <Download size={16} />
        )}
        {label}
      </button>

      <button
        ref={toggle}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        aria-label="导出设置"
        disabled={!!exportingFormat}
      >
        <ChevronDown size={16} />
      </button>
      <div hidden={!open} role="group" className="export-menu" aria-label="导出设置">
        <div className="row">
          <strong>导出封面</strong>
          <small>
            {width} × {height} px
          </small>
        </div>
        <div className="format-options">
          {EXPORT_FORMATS.map((f) => {
            const support = exportSupport[f];
            const unavailable = support === 'unsupported' || support === 'checking';
            return (
              <button
                key={f}
                aria-pressed={format === f}
                disabled={unavailable}
                onClick={() => setFormat(f)}
              >
                {f.toUpperCase()}
                <small>
                  {support === 'checking'
                    ? '检测中'
                    : support === 'unsupported'
                      ? '浏览器不支持'
                      : f === 'png'
                        ? '无损'
                        : f === 'webp'
                          ? '体积小'
                          : '高压缩'}
                </small>
                {f === format && <Check size={14} />}
              </button>
            );
          })}
        </div>
        <div className="upload-settings">
          <ImgBedControls ref={imgBedRef} disabled={!!exportingFormat} onEnabledChange={setUpload} />
        </div>
        <button className="download-action" onClick={download} disabled={disabled}>
          <Download size={16} />
          {upload ? '下载并上传' : '下载图片'}
        </button>
      </div>
    </div>
  );
}
