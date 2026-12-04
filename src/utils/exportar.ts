export interface HojaExcel {
  nombre: string;
  columnas: string[];
  filas: (string | number)[][];
}

export function descargarBlob(blob: Blob, nombreArchivo: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreArchivo;
  a.click();
  URL.revokeObjectURL(url);
}

/** RF30 · Exporta uno o varios listados a un archivo .xlsx. ExcelJS se carga solo cuando se necesita. */
export async function exportarXlsx(nombreArchivo: string, hojas: HojaExcel[]): Promise<void> {
  const { default: ExcelJS } = await import('exceljs');
  const libro = new ExcelJS.Workbook();
  libro.creator = 'RAS · Red de Apoyo SENA';
  libro.created = new Date();
  for (const hoja of hojas) {
    const ws = libro.addWorksheet(hoja.nombre.slice(0, 31));
    const encabezado = ws.addRow(hoja.columnas);
    encabezado.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    encabezado.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A6B3C' } };
    hoja.filas.forEach((fila) => ws.addRow(fila));
    ws.columns.forEach((col) => {
      col.width = 24;
    });
  }
  const buffer = await libro.xlsx.writeBuffer();
  descargarBlob(
    new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    nombreArchivo.endsWith('.xlsx') ? nombreArchivo : nombreArchivo + '.xlsx'
  );
}

function escaparHtml(t: string): string {
  return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * RF14 · Abre una vista imprimible del historial. Desde el cuadro de impresión del navegador
 * se elige "Guardar como PDF". Devuelve false si el navegador bloqueó la ventana.
 */
export function imprimirComoPdf(titulo: string, subtitulo: string, columnas: string[], filas: string[][]): boolean {
  const ventana = window.open('', '_blank');
  if (!ventana) return false;
  const encabezado = columnas.map((c) => `<th>${escaparHtml(c)}</th>`).join('');
  const cuerpo = filas.map((f) => `<tr>${f.map((c) => `<td>${escaparHtml(c)}</td>`).join('')}</tr>`).join('');
  ventana.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${escaparHtml(titulo)}</title>
<style>
  body { font-family: Inter, Arial, sans-serif; color: #1f2937; margin: 32px; }
  h1 { color: #1a6b3c; font-size: 22px; margin: 0 0 4px; }
  p { color: #6b7280; margin: 0 0 20px; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
  th { background: #1a6b3c; color: #fff; text-align: left; padding: 8px; }
  td { border-bottom: 1px solid #e5e7eb; padding: 8px; vertical-align: top; }
  @media print { body { margin: 12mm; } }
</style></head><body>
<h1>${escaparHtml(titulo)}</h1><p>${escaparHtml(subtitulo)}</p>
<table><thead><tr>${encabezado}</tr></thead><tbody>${cuerpo}</tbody></table>
<script>window.onload = function () { window.print(); };</script>
</body></html>`);
  ventana.document.close();
  return true;
}
