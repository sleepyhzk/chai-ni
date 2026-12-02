import { shuffle } from './shuffle';

/** Trộn đáp án đúng với các đáp án gây nhiễu (không trùng, tối đa n lựa chọn). */
export function makeChoices(correct: string, pool: string[], n = 4): { options: string[]; answer: number } {
  const wrong = shuffle(Array.from(new Set(pool.filter((p) => p && p !== correct)))).slice(0, n - 1);
  const options = shuffle([correct, ...wrong]);
  return { options, answer: options.indexOf(correct) };
}

export interface QuizQ {
  id: string;
  /** Loại câu, hiển thị nhãn nhỏ phía trên. */
  kind: string;
  prompt: string;
  /** Dòng phụ (pinyin, gợi ý...). */
  sub?: string;
  /** Chữ cho giọng đọc; nếu có sẽ hiện nút loa. */
  speak?: string;
  /** Chỉ hiện nút loa sau khi trả lời (khi tiếng đọc làm lộ đáp án). */
  speakAfter?: boolean;
  options: string[];
  answer: number;
  explain?: string;
  /** Khóa ★ để thêm vào Ghi nhớ khi trả lời sai. */
  memoKey?: string;
  /** Chữ Hán lớn hay câu bình thường */
  big?: boolean;
}
