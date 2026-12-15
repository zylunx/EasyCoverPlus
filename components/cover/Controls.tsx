'use client';
import { useRef, useState, type CSSProperties } from 'react';
import { Check, Frame, Image as Picture, Shapes, Type } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { useCoverStore, RATIOS } from '@/store/useCoverStore';
import { useDimensions } from '@/components/studio/dimensions';
import TextPanel from './panels/TextPanel';
import IconPanel from './panels/IconPanel';
import BackgroundPanel from './panels/BackgroundPanel';

function CanvasPanel() {
  const { selectedRatios, toggleRatio, showRuler, setShowRuler } = useCoverStore();
  return (
    <div className="property-body">
      <div className="row">
        图片比例<small>可多选 · 已选 {selectedRatios.length}</small>
      </div>
      <div className="ratio-options">
        {RATIOS.map((r) => {
          const selected = selectedRatios.includes(r.label);
          return (
            <button
              key={r.label}
              aria-pressed={selected}
              disabled={selected && selectedRatios.length === 1}
              onClick={() => toggleRatio(r.label)}
            >
              {selected && <Check size={14} />}
              <span style={{ aspectRatio: `${r.width}/${r.height}` }} />
              {r.label}
              <small>
                {r.width} × {r.height}
              </small>
            </button>
          );
        })}
      </div>
      <p className="hint">多选时在同一画布上显示各比例参考框，仅导出一张合并尺寸的图片。</p>
      <div className="row">
        <label htmlFor="show-ruler">显示网格</label>
        <Switch id="show-ruler" checked={showRuler} onCheckedChange={setShowRuler} />
      </div>
    </div>
  );
}
const tools = [
  { label: '画布', Icon: Frame, Panel: CanvasPanel },
  { label: '文字', Icon: Type, Panel: TextPanel },
  { label: '图标', Icon: Shapes, Panel: IconPanel },
  { label: '背景', Icon: Picture, Panel: BackgroundPanel },
];
export default function Controls() {
  const [active, setActive] = useState(1);
  const [size, setSize] = useState(336);
  const start = useRef(0);
  const { width, height } = useDimensions();
  const resize = (w: number) => setSize(Math.max(310, Math.min(650, window.innerWidth - 408, w)));
  return (
    <>
      <nav className="tool-rail" aria-label="编辑工具">
        {tools.map(({ label, Icon }, i) => (
          <button
            key={label}
            aria-pressed={active === i}
            aria-controls={`properties-${i}`}
            onClick={() => setActive(i)}
          >
            <Icon size={21} strokeWidth={1.7} />
            {label}
          </button>
        ))}
      </nav>
      <aside className="editor-panel" style={{ '--panel-width': `${size}px` } as CSSProperties}>
        <div className="panel-heading row">
          <h2>{tools[active].label}设置</h2>
          <small>
            {width} × {height} px
          </small>
        </div>
        {tools.map(({ Panel, label }, i) => (
          <section
            className="editor-fields"
            key={label}
            id={`properties-${i}`}
            aria-label={label + '设置'}
            hidden={active !== i}
          >
            <Panel />
          </section>
        ))}
        <div
          className="panel-grip"
          role="separator"
          aria-label="调整设置面板宽度"
          aria-orientation="vertical"
          aria-valuemin={310}
          aria-valuemax={650}
          aria-valuenow={size}
          tabIndex={0}
          onPointerDown={(e) => {
            start.current = e.currentTarget.parentElement!.offsetWidth - e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) resize(start.current + e.clientX);
          }}
          onDoubleClick={() => setSize(336)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault();
              resize(e.currentTarget.parentElement!.offsetWidth + (e.key === 'ArrowRight' ? 16 : -16));
            }
          }}
        />
      </aside>
    </>
  );
}
