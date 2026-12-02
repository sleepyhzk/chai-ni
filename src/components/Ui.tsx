import type { ReactNode } from 'react';
import { Volume2, Star, ArrowLeft } from 'lucide-react';
import { speakChinese, isSpeechSupported } from '@/lib/speech';

export const card = 'rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900/60 dark:shadow-none';
export const muted = 'text-gray-500 dark:text-gray-400';
export const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700 disabled:opacity-50';
export const btnGhost =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800';

export function PageHeader({ index, title, sub, kicker }: { index?: string; title: string; sub?: string; kicker?: string }) {
  return (
    <div>
      {kicker && <div className="font-hanzi text-xs font-semibold tracking-widest text-primary-600 dark:text-primary-400">{index ? `${index} · ` : ''}{kicker}</div>}
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{title}</h2>
      {sub && <p className={`mt-1 max-w-3xl text-sm ${muted}`}>{sub}</p>}
    </div>
  );
}

export function BackBar({ onBack, label = 'Quay lại', right }: { onBack: () => void; label?: string; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-primary-600 dark:text-gray-400 dark:hover:text-primary-400">
        <ArrowLeft className="h-4 w-4" />
        {label}
      </button>
      {right}
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { key: T; label: string; count?: number }[] }) {
  return (
    <div className="flex w-fit max-w-full flex-wrap gap-1.5 rounded-xl border border-gray-200 bg-white p-1 dark:border-gray-800 dark:bg-gray-900">
      {items.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            value === t.key ? 'bg-primary-600 text-white' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
          }`}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={`rounded px-1.5 py-0.5 text-xs ${value === t.key ? 'bg-white/20' : 'bg-gray-100 dark:bg-gray-800'}`}>{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

export function SpeakBtn({ text, label, className = '' }: { text: string; label?: string; className?: string }) {
  if (!isSpeechSupported()) return null;
  return (
    <button
      onClick={(e) => { e.stopPropagation(); speakChinese(text); }}
      className={`inline-flex items-center gap-1 rounded-lg bg-teal-500/10 p-1.5 text-teal-600 transition-colors hover:bg-teal-500 hover:text-white dark:text-teal-400 ${className}`}
      aria-label="Nghe"
      title="Nghe phát âm"
    >
      <Volume2 className="h-4 w-4" />
      {label && <span className="pr-1 text-xs font-medium">{label}</span>}
    </button>
  );
}

export function StarBtn({ on, onClick, className = '' }: { on: boolean; onClick: () => void; className?: string }) {
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      aria-pressed={on}
      title={on ? 'Bỏ khỏi Ghi nhớ' : 'Thêm vào Ghi nhớ'}
      className={`rounded-lg p-1.5 transition-colors hover:bg-gray-100 dark:hover:bg-gray-800 ${on ? 'text-accent-500' : 'text-gray-400 hover:text-gray-600'} ${className}`}
    >
      <Star className={`h-4 w-4 ${on ? 'fill-current' : ''}`} />
    </button>
  );
}

export function ProgressBar({ value, max }: { value: number; max: number }) {
  return (
    <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
      <div className="h-full rounded-full bg-primary-600 transition-all duration-300" style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} />
    </div>
  );
}

/** Pinyin có thanh điệu được tô màu theo thanh (hỗ trợ nhớ thanh điệu). */
const TONE_COLORS = ['', 'text-sky-600 dark:text-sky-400', 'text-emerald-600 dark:text-emerald-400', 'text-amber-600 dark:text-amber-400', 'text-rose-600 dark:text-rose-400', 'text-gray-500'];
const toneOf = (syl: string) => {
  const n = syl.normalize('NFD');
  if (/\u0304/.test(n)) return 1;
  if (/\u0301/.test(n)) return 2;
  if (/\u030c/.test(n)) return 3;
  if (/\u0300/.test(n)) return 4;
  return 5;
};
export function TonePinyin({ text, className = '' }: { text: string; className?: string }) {
  return (
    <span className={className}>
      {text.split(/\s+/).filter(Boolean).map((s, i) => (
        <span key={i} className={`${TONE_COLORS[toneOf(s)]} mr-1`}>{s}</span>
      ))}
    </span>
  );
}
