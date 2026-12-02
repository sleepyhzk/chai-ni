import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, Repeat, Mic, Square, Star } from 'lucide-react';
import { PageHeader, BackBar, Tabs, card, muted, btnPrimary, btnGhost, TonePinyin } from '@/components/Ui';
import { Sentence } from '@/components/Sentence';
import { useStarred } from '@/hooks/useStarred';
import { DIALOGUE_UNITS, PASSAGE_UNITS } from '@/data/shadowData';
import type { ShadowUnit } from '@/data/shadowData';
import { CONVERSATION_SENTENCES, CONVERSATION_CATEGORIES } from '@/data/conversationData';
import { speakChinese, stopSpeaking, getSpeechSettings, setSpeechSettings, DEFAULT_RATE } from '@/lib/speech';
import { recordActivity } from '@/lib/activity';

type Src = 'dialogue' | 'passage' | 'conv';
type Role = 'none' | 'A' | 'B';

const CONV_UNITS: ShadowUnit[] = CONVERSATION_CATEGORIES.map((c, n) => ({
  id: `c${n}`,
  hsk: 1 as const,
  title: c.label,
  vi: 'Câu giao tiếp',
  lines: CONVERSATION_SENTENCES.filter((s) => s.category === c.key).map((s) => ({ zh: s.chinese, py: s.pinyin, vi: s.vietnamese })),
})).filter((u) => u.lines.length);

const SRC_UNITS: Record<Src, ShadowUnit[]> = { dialogue: DIALOGUE_UNITS, passage: PASSAGE_UNITS, conv: CONV_UNITS };
const RATES = [{ label: 'Chậm', v: 0.6 }, { label: 'Thường', v: DEFAULT_RATE }, { label: 'Nhanh', v: 1.05 }];

