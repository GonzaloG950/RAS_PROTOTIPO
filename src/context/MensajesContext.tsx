import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Conversacion } from '../types/mensaje';
import { CONVERSACIONES_MOCK } from '../data/mockData';
import { CONVERSACIONES_ROLES_MOCK } from '../data/mockRoles';
import { useAuth } from './AuthContext';
import { useAuditoria } from './AuditoriaContext';
import { useNotificaciones } from './NotificacionesContext';
import { filtrarLenguaje } from '../utils/lenguaje';

const DUENO_POR_DEFECTO = 'u-jg';

interface DatosNuevaConversacion {
  /** Si se indica, la conversación también aparece en la bandeja de esa persona. */
  contactoId?: string;
  contactoNombre: string;
  contactoIniciales: string;
  contactoColor: string;
  contactoSede: string;
  contactoPrograma?: string;
  etiquetaArticulo: string;
  intercambioArticulo: string;
  intercambioEstado?: string;
  mensajeInicial: string;
}

export interface ResultadoEnvio {
  ok: boolean;
  /** RF34 · El mensaje contenía lenguaje ofensivo y se enmascaró. */
  enmascarado?: boolean;
  error?: string;
}

interface MensajesContextValue {
  conversaciones: Conversacion[];
  totalNoLeidos: number;
  porId: (id: string) => Conversacion | undefined;
  marcarLeida: (id: string) => void;
  enviarMensaje: (conversacionId: string, texto: string) => ResultadoEnvio;
  iniciarConversacion: (datos: DatosNuevaConversacion) => string;
  bloquear: (conversacionId: string) => void;
  desbloquear: (conversacionId: string) => void;
}

const MensajesContext = createContext<MensajesContextValue | null>(null);

function horaActual(): string {
  return new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
}

