import Controls from "@/components/cover/Controls";
import Canvas from "@/components/cover/Canvas";
import { ArrowUpRight, Github, Layers2 } from "lucide-react";
import Link from "next/link";

export default function Home() {
  return (
    <div className="studio">
      <header className="studio-header">
        <Link href="/" className="studio-brand" aria-label="EasyCoverPlus 首页">
          <span className="brand-mark"><Layers2 size={23} strokeWidth={1.6} /></span>
          <span>EasyCover<span className="brand-plus">Plus</span></span>
          <span className="brand-divider" />
          <span className="brand-description">封面创作工作台</span>
        </Link>
        <a className="header-link" href="https://github.com/zylunx/EasyCoverPlus" target="_blank" rel="noopener noreferrer">
          <Github size={16} /><span>GitHub</span><ArrowUpRight size={14} />
        </a>
      </header>
      <main className="studio-workspace" aria-label="封面编辑器">
        <Controls />
        <Canvas />
      </main>
    </div>
  );
}
