import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Check, X, RotateCcw, Star, ArrowRight } from 'lucide-react';
import { speakChinese } from '@/lib/speech';
import { useStarred } from '@/hooks/useStarred';
import { SpeakBtn, ProgressBar, btnPrimary, btnGhost, muted } from './Ui';
import type { QuizQ } from '@/lib/quiz';

interface Props {
  title: string;
  questions: QuizQ[];
  onExit: () => void;
  exitLabel?: string;
  passPct?: number;
  onFinish?: (score: number, total: number) => void;
  /** Tạo lại bộ câu hỏi mới (khi bấm "Làm lại"). Nếu không có thì xáo lại thứ tự. */
  regenerate?: () => QuizQ[];
}

export function QuizRunner({ title, questions, onExit, exitLabel = 'Thoát', passPct = 0.8, onFinish, regenerate }: Props) {
  const [qs, setQs] = useState<QuizQ[]>(questions);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [wrong, setWrong] = useState<{ q: QuizQ; pick: number }[]>([]);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const { starred, toggle } = useStarred();
  const reported = useRef(false);

  const q = qs[idx];

  const answer = useCallback((i: number) => {
    if (!q || picked !== null) return;
    setPicked(i);
    if (i === q.answer) setScore((s) => s + 1);
    else setWrong((w) => [...w, { q, pick: i }]);
    if (q.speak && q.speakAfter) speakChinese(q.speak);
  }, [q, picked]);

  const next = useCallback(() => {
    if (picked === null) return;
    if (idx + 1 >= qs.length) setDone(true);
    else { setIdx((i) => i + 1); setPicked(null); }
  }, [picked, idx, qs.length]);

  // Tự phát âm khi câu hỏi hiện ra (nếu không làm lộ đáp án)
  useEffect(() => {
    if (q && q.speak && !q.speakAfter && !done) speakChinese(q.speak);
  }, [q, done]);

  useEffect(() => {
    if (done && !reported.current) {
      reported.current = true;
      onFinish?.(score, qs.length);
    }
  }, [done, score, qs.length, onFinish]);

  const actions = useRef({ answer, next });
  actions.current = { answer, next };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if (/^[1-4]$/.test(e.key)) actions.current.answer(Number(e.key) - 1);
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); actions.current.next(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const restart = (list: QuizQ[]) => {
    setQs(list); setIdx(0); setPicked(null); setWrong([]); setScore(0); setDone(false); reported.current = false;
  };

  const wrongKeys = useMemo(() => wrong.map((w) => w.q.memoKey).filter((k): k is string => !!k), [wrong]);

  if (!qs.length) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center dark:border-gray-800 dark:bg-gray-900">
        <p className={muted}>Chưa có câu hỏi cho mục này.</p>
        <button onClick={onExit} className={`${btnGhost} mt-4`}>{exitLabel}</button>
      </div>
    );
  }

  if (done) {
    const pct = score / qs.length;
    const pass = pct >= passPct;
    return (
      <div className="space-y-5">
        <div className="rounded-3xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
          <div className={`mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full ${pass ? 'bg-success-100 text-success-600 dark:bg-success-950/40' : 'bg-accent-100 text-accent-600 dark:bg-accent-950/40'}`}>
            {pass ? <Check className="h-8 w-8" /> : <RotateCcw className="h-8 w-8" />}
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">{title}</h3>
          <p className="mt-1 text-4xl font-black text-primary-600 dark:text-primary-400">{score}/{qs.length}</p>
          <p className={`mt-2 text-sm ${muted}`}>
            {pass ? `Đạt (từ ${Math.round(passPct * 100)}%). Làm tốt lắm!` : `Chưa đạt (cần từ ${Math.round(passPct * 100)}%). Xem lại các câu sai rồi thử lại nhé.`}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {wrong.length > 0 && (
              <button onClick={() => restart(wrong.map((w) => w.q))} className={btnPrimary}>
                <RotateCcw className="h-4 w-4" /> Ôn lại {wrong.length} câu sai
              </button>
            )}
            {wrongKeys.length > 0 && (
              <button
                onClick={() => wrongKeys.forEach((k) => { if (!starred.has(k)) toggle(k); })}
                className={btnGhost}
              >
                <Star className="h-4 w-4" /> Thêm câu sai vào Ghi nhớ
              </button>
            )}
            <button onClick={() => restart(regenerate ? regenerate() : [...questions].sort(() => Math.random() - 0.5))} className={btnGhost}>
              <RotateCcw className="h-4 w-4" /> Làm lại
            </button>
            <button onClick={onExit} className={btnGhost}>{exitLabel}</button>
          </div>
        </div>
        {wrong.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-gray-900 dark:text-gray-100">Các câu sai</h4>
            {wrong.map(({ q: wq, pick }, i) => (
              <div key={i} className="rounded-2xl border border-gray-200 bg-white p-4 text-sm dark:border-gray-800 dark:bg-gray-900/60">
                <div className="font-hanzi text-lg font-bold text-gray-900 dark:text-gray-100">{wq.prompt}</div>
                {wq.sub && <div className={muted}>{wq.sub}</div>}
                <div className="mt-2 text-error-600 dark:text-error-400">Bạn chọn: {wq.options[pick]}</div>
                <div className="text-success-600 dark:text-success-400">Đáp án đúng: {wq.options[wq.answer]}</div>
                {wq.explain && <div className={`mt-1 ${muted}`}>{wq.explain}</div>}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const answered = picked !== null;
  const correct = answered && picked === q.answer;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <ProgressBar value={idx + (answered ? 1 : 0)} max={qs.length} />
        <span className={`text-sm font-medium ${muted}`}>{idx + 1} / {qs.length}</span>
      </div>
      <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900/60 sm:p-8">
        <div className="mb-3 flex items-center justify-between">
          <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700 dark:bg-primary-950/40 dark:text-primary-400">{q.kind}</span>
          {q.speak && (!q.speakAfter || answered) && <SpeakBtn text={q.speak} />}
        </div>
        <div className={`font-hanzi font-bold text-gray-900 dark:text-gray-100 ${q.big ? 'text-6xl' : 'text-xl sm:text-2xl'}`}>{q.prompt}</div>
        {q.sub && <div className="mt-1 text-lg text-primary-600 dark:text-primary-400">{q.sub}</div>}
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {q.options.map((o, i) => {
            const isAns = i === q.answer;
            const isPick = i === picked;
            let cls = 'border-gray-200 bg-white text-gray-800 hover:border-primary-400 hover:bg-primary-50/40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800';
            if (answered) {
              if (isAns) cls = 'border-success-500 bg-success-50 text-success-800 dark:bg-success-950/40 dark:text-success-300';
              else if (isPick) cls = 'border-error-500 bg-error-50 text-error-800 dark:bg-error-950/40 dark:text-error-300';
              else cls = 'border-gray-200 bg-white text-gray-400 dark:border-gray-800 dark:bg-gray-900';
            }
            return (
              <button key={i} disabled={answered} onClick={() => answer(i)} className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-base transition-all ${cls}`}>
                <kbd className="rounded border border-current px-1.5 py-0.5 font-mono text-xs opacity-60">{i + 1}</kbd>
                <span className="font-hanzi flex-1">{o}</span>
                {answered && isAns && <Check className="h-4 w-4" />}
                {answered && isPick && !isAns && <X className="h-4 w-4" />}
              </button>
            );
          })}
        </div>
        {answered && (
          <div className={`mt-5 rounded-xl p-4 text-sm ${correct ? 'bg-success-50 text-success-800 dark:bg-success-950/30 dark:text-success-300' : 'bg-error-50 text-error-800 dark:bg-error-950/30 dark:text-error-300'}`}>
            <div className="font-semibold">{correct ? 'Chính xác!' : `Chưa đúng. Đáp án: ${q.options[q.answer]}`}</div>
            {q.explain && <div className="mt-1 opacity-90">{q.explain}</div>}
          </div>
        )}
      </div>
      <div className="flex items-center justify-between">
        <button onClick={onExit} className={`text-sm font-medium ${muted} hover:underline`}>{exitLabel}</button>
        <button onClick={next} disabled={!answered} className={btnPrimary}>
          {idx + 1 >= qs.length ? 'Xem kết quả' : 'Câu tiếp'} <ArrowRight className="h-4 w-4" />
        </button>
      </div>
      <p className={`text-center text-xs ${muted}`}>Phím tắt: 1–4 chọn đáp án · Enter hoặc Space sang câu kế</p>
    </div>
  );
}
