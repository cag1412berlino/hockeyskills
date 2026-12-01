// Für die Sprachaufnahmen (tools/stimme.js): Zahlen und Abkürzungen so ausschreiben, wie sie
// gesprochen werden sollen. Die App selbst sagt keine wechselnden Zahlen, nur feste in Abzeichen und Aufgaben.

/** Zahl als deutsches Wort (bis unter eine Million, dazu glatte Millionen). */
export function numberWords(n) {
  const ONES = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
  const TENS = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
  const under100 = (x) => {
    if (x < 20) return ONES[x];
    const t = TENS[Math.floor(x / 10)], o = x % 10;
    return o ? `${o === 1 ? 'ein' : ONES[o]}und${t}` : t;
  };
  const under1000 = (x) => {
    const h = Math.floor(x / 100), r = x % 100;
    return `${h ? `${h === 1 ? 'ein' : ONES[h]}hundert` : ''}${r ? under100(r) : ''}` || 'null';
  };
  if (n >= 1e6 && n % 1e6 === 0) return n === 1e6 ? 'eine Million' : `${under1000(n / 1e6)} Millionen`;
  const th = Math.floor(n / 1000), r = n % 1000;
  if (!th) return under1000(r);
  return `${th === 1 ? 'ein' : under1000(th)}tausend${r ? under1000(r) : ''}`;
}

/** Was ElevenLabs vorgelesen bekommt: Zahlen und Abkürzungen ausgeschrieben, damit es sauber klingt. */
export function spoken(text) {
  return text
    .replace(/km\/h/g, 'Kilometer pro Stunde')
    .replace(/(\d{1,2}):(\d{2}) Uhr/g, (_, h, m) => `${numberWords(+h)} Uhr${+m ? ` ${numberWords(+m)}` : ''}`)
    .replace(/[„“]?x(\d)[“]?/g, (_, d) => `mal ${numberWords(+d)}`)
    .replace(/\d{1,3}(?:\.\d{3})+|\d+/g, (m) => numberWords(Number(m.replace(/\./g, ''))));
}
