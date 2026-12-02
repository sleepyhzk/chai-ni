import { useState, useRef, useEffect, useMemo } from 'react';
import { RotateCcw } from 'lucide-react';
import { speakChinese } from '@/lib/speech';
import { samePinyin } from '@/lib/pinyinUtil';
import { recordActivity } from '@/lib/activity';
import { SpeakBtn, ProgressBar, btnPrimary, btnGhost, muted, TonePinyin } from './Ui';

export interface TypeItem {
  id: string;
  prompt: string;
  sub?: string;
  /** Đáp án pinyin (có dấu thanh) */
  answer: string;
  speak?: string;
  big?: boolean;
}

export function TypeRunner({ title, items, onExit, exitLabel = 'Thoát' }: { title: string; items: TypeItem[]; onExit: () => void; exitLabel?: string }) {
  const [list, setList] = useState(items);
  const [idx, setIdx] = useState(0);
  const [val, setVal] = useState('');
  const [state, setState] = useState<'idle' | 'ok' | 'bad'>('idle');
  const [withTone, setWithTone] = useState(false);
  const [errors, setErrors] = useState<TypeItem[]>([]);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);
  const start = useRef(Date.now());
  const [elapsed, setElapsed] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const it = list[idx];

  useEffect(() => { inputRef.current?.focus(); }, [idx, done]);

  const advance = () => {
    setVal(''); setState('idle');
    if (idx + 1 >= list.length) { setElapsed(Math.round((Date.now() - start.current) / 1000)); setDone(true); }
    else setIdx((i) => i + 1);
  };

  const submit = () => {
    if (!it) return;
    if (state !== 'idle') { advance(); return; }
    if (!val.trim()) return;
    recordActivity();
    if (samePinyin(val, it.answer, withTone)) {
      setCorrect((c) => c + 1);
      setState('ok');
      if (it.speak) speakChinese(it.speak);
      window.setTimeout(() => advance(), 450);
    } else {
      setErrors((e) => (e.some((x) => x.id === it.id) ? e : [...e, it]));
      setState('bad');
    }
  };

  const restart = (l: TypeItem[]) => {
    setList(l); setIdx(0); setVal(''); setState('idle'); setErrors([]); setCorrect(0); setDone(false); start.current = Date.now();
  };

  const hint = useMemo(() => (withTone ? 'Gõ pinyin có thanh điệu: ma1, ma2, nv3, hoặc mā' : 'Gõ pinyin, không cần thanh điệu (ü gõ v hoặc u)'), [withTone]);

  if (!items.length) return <div className={`rounded-2xl border border-gray-200 p-10 text-center dark:border-gray-800 ${muted}`}>Chưa có mục nào để luyện gõ.</div>;

  if (done) {
    return (
      <div className="space-y-4 rounded-3xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
        <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">{title}</h3>
        <p className="text-4xl font-black text-primary-600 dark:text-primary-400">{correct}/{list.length}</p>
        <p className={`text-sm ${muted}`}>Thời gian {elapsed} giây · {errors.length} mục gõ sai</p>
        {errors.length > 0 && (
          <div className="mx-auto max-w-md space-y-1 text-left text-sm">
            {errors.map((e) => (
              <div key={e.id} className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 dark:bg-gray-800">
                <span className="font-hanzi">{e.prompt}</span>
                <TonePinyin text={e.answer} />
              </div>
            ))}
          </div>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          {errors.length > 0 && <button onClick={() => restart(errors)} className={btnPrimary}><RotateCcw className="h-4 w-4" /> Gõ lại mục sai</button>}
          <button onClick={() => restart([...items].sort(() => Math.random() - 0.5))} className={btnGhost}>Làm lại</button>
          <button onClick={onExit} className={btnGhost}>{exitLabel}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <ProgressBar value={idx} max={list.length} />
        <span className={`text-sm font-medium ${muted}`}>{idx + 1} / {list.length}</span>
      </div>
      <div className="rounded-3xl border border-gray-200 bg-white p-6 text-center shadow-sm dark:border-gray-800 dark:bg-gray-900/60 sm:p-8">
        <div className="mb-2 flex justify-between">
          <span className="text-xs font-semibold text-primary-600 dark:text-primary-400">{title}</span>
          {it.speak && <SpeakBtn text={it.speak} />}
        </div>
        <div className={`font-hanzi font-bold text-gray-900 dark:text-gray-100 ${it.big ? 'text-7xl' : 'text-2xl'}`}>{it.prompt}</div>
        {it.sub && <div className={`mt-1 text-sm ${muted}`}>{it.sub}</div>}
        <input
          ref={inputRef}
          value={val}
          onChange={(e) => { setVal(e.target.value); if (state === 'bad') setState('idle'); }}
          onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
          autoCapitalize="off" autoCorrect="off" spellCheck={false}
          placeholder="Gõ pinyin rồi nhấn Enter"
          className={`mx-auto mt-6 block w-full max-w-md rounded-xl border-2 bg-transparent px-4 py-3 text-center text-lg outline-none ${
            state === 'ok' ? 'border-success-500' : state === 'bad' ? 'border-error-500' : 'border-gray-300 focus:border-primary-500 dark:border-gray-700'
          }`}
        />
        {state === 'bad' && (
          <div className="mt-3 text-sm text-error-600 dark:text-error-400">
            Chưa đúng. Đáp án: <TonePinyin text={it.answer} className="text-base font-semibold" /> (Enter để tiếp)
          </div>
        )}
        <label className={`mt-4 inline-flex items-center gap-2 text-xs ${muted}`}>
          <input type="checkbox" checked={withTone} onChange={(e) => setWithTone(e.target.checked)} /> Yêu cầu thanh điệu
        </label>
        <p className={`mt-1 text-xs ${muted}`}>{hint}</p>
      </div>
      <button onClick={onExit} className={`text-sm font-medium ${muted} hover:underline`}>{exitLabel}</button>
    </div>
  );
}
