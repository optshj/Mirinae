import Hangul from 'hangul-js';

const JAMO: Record<string, [string, string]> = {
  KeyQ: ['ㅂ', 'ㅃ'],
  KeyW: ['ㅈ', 'ㅉ'],
  KeyE: ['ㄷ', 'ㄸ'],
  KeyR: ['ㄱ', 'ㄲ'],
  KeyT: ['ㅅ', 'ㅆ'],
  KeyY: ['ㅛ', 'ㅛ'],
  KeyU: ['ㅕ', 'ㅕ'],
  KeyI: ['ㅑ', 'ㅑ'],
  KeyO: ['ㅐ', 'ㅒ'],
  KeyP: ['ㅔ', 'ㅖ'],
  KeyA: ['ㅁ', 'ㅁ'],
  KeyS: ['ㄴ', 'ㄴ'],
  KeyD: ['ㅇ', 'ㅇ'],
  KeyF: ['ㄹ', 'ㄹ'],
  KeyG: ['ㅎ', 'ㅎ'],
  KeyH: ['ㅗ', 'ㅗ'],
  KeyJ: ['ㅓ', 'ㅓ'],
  KeyK: ['ㅏ', 'ㅏ'],
  KeyL: ['ㅣ', 'ㅣ'],
  KeyZ: ['ㅋ', 'ㅋ'],
  KeyX: ['ㅌ', 'ㅌ'],
  KeyC: ['ㅊ', 'ㅊ'],
  KeyV: ['ㅍ', 'ㅍ'],
  KeyB: ['ㅠ', 'ㅠ'],
  KeyN: ['ㅜ', 'ㅜ'],
  KeyM: ['ㅡ', 'ㅡ']
};
const HANGUL = /[ㄱ-ㅎㅏ-ㅣ가-힣]/g;

type Edit = { text: string; caret: number };

/** 자모 하나(또는 그냥 글자)를 친다. composing이면 커서 앞 글자에 이어 붙여 다시 조합한다 (안 + ㅕ → 아녀) */
function typeJamo(text: string, start: number, end: number, jamo: string, composing: boolean): Edit {
  if (composing && start === end && start > 0) {
    const assembled = Hangul.assemble([...Hangul.disassemble(text[start - 1]), jamo]);
    return { text: text.slice(0, start - 1) + assembled + text.slice(end), caret: start - 1 + assembled.length };
  }
  return { text: text.slice(0, start) + jamo + text.slice(end), caret: start + jamo.length };
}

/** 조합 중 백스페이스: 커서 앞 글자에서 자모 하나만 지운다 (괜 → 괘 → 과 → ㄱ → '') */
function eraseJamo(text: string, caret: number): Edit {
  const jamos = Hangul.disassemble(text[caret - 1]);
  jamos.pop();
  const assembled = Hangul.assemble(jamos);
  return { text: text.slice(0, caret - 1) + assembled + text.slice(caret), caret: caret - 1 + assembled.length };
}

/** React 제어 입력칸도 onChange가 불리도록 값을 바꾸고 input 이벤트를 낸다 */
function apply(input: HTMLInputElement, { text, caret }: Edit) {
  input.setRangeText(text, 0, input.value.length);
  input.setSelectionRange(caret, caret);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

/** 입력칸 ref에 붙여 리스너를 단다 */
function hangulIme(input: HTMLInputElement | null) {
  if (!input || window.api.platform !== 'win32') return;
  let composing = false;
  const stop = () => (composing = false);

  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Process') {
      if (e.key !== 'Shift') stop();
      return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const start = input.selectionStart ?? 0;
    const end = input.selectionEnd ?? 0;
    const jamo = JAMO[e.code];
    if (jamo) {
      e.preventDefault();
      apply(input, typeJamo(input.value, start, end, jamo[e.shiftKey ? 1 : 0], composing));
      composing = true;
    } else if (e.code === 'Backspace' && composing && start === end && start) {
      e.preventDefault();
      const edit = eraseJamo(input.value, start);
      apply(input, edit);
      composing = edit.caret === start; // 글자가 통째로 지워지면 조합 끝
    } else {
      stop(); // 스페이스·숫자·문장부호·방향키 등은 조합을 끝내고 그대로 둔다
    }
  });

  // IME가 탐색기 쪽에서 조합해 넘기는 완성 글자는 버린다 (위에서 직접 넣었다). 섞여 온 공백·숫자 등은 살린다
  input.addEventListener('beforeinput', (e) => {
    if (e.inputType !== 'insertText' || !e.data?.match(HANGUL)) return;
    e.preventDefault();
    const rest = e.data.replace(HANGUL, '');
    if (!rest) return;
    stop();
    apply(input, typeJamo(input.value, input.selectionStart ?? 0, input.selectionEnd ?? 0, rest, false));
  });

  input.addEventListener('pointerdown', stop);
  input.addEventListener('blur', stop);
}

/** 입력칸. Windows에선 바탕화면에 붙은 창에서도 한글 조합이 보이도록 hangulIme를 붙인다 */
export function Input(props: React.ComponentProps<'input'>) {
  return <input autoComplete="off" {...props} ref={hangulIme} />;
}
