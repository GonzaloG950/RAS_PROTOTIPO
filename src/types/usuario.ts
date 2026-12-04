export type Rol = 'aprendiz' | 'donante' | 'administrador';
export type EstadoCuenta = 'Activo' | 'Suspendido';

export const ETIQUETA_ROL: Record<Rol, string> = {
  aprendiz: 'Aprendiz',
  donante: 'Donante',
  administrador: 'Administrador'
};

export interface Usuario {
  id: string;
  nombre: string;
  correo: string;
  contrasena: string;
  programa: string;
  telefono: string;
  sede: string;
  cedula: string;
  miembroDesde: string;
  etapa: string;
  iniciales: string;
  colorAvatar: string;
  rating: number;
  totalResenas: number;
  totalTrueques: number;
  totalArticulos: number;
  /** Rol asignado por el administrador. */
  rol: Rol;
  estadoCuenta: EstadoCuenta;
  /** Rol que el usuario pidió al registrarse y que el administrador aún no resuelve. */
  rolSolicitado?: Rol;
  /** Donaciones que ya recibió (solo aprendices). Define la prioridad de sus solicitudes. */
  donacionesRecibidas?: number;
  /** RF28 · Fecha en que aceptó los términos y condiciones. */
  terminosAceptados?: string;
  /** RF38 · Último inicio de sesión. */
  ultimaConexion?: string;

  /** RF22 · Verificación de identidad. Si falta, la cuenta se considera verificada. */
  verificacion?: EstadoVerificacion;
  motivoVerificacion?: string;

  /** RF13 · Etapa formativa que diligencia el aprendiz y valida el administrador. */
  etapaFormativa?: EtapaFormativa;
  ficha?: string;
  etapaValidada?: boolean;

  /** RF03 · Foto de perfil e intereses. */
  foto?: string;
  intereses?: string;
}

export type EstadoVerificacion = 'Pendiente' | 'Verificado' | 'Rechazada';
export type EtapaFormativa = 'Lectiva' | 'Productiva';

export function estaVerificado(u: Pick<Usuario, 'verificacion'> | null | undefined): boolean {
  return !!u && (u.verificacion ?? 'Verificado') === 'Verificado';
}

/** RF22 · Correos institucionales que se verifican de forma automática. */
export function esCorreoInstitucional(correo: string): boolean {
  return /@(misena|sena)\.edu\.co$/i.test(correo.trim());
}