export function MensajesProvider({ children }: { children: ReactNode }) {
  const { usuario } = useAuth();
  const { registrar } = useAuditoria();
  const { notificar } = useNotificaciones();
  const [todas, setTodas] = useState<Conversacion[]>(() =>
    JSON.parse(JSON.stringify([...CONVERSACIONES_MOCK, ...CONVERSACIONES_ROLES_MOCK]))
  );

  const usuarioId = usuario?.id;
  const conversaciones = useMemo(
    () => todas.filter((c) => (c.duenoId ?? DUENO_POR_DEFECTO) === usuarioId),
    [todas, usuarioId]
  );

  const totalNoLeidos = useMemo(() => conversaciones.reduce((acc, c) => acc + c.noLeidos, 0), [conversaciones]);
  const porId = useCallback((id: string) => conversaciones.find((c) => c.id === id), [conversaciones]);

  const marcarLeida = useCallback((id: string): void => {
    setTodas((lista) => lista.map((c) => (c.id === id ? { ...c, noLeidos: 0 } : c)));
  }, []);

  const enviarMensaje = useCallback(
    (conversacionId: string, texto: string): ResultadoEnvio => {
      const conv = todas.find((c) => c.id === conversacionId);
      if (!conv) return { ok: false, error: 'No se encontró la conversación.' };
      if (conv.bloqueadaPorMi) return { ok: false, error: 'Bloqueaste a este usuario. Desbloquéalo para escribirle.' };
      if (conv.bloqueadaPorContacto) return { ok: false, error: 'No puedes enviar mensajes a este usuario.' };

      const filtrado = filtrarLenguaje(texto);
      const hora = horaActual();
      const idBase = 'm-' + Date.now();

      setTodas((lista) =>
        lista.map((c) => {
          if (c.id === conversacionId) {
            return {
              ...c,
              mensajes: [...c.mensajes, { id: idBase, texto: filtrado.texto, hora, propio: true }],
              ultimoMensaje: filtrado.texto,
              hora: 'Ahora'
            };
          }
          if (conv.espejoId && c.id === conv.espejoId) {
            return {
              ...c,
              mensajes: [...c.mensajes, { id: idBase + 'e', texto: filtrado.texto, hora, propio: false }],
              ultimoMensaje: filtrado.texto,
              hora: 'Ahora',
              noLeidos: c.noLeidos + 1
            };
          }
          return c;
        })
      );

      if (filtrado.ofensivo) {
        registrar({ tipo: 'sistema', accion: 'Lenguaje ofensivo filtrado', detalle: `Mensaje enmascarado en el chat con ${conv.contactoNombre}.` });
        notificar({
          tipo: 'sistema',
          icono: '🚩',
          titulo: 'Lenguaje ofensivo en el chat',
          descripcion: `Se enmascaró un mensaje de ${usuario?.nombre ?? 'un usuario'} dirigido a ${conv.contactoNombre}.`,
          paraRol: 'administrador',
          ruta: '/admin/seguimiento'
        });
      }
      return { ok: true, enmascarado: filtrado.ofensivo };
    },
    [todas, usuario, registrar, notificar]
  );

  const iniciarConversacion = useCallback(
    (datos: DatosNuevaConversacion): string => {
      const existente = conversaciones.find((c) =>
        datos.contactoId ? c.contactoId === datos.contactoId : c.contactoNombre === datos.contactoNombre
      );
      if (existente) {
        enviarMensaje(existente.id, datos.mensajeInicial);
        return existente.id;
      }

      const stamp = Date.now();
      const id = 'conv-' + stamp;
      const idEspejo = 'conv-' + stamp + '-e';
      const hora = horaActual();
      const estado = datos.intercambioEstado ?? 'Negociando';
      const crearEspejo = !!datos.contactoId && !!usuario && datos.contactoId !== usuario.id;

      const nueva: Conversacion = {
        id,
        duenoId: usuarioId,
        contactoId: datos.contactoId,
        espejoId: crearEspejo ? idEspejo : undefined,
        contactoNombre: datos.contactoNombre,
        contactoIniciales: datos.contactoIniciales,
        contactoColor: datos.contactoColor,
        contactoPrograma: datos.contactoPrograma ?? 'Aprendiz SENA',
        contactoSede: datos.contactoSede,
        enLinea: false,
        ultimaConexion: 'Última vez recientemente',
        ultimoMensaje: datos.mensajeInicial,
        hora,
        etiquetaArticulo: datos.etiquetaArticulo,
        noLeidos: 0,
        intercambioArticulo: datos.intercambioArticulo,
        intercambioEstado: estado,
        mensajes: [{ id: 'm-' + stamp, texto: datos.mensajeInicial, hora, propio: true }]
      };

      const espejo: Conversacion | null =
        crearEspejo && usuario
          ? {
              id: idEspejo,
              duenoId: datos.contactoId,
              contactoId: usuario.id,
              espejoId: id,
              contactoNombre: usuario.nombre,
              contactoIniciales: usuario.iniciales,
              contactoColor: usuario.colorAvatar,
              contactoPrograma: usuario.programa,
              contactoSede: usuario.sede,
              enLinea: false,
              ultimaConexion: 'Última vez recientemente',
              ultimoMensaje: datos.mensajeInicial,
              hora,
              etiquetaArticulo: datos.etiquetaArticulo,
              noLeidos: 1,
              intercambioArticulo: datos.intercambioArticulo,
              intercambioEstado: estado,
              mensajes: [{ id: 'm-' + stamp + 'e', texto: datos.mensajeInicial, hora, propio: false }]
            }
          : null;

      setTodas((lista) => (espejo ? [nueva, espejo, ...lista] : [nueva, ...lista]));
      return id;
    },
    [conversaciones, enviarMensaje, usuario, usuarioId]
  );

  const marcarBloqueo = useCallback(
    (conversacionId: string, bloquear: boolean): void => {
      const conv = todas.find((c) => c.id === conversacionId);
      if (!conv) return;
      setTodas((lista) =>
        lista.map((c) => {
          if (c.id === conversacionId) return { ...c, bloqueadaPorMi: bloquear };
          if (conv.espejoId && c.id === conv.espejoId) return { ...c, bloqueadaPorContacto: bloquear };
          return c;
        })
      );
      registrar({
        tipo: 'usuario',
        accion: bloquear ? 'Usuario bloqueado en el chat' : 'Usuario desbloqueado en el chat',
        detalle: `${usuario?.nombre ?? 'Un usuario'} → ${conv.contactoNombre}`
      });
    },
    [todas, usuario, registrar]
  );

  const bloquear = useCallback((id: string) => marcarBloqueo(id, true), [marcarBloqueo]);
  const desbloquear = useCallback((id: string) => marcarBloqueo(id, false), [marcarBloqueo]);

  const value = useMemo(
    () => ({ conversaciones, totalNoLeidos, porId, marcarLeida, enviarMensaje, iniciarConversacion, bloquear, desbloquear }),
    [conversaciones, totalNoLeidos, porId, marcarLeida, enviarMensaje, iniciarConversacion, bloquear, desbloquear]
  );
  return <MensajesContext.Provider value={value}>{children}</MensajesContext.Provider>;
}

export function useMensajes(): MensajesContextValue {
  const ctx = useContext(MensajesContext);
  if (!ctx) throw new Error('useMensajes debe usarse dentro de <MensajesProvider>');
  return ctx;
}
