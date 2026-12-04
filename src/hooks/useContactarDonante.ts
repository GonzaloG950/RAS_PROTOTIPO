import { useCallback } from 'react';
import { usePublicaciones } from '../context/PublicacionesContext';
import { useMensajes } from '../context/MensajesContext';
import type { Publicacion } from '../types/publicacion';

/**
 * El aprendiz consigue una donación comunicándose con el donante:
 * se registra la solicitud (con su prioridad) y se abre el chat entre ambos.
 */
export function useContactarDonante() {
  const { solicitarDonacion } = usePublicaciones();
  const { iniciarConversacion } = useMensajes();

  return useCallback(
    (pub: Publicacion, mensaje: string): { ok: boolean; error?: string } => {
      const resultado = solicitarDonacion(pub.id, mensaje);
      if (!resultado.ok) return resultado;
      iniciarConversacion({
        contactoId: pub.autorId,
        contactoNombre: pub.autorNombre,
        contactoIniciales: pub.autorIniciales,
        contactoColor: pub.autorColor,
        contactoSede: pub.sede,
        contactoPrograma: 'Donante',
        etiquetaArticulo: pub.titulo,
        intercambioArticulo: `Donación: ${pub.titulo}`,
        intercambioEstado: 'Solicitada',
        mensajeInicial: mensaje
      });
      return { ok: true };
    },
    [solicitarDonacion, iniciarConversacion]
  );
}
