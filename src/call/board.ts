export type Segment = { text: string; hidden: boolean };

/** Splits "I [[would like]] a coffee" into visible and hidden parts. */
export function parseHidden(text: string): Segment[] {
  return text
    .split(/(\[\[.*?\]\])/)
    .filter(Boolean)
    .map((part) =>
      part.startsWith('[[') && part.endsWith(']]')
        ? { text: part.slice(2, -2), hidden: true }
        : { text: part, hidden: false },
    );
}
