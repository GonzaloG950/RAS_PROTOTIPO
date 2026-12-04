import type { Rol } from './usuario';

export type TipoEvento = 'usuario' | 'publicacion' | 'donacion' | 'trueque' | 'pqr' | 'sistema';

export interface EventoAuditoria {
  id: string;
  fecha: string;
  actor: string;
  rolActor: Rol | 'sistema';
  tipo: TipoEvento;
  accion: string;
  detalle: string;
}
