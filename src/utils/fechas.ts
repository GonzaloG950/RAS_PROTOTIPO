export function ahora(): string {
  return new Date().toLocaleString('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

export function hoy(): string {
  return new Date().toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function primerNombre(nombre: string): string {
  return nombre.trim().split(/\s+/)[0] ?? nombre;
}

export function calcularIniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/);
  const iniciales = partes.slice(0, 2).map((p) => p.charAt(0).toUpperCase()).join('');
  return iniciales || 'AP';
}
