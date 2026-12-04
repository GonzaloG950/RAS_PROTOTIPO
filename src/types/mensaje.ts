export interface MensajeChat {
  id: string;
  texto: string;
  hora: string;
  propio: boolean;
}

export interface Conversacion {
  id: string;
  contactoNombre: string;
  contactoIniciales: string;
  contactoColor: string;
  contactoPrograma: string;
  contactoSede: string;
  enLinea: boolean;
  ultimaConexion: string;
  ultimoMensaje: string;
  hora: string;
  etiquetaArticulo: string;
  noLeidos: number;
  intercambioArticulo: string;
  intercambioEstado: string;
  mensajes: MensajeChat[];
  /** Usuario dueño de esta copia de la conversación (si falta, es el aprendiz de demostración). */
  duenoId?: string;
  /** Usuario con quien se conversa. */
  contactoId?: string;
  /** Copia de la misma conversación en la bandeja de la otra persona. */
  espejoId?: string;
  /** RF20 · Yo bloqueé al contacto. */
  bloqueadaPorMi?: boolean;
  /** RF20 · El contacto me bloqueó. */
  bloqueadaPorContacto?: boolean;
}
