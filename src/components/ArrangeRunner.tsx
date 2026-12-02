import { useState } from 'react';
import { Check, X, RotateCcw } from 'lucide-react';
import { shuffle } from '@/lib/shuffle';
import { speakChinese } from '@/lib/speech';
import { ProgressBar, btnPrimary, btnGhost, muted, TonePinyin } from './Ui';

export interface ArrangeItem { id: string; vi: string; tokens: string[]; py: string }

/** Bài "Ghép câu": sắp xếp các từ thành câu đúng. */
export function ArrangeRunner({ items, onExit, exitLabel = 'Thoát' }: { items: ArrangeItem[]; onExit: () => void; exitLabel?: string }) {
  const [list, setList] = useState(() => items);
  const [idx, setIdx] = useState(0);
  const mk = (it: ArrangeItem) => shuffle(it.tokens.map((t, i) => ({ t, i })));
  const [bank, setBank] = useState(() => (items[0] ? mk(items[0]) : []));
  const [chosen, setChosen] = useState<{ t: string; i: number }[]>([]);
  const [res, setRes] = useState<null | boolean>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const it = list[idx];

  const go = (n: number, l = list) => { setIdx(n); setBank(mk(l[n])); setChosen([]); setRes(null); };
  const check = () => {
    const ok = chosen.map((c) => c.t).join('') === it.tokens.join('');
    setRes(ok); if (ok) { setScore((s) => s + 1); speakChinese(it.tokens.join('')); }
  };
  const next = () => (idx + 1 >= list.length ? setDone(true) : go(idx + 1));
  const restart = () => { const l = shuffle(items); setList(l); setScore(0); setDone(false); go(0, l); };

  if (!items.length) return null;
  if (done)
    return (
      <div className="space-y-3 rounded-3xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
        <h3 className="text-xl font-bold">Ghép câu xong!</h3>
        <p className="text-4xl font-black text-primary-600 dark:text-primary-400">{score}/{list.length}</p>
        <div className="flex justify-center gap-2"><button onClick={restart} className={btnPrimary}><RotateCcw className="h-4 w-4" /> Làm lại</button><button onClick={onExit} className={btnGhost}>{exitLabel}</button></div>
      </div>
    );

  const usedIdx = new Set(chosen.map((c) => c.i));
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3"><ProgressBar value={idx} max={list.length} /><span className={`text-sm ${muted}`}>{idx + 1} / {list.length}</span></div>
      <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900/60">
        <div className="text-xs font-semibold text-primary-600 dark:text-primary-400">Sắp xếp các từ thành câu đúng</div>
        <div className="mt-1 text-lg font-semibold text-gray-900 dark:text-gray-100">{it.vi}</div>
        <div className="mt-4 flex min-h-[3.5rem] flex-wrap gap-2 rounded-xl border-2 border-dashed border-gray-300 p-2 dark:border-gray-700">
          {chosen.map((c, k) => (
            <button key={k} disabled={res !== null} onClick={() => setChosen(chosen.filter((_, j) => j !== k))} className="font-hanzi rounded-lg bg-primary-50 px-3 py-1.5 text-lg font-bold text-primary-800 dark:bg-primary-950/40 dark:text-primary-300">{c.t}</button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {bank.map((b) => (
            <button key={b.i} disabled={usedIdx.has(b.i) || res !== null} onClick={() => setChosen([...chosen, b])} className={`font-hanzi rounded-lg border px-3 py-1.5 text-lg font-bold transition-colors ${usedIdx.has(b.i) ? 'border-transparent bg-gray-100 text-transparent dark:bg-gray-800' : 'border-gray-300 text-gray-900 hover:border-primary-400 dark:border-gray-700 dark:text-gray-100'}`}>{b.t}</button>
          ))}
        </div>
        {res !== null && (
          <div className={`mt-4 flex items-start gap-2 rounded-xl p-3 text-sm ${res ? 'bg-success-50 text-success-800 dark:bg-success-950/30 dark:text-success-300' : 'bg-error-50 text-error-800 dark:bg-error-950/30 dark:text-error-300'}`}>
            {res ? <Check className="mt-0.5 h-4 w-4" /> : <X className="mt-0.5 h-4 w-4" />}
            <div>{res ? 'Chính xác!' : 'Chưa đúng.'} Đáp án: <b className="font-hanzi">{it.tokens.join('')}</b><div><TonePinyin text={it.py} /></div></div>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between">
        <button onClick={onExit} className={`text-sm ${muted} hover:underline`}>{exitLabel}</button>
        <div className="flex gap-2">
          <button onClick={() => { setChosen([]); }} disabled={res !== null || !chosen.length} className={btnGhost}>Xóa</button>
          {res === null ? <button onClick={check} disabled={chosen.length !== it.tokens.length} className={btnPrimary}>Kiểm tra</button> : <button onClick={next} className={btnPrimary}>{idx + 1 >= list.length ? 'Xem kết quả' : 'Câu tiếp'}</button>}
        </div>
      </div>
    </div>
  );
}
