// Parse JSON that is still being streamed, e.g. '{"overview":"Sourdough is', so the
// overlay can show the digest while the model is still writing it.
//
// Strategy: close any open string and brackets and try JSON.parse. If the cut fell
// somewhere a value can't end (after a key, a colon, a comma, inside a number or
// literal), back off to the last point between values and close from there.

interface Cut {
  at: number; // slice the text here
  closers: string; // then append these
}

export function parsePartialJson<T = unknown>(text: string): T | undefined {
  const stack: string[] = [];
  const cuts: Cut[] = [];
  let inString = false;
  let escape = false;
  let stringIsKey = false;
  // Is the next string an object key? True right after '{' or ',' inside an object.
  let expectKey = false;

  const closersFor = (s: string[]) =>
    s
      .slice()
      .reverse()
      .map((c) => (c === '{' ? '}' : ']'))
      .join('');

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escape) escape = false;
      else if (ch === '\\') escape = true;
      else if (ch === '"') {
        inString = false;
        if (!stringIsKey) cuts.push({ at: i + 1, closers: closersFor(stack) });
      }
      continue;
    }
    switch (ch) {
      case '"':
        inString = true;
        stringIsKey = expectKey;
        expectKey = false;
        break;
      case '{':
        stack.push('{');
        expectKey = true;
        cuts.push({ at: i + 1, closers: closersFor(stack) });
        break;
      case '[':
        stack.push('[');
        cuts.push({ at: i + 1, closers: closersFor(stack) });
        break;
      case '}':
      case ']':
        stack.pop();
        cuts.push({ at: i + 1, closers: closersFor(stack) });
        break;
      case ',':
        // Cut before the comma: everything up to here is complete.
        cuts.push({ at: i, closers: closersFor(stack) });
        expectKey = stack[stack.length - 1] === '{';
        break;
      default:
        // Numbers / true / false / null end at the next delimiter; record after them.
        if (/[0-9el]/.test(ch) && /[\s,}\]]/.test(text[i + 1] ?? '')) {
          cuts.push({ at: i + 1, closers: closersFor(stack) });
        }
    }
  }

  // 1) Whole text, with an open (non-key) string closed: lets text grow as it streams.
  if (inString && !stringIsKey) {
    const body = escape ? text.slice(0, -1) : text;
    try {
      return JSON.parse(body + '"' + closersFor(stack)) as T;
    } catch {
      /* fall through */
    }
  }
  if (!inString) {
    try {
      return JSON.parse(text + closersFor(stack)) as T;
    } catch {
      /* fall through */
    }
  }
  // 2) Back off to the last few safe points.
  for (let k = cuts.length - 1, tries = 0; k >= 0 && tries < 6; k--, tries++) {
    const c = cuts[k];
    try {
      return JSON.parse(text.slice(0, c.at) + c.closers) as T;
    } catch {
      /* keep backing off */
    }
  }
  return undefined;
}
