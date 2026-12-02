import { useState } from 'react';
import { Search } from 'lucide-react';
import { tokenizeSentence } from '@/lib/dictionary';
import { lookupWord, hvOf, stripPunct } from '@/lib/lookup';
import { useStarred } from '@/hooks/useStarred';
import { SpeakBtn, StarBtn, TonePinyin, muted } from './Ui';

interface Props {
  zh: string;
  py: string;
  vi: string;
  /** Các từ đã tách sẵn (ngữ pháp). Nếu thiếu sẽ dùng bộ tách tự động. */
  tokens?: string[];
  tokenPy?: string[];
  starKey?: string;
  hideVi?: boolean;
  large?: boolean;
}

export function Sentence({ zh, py, vi, tokens, tokenPy, starKey, hideVi, large }: Props) {
  const [open, setOpen] = useState(false);
  const [hide, setHide] = useState(false);
  const { starred, toggle } = useStarred();
  const hidden = hideVi !== hide;

  const rows = tokens
    ? tokens.map((t, i) => ({ t, py: tokenPy?.[i] ?? '', m: lookupWord(t)?.meaning }))
    : tokenizeSentence(zh).map((s) => ({ t: s.text, py: s.isWord ? s.pinyin : '', m: s.isWord ? s.meaning : undefined }));

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900/60">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className={`font-hanzi font-bold text-gray-900 dark:text-gray-100 ${large ? 'text-2xl' : 'text-lg'}`}>{zh}</div>
          <TonePinyin text={py} className="text-sm" />
          <button onClick={() => setHide(!hide)} className={`mt-0.5 block text-left text-sm ${hidden ? 'rounded bg-gray-200 text-transparent dark:bg-gray-700' : muted}`}>{vi}</button>
        </div>
        <div className="flex shrink-0 items-center">
          <button onClick={() => setOpen(!open)} className={`rounded-lg p-1.5 transition-colors ${open ? 'bg-primary-100 text-primary-700 dark:bg-primary-950/50' : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`} title="Phân tích từng từ" aria-pressed={open}><Search className="h-4 w-4" /></button>
          <SpeakBtn text={zh} />
          {starKey && <StarBtn on={starred.has(starKey)} onClick={() => toggle(starKey)} />}
        </div>
      </div>
      {open && (
        <div className="mt-3 grid gap-1.5 border-t border-gray-100 pt-3 dark:border-gray-800">
          {rows.filter((r) => stripPunct(r.t)).map((r, i) => {
            const hv = hvOf(r.t);
            return (
              <div key={i} className="flex items-baseline gap-3 text-sm">
                <button onClick={() => import('@/lib/speech').then((m) => m.speakChinese(stripPunct(r.t)))} className="font-hanzi min-w-[3rem] text-left text-lg font-bold text-gray-900 hover:text-primary-600 dark:text-gray-100">{stripPunct(r.t)}</button>
                <span>
                  <TonePinyin text={r.py || '·'} />
                  <span className={muted}>{r.m ? ` · ${r.m}` : ''}{hv ? ` · Hán Việt: ${hv}` : ''}</span>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
