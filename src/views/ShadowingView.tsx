import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, Repeat, Mic, Square, Star, MessagesSquare, BookOpen, MessageCircle, HelpCircle, Check, Eye } from 'lucide-react';
import { TonePinyin, muted } from '@/components/Ui';
import { useStarred } from '@/hooks/useStarred';
import { DIALOGUE_UNITS, PASSAGE_UNITS } from '@/data/shadowData';
import type { ShadowUnit, ShadowLine } from '@/data/shadowData';
import { CONVERSATION_SENTENCES, CONVERSATION_CATEGORIES } from '@/data/conversationData';
import { speakChinese, stopSpeaking, getSpeechSettings, setSpeechSettings, DEFAULT_RATE } from '@/lib/speech';
import { recordActivity } from '@/lib/activity';
import { tokenizeSentence } from '@/lib/dictionary';
import { lookupWord, hvOf, stripPunct } from '@/lib/lookup';
import { vocabKey } from '@/lib/vocabKey';

type Src = 'dialogue' | 'passage' | 'conv' | 'qa';
type Role = 'none' | 'A' | 'B';
type QLine = ShadowLine & { ans?: ShadowLine };

const CONV_UNITS: ShadowUnit[] = CONVERSATION_CATEGORIES.map((c, n) => ({
  id: `c${n}`, hsk: 1 as const, title: c.label, vi: 'Câu giao tiếp',
  lines: CONVERSATION_SENTENCES.filter((s) => s.category === c.key).map((s) => ({ zh: s.chinese, py: s.pinyin, vi: s.vietnamese })),
})).filter((u) => u.lines.length);

// Vấn đáp: mỗi câu hỏi của vai A kèm câu trả lời của vai B ngay sau đó
const QA_UNITS: ShadowUnit[] = DIALOGUE_UNITS.map((u) => ({
  ...u, id: `q-${u.id}`,
  lines: u.lines.flatMap((l, i): QLine[] => (l.role === 'A' && u.lines[i + 1]?.role === 'B' ? [{ ...l, ans: u.lines[i + 1] }] : [])),
})).filter((u) => u.lines.length);

const SRC_UNITS: Record<Src, ShadowUnit[]> = { dialogue: DIALOGUE_UNITS, passage: PASSAGE_UNITS, conv: CONV_UNITS, qa: QA_UNITS };
const MODES: { key: Src; title: string; zh: string; desc: string; icon: typeof Mic }[] = [
  { key: 'dialogue', title: 'Hội thoại 2 người', zh: '会话', desc: 'Nghe rồi nói theo vai A / B', icon: MessagesSquare },
  { key: 'passage', title: 'Đoạn văn 1 người', zh: '文章', desc: 'Mỗi bài một đoạn văn theo từ vựng HSK', icon: BookOpen },
  { key: 'conv', title: 'Câu giao tiếp', zh: '常用句', desc: 'Câu thường dùng theo chủ đề', icon: MessageCircle },
  { key: 'qa', title: 'Vấn đáp', zh: '问答', desc: 'Nghe câu hỏi, tự trả lời rồi xem đáp án', icon: HelpCircle },
];
const RATES = [{ label: 'Chậm', v: 0.6 }, { label: 'Thường', v: DEFAULT_RATE }, { label: 'Nhanh', v: 1.05 }];

const DONE_KEY = 'shadow_done_v1';
const loadDone = (): Set<string> => { try { return new Set(JSON.parse(localStorage.getItem(DONE_KEY) || '[]')); } catch { return new Set(); } };

