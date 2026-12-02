/** Lưu / đọc JSON trong localStorage, không bao giờ ném lỗi (chế độ riêng tư, hết dung lượng...). */
export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

/** Điểm cao nhất của từng bài kiểm tra. */
const TEST_KEY = 'han_tests_v1';
export type TestScores = Record<string, { best: number; total: number; at: string }>;
export const loadTestScores = () => loadJSON<TestScores>(TEST_KEY, {});
export function recordTestScore(id: string, score: number, total: number): TestScores {
  const all = loadTestScores();
  const prev = all[id];
  const pct = total ? score / total : 0;
  if (!prev || pct >= prev.best / Math.max(1, prev.total)) all[id] = { best: score, total, at: new Date().toISOString() };
  saveJSON(TEST_KEY, all);
  return all;
}
