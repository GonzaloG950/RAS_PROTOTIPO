import type { TipoEvento } from '../../types/auditoria';

export const ICONO_EVENTO: Record<TipoEvento, string> = {
  usuario: '🛡️',
  publicacion: '🕵️',
  donacion: '🎁',
  trueque: '🔄',
  pqr: '📮',
  sistema: '⚙️'
};

export const ETIQUETA_EVENTO: Record<TipoEvento, string> = {
  usuario: 'Usuarios',
  publicacion: 'Publicaciones',
  donacion: 'Donaciones',
  trueque: 'Trueques',
  pqr: 'PQR',
  sistema: 'Sistema'
};

/** Pasos de un trueque (los mismos que ve el aprendiz en "Mis trueques"). */
export const PASOS_TRUEQUE = ['Propuesta enviada', 'Aceptada', 'Punto de encuentro', 'Evidencia', 'Completado'];