export function ShadowingView() {
  const [src, setSrc] = useState<Src>('dialogue');
  const [hsk, setHsk] = useState<'all' | '1' | '2' | '3'>('all');
  const [unitId, setUnitId] = useState<string>('');
  const [done, setDone] = useState<Set<string>>(loadDone);
  const activeBtn = useRef<HTMLButtonElement | null>(null);

  const units = SRC_UNITS[src].filter((u) => src === 'conv' || hsk === 'all' || String(u.hsk) === hsk);
  const unit = units.find((u) => u.id === unitId) ?? units[0];
  const unitNo = unit ? SRC_UNITS[src].indexOf(unit) + 1 : 0;

  useEffect(() => { activeBtn.current?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }, [unit?.id, src]);

  const markDone = useCallback((id: string) => setDone((d) => {
    if (d.has(id)) return d;
    const n = new Set(d).add(id);
    try { localStorage.setItem(DONE_KEY, JSON.stringify([...n])); } catch { /* bỏ qua */ }
    return n;
  }), []);

  const pill = (on: boolean) => `shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${on ? 'border-primary-500 bg-primary-500 text-white shadow-md shadow-primary-500/30' : 'border-gray-300 text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'}`;

  return (
    <div className="space-y-5">
      <div>
        <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary-500">音読 · Shadowing</div>
        <h1 className="font-hanzi mt-1 text-3xl font-extrabold text-gray-900 dark:text-gray-100">{unit ? `B${unitNo} · ${unit.title}` : 'Shadowing'}</h1>
        {unit && <p className={`mt-1 text-sm ${muted}`}>{unit.vi}</p>}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {MODES.map((m) => {
          const on = src === m.key; const Icon = m.icon;
          return (
            <button key={m.key} onClick={() => { setSrc(m.key); setHsk('all'); setUnitId(''); stopSpeaking(); }}
              className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-all ${on ? 'border-primary-500 bg-gradient-to-br from-primary-600 to-rose-500 text-white shadow-lg shadow-primary-500/30' : 'border-gray-200 bg-white hover:-translate-y-0.5 hover:border-primary-400 dark:border-gray-800 dark:bg-gray-900/60'}`}>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${on ? 'bg-white/20' : 'bg-primary-50 text-primary-600 dark:bg-primary-950/50 dark:text-primary-300'}`}><Icon className="h-5 w-5" /></span>
              <span className="min-w-0">
                <span className="block text-sm font-bold">{m.title}</span>
                <span className={`block text-xs ${on ? 'text-white/80' : muted}`}>{m.zh} · {m.desc}</span>
                <span className={`mt-1 block text-[11px] font-semibold ${on ? 'text-white/90' : 'text-primary-500'}`}>{SRC_UNITS[m.key].length} bài</span>
              </span>
            </button>
          );
        })}
      </div>

      {src !== 'conv' && (
        <div className="flex flex-wrap gap-2">
          {([['all', 'Tất cả'], ['1', 'HSK 1'], ['2', 'HSK 2'], ['3', 'HSK 3']] as const).map(([k, l]) => (
            <button key={k} className={pill(hsk === k)} onClick={() => { setHsk(k); setUnitId(''); }}>{l}</button>
          ))}
        </div>
      )}

      <div className="scrollbar-thin flex gap-2 overflow-x-auto pb-2">
        {units.map((u) => {
          const on = u.id === unit?.id;
          return (
            <button key={u.id} ref={on ? activeBtn : undefined} onClick={() => { setUnitId(u.id); stopSpeaking(); }} className={`${pill(on)} font-hanzi flex items-center gap-1.5 !py-2 !text-sm`}>
              <span className={`text-[10px] ${on ? 'text-white/80' : 'text-gray-400'}`}>B{SRC_UNITS[src].indexOf(u) + 1}</span>{u.title}
              {done.has(u.id) && <Check className="h-3.5 w-3.5" />}
            </button>
          );
        })}
      </div>

      {unit && <Player key={`${src}:${unit.id}`} unit={unit} src={src} onDone={() => markDone(unit.id)} />}
    </div>
  );
}

