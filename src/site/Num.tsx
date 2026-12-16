// The site's one typographic rule: every number is set in Bodoni Moda (prices, times,
// temperatures, sizes, order codes), every word in Archivo.
import { Fragment } from 'react';

// A number with its inner separators (12.50, 7:40, 1,200), and a degree sign or an inch mark after it.
const NUMBER = /(\d(?:[\d.,:]*\d)?(?:\s?°\s?[FC]|″)?)/g;

/** Text with its numbers wrapped in the serif. Words stay as they are. */
export function WithNumerals({ text }: { text: string }) {
  const parts = text.split(NUMBER);
  return <>{parts.map((p, i) => (i % 2 ? <span key={i} className="num">{p}</span> : <Fragment key={i}>{p}</Fragment>))}</>;
}

/** Inches written as 12" become 12″ (a double prime); any other quotation mark is left alone. */
export const inches = (s: string) => s.replace(/(\d)\s?"/g, '$1″');
