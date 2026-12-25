import { useEffect, useState } from 'react';
import type { TopLanguage } from '../types/api';

const LANG_COLORS: Record<string, string> = {
  Python: '#3776ab',
  TypeScript: '#3178c6',
  JavaScript: '#f7df1e',
  Go: '#00add8',
  Rust: '#ce422b',
  'C++': '#f34b7d',
  C: '#8a8f98',
  Java: '#b07219',
  'Jupyter Notebook': '#da5b0b',
  CSS: '#8a63d2',
  HTML: '#e34c26',
  Astro: '#ff5a03',
  Dockerfile: '#5f8594',
  Makefile: '#5d9a2f',
};

function langColor(name: string) {
  return LANG_COLORS[name] ?? '#6f7480';
}

interface Props {
  languages: TopLanguage[];
  /** How many languages to show. The dashboard card keeps the default. */
  limit?: number;
}

export function LanguageBar({ languages, limit = 6 }: Props) {
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 16);
    return () => clearTimeout(t);
  }, []);

  const top = languages.slice(0, limit);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-2 rounded-full overflow-hidden gap-0.5">
        {top.map(lang => (
          <div
            key={lang.name}
            className="h-full rounded-[2px] transition-all duration-700 ease-out"
            style={{
              width: animated ? `${lang.percentage}%` : '0%',
              background: langColor(lang.name),
              transitionDelay: '0ms',
            }}
            title={`${lang.name}: ${lang.percentage}%`}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
        {top.map(lang => (
          <div key={lang.name} className="flex items-center gap-1.5">
            <span
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ background: langColor(lang.name) }}
            />
            <span className="text-xs text-foreground">
              {lang.name} <span className="tnum font-mono text-muted-foreground">{lang.percentage}%</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
