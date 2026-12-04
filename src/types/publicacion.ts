import type { Rol } from './usuario';

export type TipoPublicacion = 'Trueque' | 'Donación';
export type EstadoPublicacion = 'Activa' | 'Pausada' | 'Cerrada';
/** Revisión del administrador: una publicación solo es visible para la comunidad cuando está Aprobada. */
export type EstadoRevision = 'Pendiente' | 'Aprobada' | 'Rechazada';
export type EstadoSolicitud = 'Pendiente' | 'Aprobada' | 'Rechazada' | 'Entregada';
export type PrioridadSolicitud = 'Alta' | 'Normal';

export interface PropuestaRecibida {
  id: string;
  nombre: string;
  iniciales: string;
  colorAvatar: string;
  ofrece: string;
}

export interface SolicitudDonacion {
  id: string;
  aprendizId: string;
  nombre: string;
  iniciales: string;
  color: string;
  programa: string;
  sede: string;
  motivo: string;
  fecha: string;
  /** Alta cuando el aprendiz todavía no ha recibido ninguna donación. */
  prioridad: PrioridadSolicitud;
  estado: EstadoSolicitud;
  puntoEntrega?: string;
  fechaEntrega?: string;
  fechaEntregaReal?: string;
  motivoRechazo?: string;
}

export interface Publicacion {
  id: string;
  titulo: string;
  descripcion: string;
  tipo: TipoPublicacion;
  categoria: string;
  sede: string;
  estado: EstadoPublicacion;
  publicadaHace: string;
  vistas: number;
  icono: string;
  colorFondo: string;
  autorNombre: string;
  autorIniciales: string;
  autorColor: string;
  progreso: number;
  esNueva?: boolean;
  propuestas: PropuestaRecibida[];

  autorId: string;
  autorRol: Rol;
  revision: EstadoRevision;
  motivoRevision?: string;
  revisadaPor?: string;
  fechaRevision?: string;

  /** Solo donaciones: unidades disponibles / unidades publicadas. */
  cantidad?: number;
  cantidadTotal?: number;
  condicion?: string;
  solicitudes?: SolicitudDonacion[];

  /** RF04 · Fotos (ya validadas en formato y tamaño) y lo que se espera a cambio. */
  fotos?: string[];
  queEspera?: string;
}