/* Hình minh họa: nhân vật + cửa sổ + chậu cây, màu đổi theo bài. Người đang nói có chấm sáng. */
function Scene({ seed, two, speaker, talking }: { seed: string; two: boolean; speaker: number; talking: boolean }) {
  const h = useMemo(() => [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7), [seed]);
  const person = (x: number, i: number) => {
    const shirt = `hsl(${(h + i * 140) % 360} 70% 62%)`; const hair = i ? '#3b2a20' : '#2a1d1d';
    return (
      <g key={i}>
        <rect x={x - 62} y={196} width={124} height={120} rx={56} fill={shirt} />
        <rect x={x - 12} y={170} width={24} height={34} fill="#f3c9a5" />
        <path d={`M${x - 46} 130 Q${x - 46} 70 ${x} 70 Q${x + 46} 70 ${x + 46} 130 L${x + 46} 175 L${x - 46} 175Z`} fill={hair} />
        <ellipse cx={x} cy={128} rx={36} ry={44} fill="#fad6b6" />
        <circle cx={x - 13} cy={126} r={3.5} fill="#2a1d1d" /><circle cx={x + 13} cy={126} r={3.5} fill="#2a1d1d" />
        <circle cx={x - 22} cy={140} r={6} fill="#f6a5a0" opacity=".7" /><circle cx={x + 22} cy={140} r={6} fill="#f6a5a0" opacity=".7" />
        <path d={`M${x - 8} 148 Q${x} ${talking && speaker === i ? 158 : 153} ${x + 8} 148`} stroke="#c0504d" strokeWidth="3" fill="none" strokeLinecap="round" />
        {two && speaker === i && <circle cx={x + 52} cy={84} r={7} fill="#f43f5e"><animate attributeName="opacity" values="1;.3;1" dur="1.2s" repeatCount="indefinite" /></circle>}
      </g>
    );
  };
  return (
    <svg viewBox="0 0 500 280" className="h-full w-full" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Minh họa">
      <rect width="500" height="280" fill={`hsl(${h} 80% 93%)`} />
      <rect y="215" width="500" height="65" fill={`hsl(${h} 45% 82%)`} />
      <rect x="170" y="14" width="160" height="96" rx="8" fill="#fff" /><rect x="178" y="22" width="68" height="80" fill="#bfe3ff" /><rect x="254" y="22" width="68" height="80" fill="#bfe3ff" /><circle cx="296" cy="46" r="13" fill="#ffc83d" />
      <path d="M32 232 Q22 196 48 184 Q56 206 40 232Z" fill="#4caf6a" /><path d="M48 232 Q64 200 86 196 Q82 218 56 232Z" fill="#3f9a5b" /><path d="M24 232 h56 l-6 44 h-44Z" fill="#c98a6b" />
      {two ? <>{person(170, 0)}{person(340, 1)}</> : person(250, 0)}
    </svg>
  );
}

