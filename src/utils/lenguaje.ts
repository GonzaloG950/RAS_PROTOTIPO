/** RF34 · Filtro básico de lenguaje ofensivo. Enmascara los términos de la lista y avisa si hubo alguno. */
const TERMINOS = [
  'idiota', 'estúpido', 'estupido', 'estúpida', 'estupida', 'imbécil', 'imbecil', 'malparido', 'malparida',
  'hijueputa', 'hdp', 'gonorrea', 'mierda', 'pendejo', 'pendeja', 'marica', 'puta', 'puto', 'basura humana'
];

function escapar(t: string): string {
  return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const PATRON = new RegExp(`(?<![\\p{L}])(${TERMINOS.map(escapar).join('|')})(?![\\p{L}])`, 'giu');

export interface ResultadoFiltro {
  texto: string;
  ofensivo: boolean;
}

export function filtrarLenguaje(texto: string): ResultadoFiltro {
  let ofensivo = false;
  const limpio = texto.replace(PATRON, (m) => {
    ofensivo = true;
    return '*'.repeat(m.length);
  });
  return { texto: limpio, ofensivo };
}