export function ShadowingView() {
  const [src, setSrc] = useState<Src>('dialogue');
  const [hsk, setHsk] = useState<'all' | '1' | '2' | '3'>('all');
  const [unit, setUnit] = useState<ShadowUnit | null>(null);
  const units = SRC_UNITS[src].filter((u) => hsk === 'all' || String(u.hsk) === hsk);

  if (unit) return <Player key={unit.id} unit={unit} isDialogue={src === 'dialogue'} onBack={() => setUnit(null)} />;

  return (
    <div className="space-y-6">
      <PageHeader index="07" kicker="音読" title="Shadowing" sub="Nghe từng câu rồi nói theo ngay để quen nhịp điệu và thanh điệu. Có thể đóng vai trong hội thoại, ghi âm giọng mình và nghe lại." />
      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={src} onChange={(v) => { setSrc(v); setHsk('all'); }} items={[{ key: 'dialogue', label: 'Hội thoại 2 người', count: DIALOGUE_UNITS.length }, { key: 'passage', label: 'Đoạn văn 1 người', count: PASSAGE_UNITS.length }, { key: 'conv', label: 'Câu giao tiếp', count: CONV_UNITS.length }]} />
        {src !== 'conv' && <Tabs value={hsk} onChange={setHsk} items={[{ key: 'all', label: 'Tất cả' }, { key: '1', label: 'HSK 1' }, { key: '2', label: 'HSK 2' }, { key: '3', label: 'HSK 3' }]} />}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {units.map((u, i) => (
          <button key={u.id} onClick={() => setUnit(u)} className={`${card} text-left transition-all hover:-translate-y-0.5 hover:border-primary-400 hover:shadow-md`}>
            <div className="text-xs font-semibold text-primary-600 dark:text-primary-400">{String(i + 1).padStart(2, '0')}{src !== 'conv' ? ` · HSK ${u.hsk}` : ''} · {u.lines.length} câu</div>
            <h3 className="font-hanzi mt-1 text-lg font-bold text-gray-900 dark:text-gray-100">{u.title}</h3>
            <p className={`text-sm ${muted}`}>{u.vi}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

function Player({ unit, isDialogue, onBack }: { unit: ShadowUnit; isDialogue: boolean; onBack: () => void }) {
  const [idx, setIdx] = useState(0);
  const [auto, setAuto] = useState(false);
  const [loop, setLoop] = useState(false);
  const [flow, setFlow] = useState(false); // đọc liền, không chờ nói theo
  const [role, setRole] = useState<Role>('none');
  const [showZh, setShowZh] = useState(true);
  const [showPy, setShowPy] = useState(true);
  const [showVi, setShowVi] = useState(true);
  const [rate, setRate] = useState(getSpeechSettings().rate);
  const [recording, setRecording] = useState(false);
  const [recUrl, setRecUrl] = useState<string | null>(null);
  const { starred, toggle } = useStarred();
  const timer = useRef<number | undefined>(undefined);
  const recRef = useRef<MediaRecorder | null>(null);
  const origRate = useRef(getSpeechSettings().rate);
  const lines = unit.lines;
  const line = lines[idx];
  const key = `s:${unit.id}:${idx}`;

  const clear = () => { if (timer.current) window.clearTimeout(timer.current); timer.current = undefined; };

  // Dọn dẹp khi rời trang
  useEffect(() => () => { clear(); stopSpeaking(); setSpeechSettings({ rate: origRate.current }); recRef.current?.stream.getTracks().forEach((t) => t.stop()); }, []);

  const stateRef = useRef({ auto, loop, flow, role, idx });
  stateRef.current = { auto, loop, flow, role, idx };

  const gapFor = (zh: string) => (stateRef.current.flow ? 350 : 900 + zh.length * 420);

  const run = useCallback((i: number) => {
    clear();
    setIdx(i);
    setRecUrl(null);
    const l = lines[i];
    const advance = () => {
      const s = stateRef.current;
      if (!s.auto) return;
      if (s.loop) { run(i); return; }
      if (i + 1 >= lines.length) { setAuto(false); return; }
      run(i + 1);
    };
    const mine = isDialogue && stateRef.current.role !== 'none' && l.role === stateRef.current.role;
    if (mine) {
      // Lượt của bạn: chờ bạn nói
      timer.current = window.setTimeout(advance, 1500 + l.zh.length * 520);
      return;
    }
    let finished = false;
    const after = () => { if (finished) return; finished = true; clear(); timer.current = window.setTimeout(advance, gapFor(l.zh)); };
    speakChinese(l.zh, after);
    // dự phòng khi trình duyệt không bắn sự kiện kết thúc
    timer.current = window.setTimeout(after, 3000 + l.zh.length * 600);
  }, [lines, isDialogue]);

  const toggleAuto = () => {
    if (auto) { setAuto(false); stateRef.current.auto = false; clear(); stopSpeaking(); return; }
    recordActivity();
    setAuto(true); stateRef.current.auto = true;
    run(idx);
  };
  const go = (i: number) => {
    const n = Math.max(0, Math.min(lines.length - 1, i));
    if (auto) run(n); else { clear(); setIdx(n); setRecUrl(null); }
  };
  const replay = () => { clear(); setAuto(false); stateRef.current.auto = false; speakChinese(line.zh); };

  const changeRate = (v: number) => { setRate(v); setSpeechSettings({ rate: v }); };

  const startRec = async () => {
    try {
      stopSpeaking(); clear(); setAuto(false);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks: Blob[] = [];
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

  const mineNow = isDialogue && role !== 'none' && line.role === role;
  const chip = (on: boolean) => `rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${on ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-950/40 dark:text-primary-300' : 'border-gray-300 text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800'}`;
  const text = useMemo(() => lines.map((l) => l.zh).join(''), [lines]);
  void text;

  return (
    <div className="space-y-5">
      <BackBar onBack={() => { clear(); stopSpeaking(); onBack(); }} label="Danh sách" />
      <PageHeader kicker="音読" title={unit.title} sub={unit.vi} />

      {isDialogue && (
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-sm ${muted}`}>Đóng vai:</span>
          <button className={chip(role === 'none')} onClick={() => setRole('none')}>Chỉ nghe</button>
          <button className={chip(role === 'A')} onClick={() => setRole('A')}>Tôi nói vai A</button>
          <button className={chip(role === 'B')} onClick={() => setRole('B')}>Tôi nói vai B</button>
        </div>
      )}

      <div className={`${card} text-center ${mineNow ? 'ring-2 ring-primary-400' : ''}`}>
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold text-primary-600 dark:text-primary-400">{isDialogue && line.role ? `Vai ${line.role}${mineNow ? ' · đến lượt bạn nói' : ''}` : `Câu ${idx + 1}/${lines.length}`}</span>
          <span className={muted}>{idx + 1}/{lines.length}</span>
        </div>
        <div className={`font-hanzi text-3xl font-bold leading-snug text-gray-900 dark:text-gray-100 sm:text-4xl ${showZh ? '' : 'blur-md select-none'}`}>{line.zh}</div>
        {showPy && <div className="mt-2"><TonePinyin text={line.py} className="text-lg" /></div>}
        {showVi && <div className={`mt-2 text-base ${muted}`}>{line.vi}</div>}
        {recUrl && <audio src={recUrl} controls className="mx-auto mt-4 h-9" />}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button onClick={() => go(idx - 1)} className={btnGhost} aria-label="Câu trước"><SkipBack className="h-4 w-4" /></button>
        <button onClick={toggleAuto} className={`${btnPrimary} !px-6`}>{auto ? <><Pause className="h-4 w-4" /> Dừng</> : <><Play className="h-4 w-4" /> Tự động</>}</button>
        <button onClick={() => go(idx + 1)} className={btnGhost} aria-label="Câu sau"><SkipForward className="h-4 w-4" /></button>
        <button onClick={replay} className={btnGhost}><Volume2 className="h-4 w-4" /> Nghe lại</button>
        <button onClick={() => setLoop(!loop)} className={`${btnGhost} ${loop ? '!border-primary-500 !text-primary-600' : ''}`}><Repeat className="h-4 w-4" /> Lặp câu</button>
        {recording ? <button onClick={stopRec} className={`${btnPrimary} !bg-error-600`}><Square className="h-4 w-4" /> Dừng ghi</button> : <button onClick={startRec} className={btnGhost}><Mic className="h-4 w-4" /> Ghi âm</button>}
        <button onClick={() => toggle(key)} className={`${btnGhost} ${starred.has(key) ? '!border-accent-500 !text-accent-600' : ''}`}><Star className={`h-4 w-4 ${starred.has(key) ? 'fill-current' : ''}`} /> ★</button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {RATES.map((r) => <button key={r.label} className={chip(Math.abs(rate - r.v) < 0.01)} onClick={() => changeRate(r.v)}>{r.label}</button>)}
        <span className="mx-1 h-4 w-px bg-gray-300 dark:bg-gray-700" />
        <button className={chip(showZh)} onClick={() => setShowZh(!showZh)}>Chữ Hán</button>
        <button className={chip(showPy)} onClick={() => setShowPy(!showPy)}>Pinyin</button>
        <button className={chip(showVi)} onClick={() => setShowVi(!showVi)}>Nghĩa</button>
        <button className={chip(flow)} onClick={() => setFlow(!flow)} title="Đọc liền một mạch, không chờ bạn nói theo">Đọc liền</button>
      </div>
      <p className={`text-center text-xs ${muted}`}>Phím tắt: Space tự động · ← → đổi câu · R nghe lại · L lặp · ↓ ★</p>

      <div className="space-y-2">
        <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">Danh sách câu</h3>
        {lines.map((l, i) => (
          <div key={i} className={`${i === idx ? 'rounded-xl ring-2 ring-primary-400' : ''}`} onClick={() => go(i)}>
            <Sentence zh={l.zh} py={l.py} vi={l.vi} starKey={`s:${unit.id}:${i}`} hideVi={!showVi} />
          </div>
        ))}
      </div>
    </div>
  );
}