function Player({ unit, src, onDone }: { unit: ShadowUnit; src: Src; onDone: () => void }) {
  const isDialogue = src === 'dialogue';
  const qa = src === 'qa';
  const [idx, setIdx] = useState(0);
  const [auto, setAuto] = useState(false);
  const [loop, setLoop] = useState(false);
  const [flow, setFlow] = useState(false);
  const [role, setRole] = useState<Role>('none');
  const [showZh, setShowZh] = useState(true);
  const [showPy, setShowPy] = useState(true);
  const [showVi, setShowVi] = useState(true);
  const [reveal, setReveal] = useState(false);
  const [panel, setPanel] = useState<'each' | 'all'>('all');
  const [rate, setRate] = useState(getSpeechSettings().rate);
  const [recording, setRecording] = useState(false);
  const [recUrl, setRecUrl] = useState<string | null>(null);
  const { starred, toggle } = useStarred();
  const timer = useRef<number | undefined>(undefined);
  const recRef = useRef<MediaRecorder | null>(null);
  const origRate = useRef(getSpeechSettings().rate);
  const lines = unit.lines as QLine[];
  const line = lines[idx];
  const key = `s:${unit.id}:${idx}`;
  const talking = auto && !reveal;

  const clear = () => { if (timer.current) window.clearTimeout(timer.current); timer.current = undefined; };
  useEffect(() => () => { clear(); stopSpeaking(); setSpeechSettings({ rate: origRate.current }); recRef.current?.stream.getTracks().forEach((t) => t.stop()); }, []);

  const stateRef = useRef({ auto, loop, flow, role, idx });
  stateRef.current = { auto, loop, flow, role, idx };
  const gapFor = (zh: string) => (stateRef.current.flow ? 350 : 900 + zh.length * 420);

  const run = useCallback((i: number) => {
    clear(); setIdx(i); setRecUrl(null); setReveal(false);
    const l = lines[i];
    const advance = () => {
      const s = stateRef.current;
      if (!s.auto) return;
      if (s.loop) { run(i); return; }
      if (i + 1 >= lines.length) { setAuto(false); onDone(); return; }
      run(i + 1);
    };
    if (qa) {
      const a = l.ans; let d1 = false;
      const afterQ = () => {
        if (d1) return; d1 = true; clear();
        timer.current = window.setTimeout(() => {
          setReveal(true);
          if (!a) { advance(); return; }
          let d2 = false;
          const afterA = () => { if (d2) return; d2 = true; clear(); timer.current = window.setTimeout(advance, gapFor(a.zh)); };
          speakChinese(a.zh, afterA);
          timer.current = window.setTimeout(afterA, 3000 + a.zh.length * 600);
        }, 1800 + (a?.zh.length ?? 4) * 500);
      };
      speakChinese(l.zh, afterQ);
      timer.current = window.setTimeout(afterQ, 3000 + l.zh.length * 600);
      return;
    }
    if (isDialogue && stateRef.current.role !== 'none' && l.role === stateRef.current.role) {
      timer.current = window.setTimeout(advance, 1500 + l.zh.length * 520); // lượt của bạn
      return;
    }
    let finished = false;
    const after = () => { if (finished) return; finished = true; clear(); timer.current = window.setTimeout(advance, gapFor(l.zh)); };
    speakChinese(l.zh, after);
    timer.current = window.setTimeout(after, 3000 + l.zh.length * 600);
  }, [lines, isDialogue, qa, onDone]);

  const stopAuto = () => { setAuto(false); stateRef.current.auto = false; clear(); stopSpeaking(); };
  const toggleAuto = () => {
    if (auto) { stopAuto(); return; }
    recordActivity(); setAuto(true); stateRef.current.auto = true; run(idx);
  };
  const go = (i: number) => {
    const n = Math.max(0, Math.min(lines.length - 1, i));
    if (stateRef.current.auto) run(n); else { clear(); stopSpeaking(); setIdx(n); setRecUrl(null); setReveal(false); }
  };
  const replay = () => { stopAuto(); speakChinese(line.zh); };
  const changeRate = (v: number) => { setRate(v); setSpeechSettings({ rate: v }); };

  const startRec = async () => {
    try {
      stopAuto();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream); const chunks: Blob[] = [];
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = () => { stream.getTracks().forEach((t) => t.stop()); setRecUrl(URL.createObjectURL(new Blob(chunks, { type: mr.mimeType }))); };
      mr.start(); recRef.current = mr; setRecording(true);
    } catch { alert('Không truy cập được micro. Hãy cho phép quyền micro trên trình duyệt.'); }
  };
  const stopRec = () => { recRef.current?.stop(); setRecording(false); };

  const keysRef = useRef({ toggleAuto, go, replay, star: () => toggle(key), loop: () => setLoop((l) => !l) });
  keysRef.current = { toggleAuto, go, replay, star: () => toggle(key), loop: () => setLoop((l) => !l) };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return;
      const k = keysRef.current;
      if (e.key === ' ') { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); k.toggleAuto(); }
      else if (e.key === 'ArrowRight') k.go(stateRef.current.idx + 1);
      else if (e.key === 'ArrowLeft') k.go(stateRef.current.idx - 1);
      else if (e.key === 'ArrowDown') { e.preventDefault(); k.star(); }
      else if (e.key.toLowerCase() === 'r') k.replay();
      else if (e.key.toLowerCase() === 'l') k.loop();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Tách từ cho câu hiện tại (và đáp án nếu là Vấn đáp)
  const segs = useMemo(() => tokenizeSentence(line.zh), [line.zh]);
  const words = useMemo(() => {
    const seen = new Set<string>();
    return segs.filter((s) => s.isWord && stripPunct(s.text) && !seen.has(s.text) && seen.add(s.text));
  }, [segs]);
  const wordKey = (t: string) => { const v = lookupWord(t); return v ? vocabKey(v) : stripPunct(t); };

  const mineNow = isDialogue && role !== 'none' && line.role === role;
  const speaker = line.role === 'B' ? 1 : 0;
  const chip = (on: boolean) => `rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${on ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-950/40 dark:text-primary-300' : 'border-gray-300 text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800'}`;
  const ctl = 'inline-flex items-center gap-1.5 rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800';
  const panelCls = 'rounded-3xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900/60';
  const hl = 'rounded-md bg-primary-100 px-1 text-primary-800 dark:bg-primary-500/25 dark:text-primary-100';

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      {/* ===== Cột trái: người học ===== */}
      <div className={`${panelCls} space-y-4 ${mineNow ? 'ring-2 ring-primary-400' : ''}`}>
        <div className="h-52 overflow-hidden rounded-2xl sm:h-60">
          <Scene seed={unit.id} two={isDialogue || qa} speaker={qa ? 0 : speaker} talking={talking} />
        </div>

        {isDialogue && (
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-xs ${muted}`}>Đóng vai:</span>
            <button className={chip(role === 'none')} onClick={() => setRole('none')}>Chỉ nghe</button>
            <button className={chip(role === 'A')} onClick={() => setRole('A')}>Tôi nói vai A</button>
            <button className={chip(role === 'B')} onClick={() => setRole('B')}>Tôi nói vai B</button>
          </div>
        )}

        <div className="flex items-center justify-between text-xs">
          <span className={muted}>câu {idx + 1}/{lines.length}{line.role ? ` · Vai ${line.role}${mineNow ? ' · đến lượt bạn nói' : ''}` : ''}{qa ? ' · câu hỏi' : ''}</span>
          <button onClick={() => toggle(key)} aria-label="Đánh dấu sao" className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${starred.has(key) ? 'border-accent-500 text-accent-500' : 'border-gray-300 text-gray-400 hover:text-accent-500 dark:border-gray-700'}`}><Star className={`h-4 w-4 ${starred.has(key) ? 'fill-current' : ''}`} /></button>
        </div>

        {/* Ô chữ tách từ: bấm để nghe từng từ */}
        <div className={`font-hanzi flex flex-wrap items-end gap-x-1 gap-y-2 ${showZh ? '' : 'select-none blur-md'}`}>
          {segs.map((s, i) => {
            const w = s.isWord && stripPunct(s.text);
            return (
              <button key={i} disabled={!w} onClick={() => w && speakChinese(stripPunct(s.text))} className="group flex flex-col items-center">
                {showPy && <span className="h-4 text-[11px] leading-4 text-primary-500">{w ? s.pinyin : ''}</span>}
                <span className={`border-b-2 px-1 text-3xl font-medium text-gray-900 dark:text-gray-100 sm:text-4xl ${w ? 'border-gray-300 group-hover:border-primary-500 dark:border-gray-600' : 'border-transparent'}`}>{s.text}</span>
              </button>
            );
          })}
        </div>
        {showPy && <div><TonePinyin text={line.py} className="text-sm" /></div>}
        {showVi && <div className="text-base font-semibold text-gray-900 dark:text-gray-100">{line.vi}</div>}

        {qa && (
          <div className="rounded-2xl border border-dashed border-primary-400/60 p-3">
            <div className="mb-1 flex items-center justify-between text-xs"><span className="font-bold text-primary-500">Đáp án gợi ý</span>
              {!reveal && <button className={chip(false)} onClick={() => { setReveal(true); if (line.ans) speakChinese(line.ans.zh); }}><Eye className="mr-1 inline h-3.5 w-3.5" />Xem đáp án</button>}</div>
            {line.ans && (
              <div className={reveal ? '' : 'select-none blur-md'}>
                <div className="font-hanzi text-xl font-bold text-gray-900 dark:text-gray-100">{line.ans.zh}</div>
                <TonePinyin text={line.ans.py} className="text-sm" />
                <div className={`text-sm ${muted}`}>{line.ans.vi}</div>
              </div>
            )}
          </div>
        )}
        {recUrl && <audio src={recUrl} controls className="h-9 w-full" />}

        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => go(idx - 1)} className={ctl} aria-label="Câu trước"><SkipBack className="h-4 w-4" /></button>
          <button onClick={toggleAuto} className="inline-flex items-center gap-1.5 rounded-xl bg-primary-600 px-5 py-2 text-sm font-semibold text-white shadow-md shadow-primary-600/30 hover:bg-primary-700">{auto ? <><Pause className="h-4 w-4" /> Dừng</> : <><Play className="h-4 w-4" /> Tự động</>}</button>
          <button onClick={() => go(idx + 1)} className={ctl} aria-label="Câu sau"><SkipForward className="h-4 w-4" /></button>
          <button onClick={replay} className={ctl}><Volume2 className="h-4 w-4" /> Nghe lại</button>
          <button onClick={() => setLoop(!loop)} className={`${ctl} ${loop ? '!border-primary-500 !text-primary-600' : ''}`}><Repeat className="h-4 w-4" /> Lặp câu</button>
          {recording
            ? <button onClick={stopRec} className={`${ctl} !border-error-600 !bg-error-600 !text-white`}><Square className="h-4 w-4" /> Dừng ghi</button>
            : <button onClick={startRec} className={ctl}><Mic className="h-4 w-4" /> Ghi âm</button>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {RATES.map((r) => <button key={r.label} className={chip(Math.abs(rate - r.v) < 0.01)} onClick={() => changeRate(r.v)}>{r.label}</button>)}
          <span className="mx-1 h-4 w-px bg-gray-300 dark:bg-gray-700" />
          <button className={chip(showZh)} onClick={() => setShowZh(!showZh)}>Chữ Hán</button>
          <button className={chip(showPy)} onClick={() => setShowPy(!showPy)}>Pinyin</button>
          <button className={chip(showVi)} onClick={() => setShowVi(!showVi)}>Nghĩa</button>
          <button className={chip(flow)} onClick={() => setFlow(!flow)} title="Đọc liền một mạch, không chờ bạn nói theo">Đọc liền</button>
        </div>
        <p className={`text-xs ${muted}`}>Phím tắt: Space tự động · ← → đổi câu · R nghe lại · L lặp · ↓ ★</p>

        {/* Phân tích từ */}
        <div>
          <div className="mb-2 flex items-baseline justify-between"><h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">Phân tích từ</h3><span className={`text-xs ${muted}`}>{words.length} từ · bấm chữ để nghe, bấm ★ để học</span></div>
          <div className="grid gap-2 sm:grid-cols-3">
            {words.map((w) => {
              const k = wordKey(w.text); const hv = hvOf(w.text); const on = starred.has(k);
              return (
                <div key={w.text} className="relative rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900">
                  <button onClick={() => speakChinese(stripPunct(w.text))} className="block w-full text-left">
                    <div className="font-hanzi pr-6 text-xl font-bold text-gray-900 dark:text-gray-100">{stripPunct(w.text)}</div>
                    <div className="text-xs text-primary-500">{w.pinyin}</div>
                    <div className="mt-0.5 text-sm font-semibold text-gray-800 dark:text-gray-200">{w.meaning || '—'}</div>
                    {hv && <div className={`text-[11px] ${muted}`}>Hán Việt: {hv}</div>}
                  </button>
                  <button onClick={() => toggle(k)} aria-label="Đánh dấu sao từ này" className={`absolute right-2 top-2 ${on ? 'text-accent-500' : 'text-gray-400 hover:text-accent-500'}`}><Star className={`h-4 w-4 ${on ? 'fill-current' : ''}`} /></button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ===== Cột phải: nội dung bài ===== */}
      <div className={`${panelCls} lg:sticky lg:top-4`}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">Nội dung {isDialogue ? 'hội thoại' : 'đoạn văn'}</h3>
          <span className={`text-xs ${muted}`}>{lines.length} câu</span>
        </div>
        <div className="mb-3 inline-flex rounded-full border border-gray-200 p-0.5 text-xs font-semibold dark:border-gray-700">
          {([['each', 'Từng câu'], ['all', 'Cả đoạn']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setPanel(k)} className={`rounded-full px-3 py-1 ${panel === k ? 'bg-primary-500 text-white' : muted}`}>{l}</button>
          ))}
        </div>
        {panel === 'each' ? (
          <div className="scrollbar-thin max-h-[32rem] space-y-1.5 overflow-y-auto pr-1">
            {lines.map((l, i) => (
              <button key={i} onClick={() => go(i)} className={`block w-full rounded-xl border p-2.5 text-left transition-colors ${i === idx ? 'border-primary-400 bg-primary-50 dark:bg-primary-950/30' : 'border-transparent hover:bg-gray-100 dark:hover:bg-gray-800/60'}`}>
                <div className="font-hanzi text-base font-bold text-gray-900 dark:text-gray-100">{l.role && <span className="mr-1.5 text-xs text-primary-500">{l.role}</span>}{l.zh}</div>
                <TonePinyin text={l.py} className="text-xs" />
                {showVi && <div className={`text-xs ${muted}`}>{l.vi}</div>}
              </button>
            ))}
          </div>
        ) : (
          <div className="scrollbar-thin max-h-[32rem] overflow-y-auto pr-1">
            <p className="font-hanzi text-lg font-bold leading-9 text-gray-900 dark:text-gray-100">
              {lines.map((l, i) => (
                <span key={i}>
                  {isDialogue && l.role && (i === 0 || lines[i - 1].role !== l.role) && <span className="mr-1 text-xs text-primary-500">{l.role}:</span>}
                  <span onClick={() => go(i)} className={`cursor-pointer ${i === idx ? hl : ''}`}>{l.zh}</span>{' '}
                </span>
              ))}
            </p>
            {showVi && (
              <p className={`mt-3 border-t border-dashed border-gray-300 pt-3 text-sm leading-7 dark:border-gray-700 ${muted}`}>
                {lines.map((l, i) => <span key={i} onClick={() => go(i)} className={`cursor-pointer ${i === idx ? hl : ''}`}>{l.vi} </span>)}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
