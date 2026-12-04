import type { EstadoTrueque } from './trueque';

/** Vista del administrador sobre un trueque de cualquier aprendiz de la plataforma. */
export interface TruequePlataforma {
  id: string;
  aprendizA: string;
  aprendizB: string;
  articuloA: string;
  articuloB: string;
  sede: string;
  pasoActual: 1 | 2 | 3 | 4 | 5;
  estado: EstadoTrueque;
  actualizado: string;
  evidencia: boolean;
  incidencia?: string;
}
