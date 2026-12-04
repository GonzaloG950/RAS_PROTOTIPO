import type { Rol } from './usuario';

export type TipoNotificacion = 'propuesta' | 'mensaje' | 'trueque' | 'pqr' | 'sistema';

export interface Notificacion {
  id: string;
  tipo: TipoNotificacion;
  icono: string;
  titulo: string;
  descripcion: string;
  fecha: string;
  leida: boolean;
  conversacionId?: string;
  truequeId?: string;
  publicacionId?: string;
  /** Rol al que va dirigida. Si no se indica, es para aprendices. */
  paraRol?: Rol;
  /** Ruta a la que lleva al abrirla (opcional). */
  ruta?: string;
}
