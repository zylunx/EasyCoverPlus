'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Github, Layers2, Monitor, Moon, Sun, Settings2 } from 'lucide-react';
import Controls from '@/components/cover/Controls';
import Canvas from '@/components/cover/Canvas';
import ExportMenu from '@/components/studio/ExportMenu';
import Notice from '@/components/studio/Notice';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';

const themes = [
  { id: 'system', label: '跟随系统', Icon: Monitor },
  { id: 'light', label: '浅色', Icon: Sun },
  { id: 'dark', label: '深色', Icon: Moon },
];
function save(key: string, value: string) {
  try {
    localStorage.setItem('studio.' + key, value);
  } catch {
    /* Storage is optional. */
  }
}
export default function Home() {
  const [theme, setTheme] = useState('system');
  const [frosted, setFrosted] = useState(false);
  const [split, setSplit] = useState(37);
  const drag = useRef(0);
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const root = document.documentElement;
    const sync = () => {
      const choice = root.dataset.theme || 'system';
      setTheme(choice);
      root.classList.toggle('dark', choice === 'dark' || (choice === 'system' && media.matches));
      setFrosted(root.dataset.glass === 'frosted');
    };
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  function choose(id: string) {
    const root = document.documentElement;
    root.setAttribute('data-theme', id);
    root.classList.toggle(
      'dark',
      id === 'dark' || (id === 'system' && matchMedia('(prefers-color-scheme: dark)').matches),
    );
    setTheme(id);
    save('theme', id);
  }
  const resize = (n: number) => setSplit(Math.round(Math.min(58, Math.max(22, n))));
  return (
    <div className="studio">
      <header className="studio-header">
        <div className="brand">
          <span className="brand-mark">
            <Layers2 size={21} />
          </span>
          EasyCover<span>Plus</span>
        </div>
        <div className="header-actions">
          <a
            href="https://github.com/zylunx/EasyCoverPlus"
            target="_blank"
            rel="noopener noreferrer"
            className="quiet"
            aria-label="GitHub 仓库"
          >
            <Github size={18} />
          </a>
          <Popover>
            <PopoverTrigger className="quiet" aria-label="界面设置" title="界面设置">
              <Settings2 size={19} />
            </PopoverTrigger>
            <PopoverContent
              align="end"
              collisionPadding={10}
              aria-label="界面设置"
              className="preferences"
            >
              <strong>界面主题</strong>
              <div className="theme-options">
                {themes.map(({ id, Icon, label }) => (
                  <button key={id} aria-pressed={id === theme} onClick={() => choose(id)}>
                    <Icon size={17} />
                    {label}
                  </button>
                ))}
              </div>
              <div className="row">
                <label htmlFor="glass">工具栏磨砂效果</label>
                <Switch
                  checked={frosted}
                  id="glass"
                  onCheckedChange={(v) => {
                    const value = v ? 'frosted' : 'clear';
                    document.documentElement.setAttribute('data-glass', value);
                    setFrosted(v);
                    save('glass', value);
                  }}
                />
              </div>
              <p className="hint">仅调整工作台外观，不影响导出的封面。</p>
            </PopoverContent>
          </Popover>
          <ExportMenu />
        </div>
      </header>
      <main
        className="studio-workspace"
        style={{ '--preview-height': `${split}dvh` } as CSSProperties}
        aria-label="封面编辑器"
      >
        <Controls />
        <Canvas frosted={frosted} />
        <div
          className="splitter"
          tabIndex={0}
          role="separator"
          aria-label="调整预览高度"
          aria-valuenow={split}
          aria-valuemin={22}
          aria-valuemax={58}
          onPointerDown={(e) => {
            drag.current = split - (e.clientY / innerHeight) * 100;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              resize(drag.current + (e.clientY / innerHeight) * 100);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault();
              resize(split + (e.key === 'ArrowUp' ? -3 : 3));
            }
          }}
          onDoubleClick={() => setSplit(37)}
        />
      </main>
      <Notice />
    </div>
  );
}
