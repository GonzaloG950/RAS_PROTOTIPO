import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type {
  EstadoPublicacion,
  Publicacion,
  PropuestaRecibida,
  SolicitudDonacion,
  TipoPublicacion
} from '../types/publicacion';
import { DONACIONES_MOCK, PUBLICACIONES_PENDIENTES_MOCK } from '../data/mockRoles';
import { PUBLICACIONES_MOCK, PUBLICACIONES_COMUNIDAD_MOCK } from '../data/mockData';
import { useAuth } from './AuthContext';
import { useUsuarios } from './UsuariosContext';
import { useAuditoria } from './AuditoriaContext';
import { useNotificaciones } from './NotificacionesContext';
import { hoy, primerNombre } from '../utils/fechas';
import { estaVerificado } from '../types/usuario';

const LIMITE_KEY = 'ras_limite_publicaciones';
const LIMITE_POR_DEFECTO = 5;

function leerLimite(): number {
  try {
    const n = Number(localStorage.getItem(LIMITE_KEY));
    return Number.isInteger(n) && n >= 1 ? n : LIMITE_POR_DEFECTO;
  } catch {
    return LIMITE_POR_DEFECTO;
  }
}

const ICONOS_POR_CATEGORIA: Record<string, string> = {
  Uniformes: '👕',
  Libros: '📚',
  Equipos: '🖥️',
  Ropa: '🎒',
  Herramientas: '🔧',
  Material: '🧮'
};

const FONDOS = ['#e7f5ec', '#eef2ff', '#fef9c3', '#fee2e2', '#e0f2fe', '#ede9fe'];

interface DatosNuevaPublicacion {
  titulo: string;
  descripcion: string;
  tipo: TipoPublicacion;
  categoria: string;
  sede: string;
  /** Solo donaciones */
  cantidad?: number;
  condicion?: string;
  /** RF04 */
  fotos?: string[];
  queEspera?: string;
}

interface StatsPublicaciones {
  total: number;
  activas: number;
  conPropuestas: number;
  pausadas: number;
  cerradas: number;
  vistasSemana: number;
}

export interface SolicitudConPublicacion {
  publicacion: Publicacion;
  solicitud: SolicitudDonacion;
}

interface ResultadoSolicitud {
  ok: boolean;
  error?: string;
}

interface PublicacionesContextValue {
  /** Todas las publicaciones de la plataforma (la vista completa es del administrador). */
  todas: Publicacion[];
  misPublicaciones: Publicacion[];
  publicacionesComunidad: Publicacion[];
  publicacionesRecientes: Publicacion[];
  /** Donaciones de donantes ya aprobadas, activas y con unidades disponibles. */
  donacionesDisponibles: Publicacion[];
  /** Solicitudes de donación hechas por el aprendiz con la sesión abierta. */
  misSolicitudes: SolicitudConPublicacion[];
  /** Solicitudes recibidas en las donaciones del donante con la sesión abierta. */
  solicitudesRecibidas: SolicitudConPublicacion[];
  stats: StatsPublicaciones;
  /** RF33 · Máximo de publicaciones activas por usuario (lo configura el administrador). */
  limite: number;
  activasPropias: number;
  /** RF22 · La cuenta debe estar verificada para publicar y para contactar. */
  verificado: boolean;
  puedePublicar: boolean;
  cambiarLimite: (nuevo: number) => void;
  crearPublicacion: (datos: DatosNuevaPublicacion) => Publicacion;
  pausar: (id: string) => void;
  reactivar: (id: string) => void;
  editar: (id: string, cambios: Partial<Pick<Publicacion, 'titulo' | 'descripcion' | 'tipo' | 'categoria' | 'sede' | 'fotos' | 'queEspera'>>) => void;
  aceptarPropuesta: (publicacionId: string, propuestaId: string) => void;
  rechazarPropuesta: (publicacionId: string, propuestaId: string) => void;
  agregarPropuestaComunidad: (publicacionId: string, propuesta: PropuestaRecibida) => void;

  /* ---- Donaciones ---- */
  solicitarDonacion: (publicacionId: string, motivo: string) => ResultadoSolicitud;
  aprobarSolicitud: (publicacionId: string, solicitudId: string, entrega: { punto: string; fecha: string }) => void;
  rechazarSolicitud: (publicacionId: string, solicitudId: string, motivo: string) => void;
  marcarEntregada: (publicacionId: string, solicitudId: string) => void;

  /* ---- Moderación (administrador) ---- */
  moderar: (id: string, decision: 'Aprobada' | 'Rechazada', motivo?: string) => void;
}

const PublicacionesContext = createContext<PublicacionesContextValue | null>(null);

function aplanarSolicitudes(
  publicaciones: Publicacion[],
  filtro: (s: SolicitudDonacion) => boolean
): SolicitudConPublicacion[] {
  return publicaciones.flatMap((publicacion) =>
    (publicacion.solicitudes ?? []).filter(filtro).map((solicitud) => ({ publicacion, solicitud }))
  );
}

export function PublicacionesProvider({ children }: { children: ReactNode }) {
  const { usuario } = useAuth();
  const { porId, actualizar } = useUsuarios();
  const { registrar } = useAuditoria();
  const { notificar } = useNotificaciones();

  const [todas, setTodas] = useState<Publicacion[]>([
    ...PUBLICACIONES_MOCK,
    ...PUBLICACIONES_COMUNIDAD_MOCK,
    ...PUBLICACIONES_PENDIENTES_MOCK,
    ...DONACIONES_MOCK
  ]);

  const usuarioId = usuario?.id;
  const [limite, setLimite] = useState<number>(() => leerLimite());

  const misPublicaciones = useMemo(() => todas.filter((p) => p.autorId === usuarioId), [todas, usuarioId]);

  const publicacionesComunidad = useMemo(
    () => todas.filter((p) => p.autorId !== usuarioId && p.estado === 'Activa' && p.revision === 'Aprobada'),
    [todas, usuarioId]
  );

  const publicacionesRecientes = useMemo<Publicacion[]>(
    () => [
      ...misPublicaciones.filter((p) => p.estado === 'Activa' && p.revision === 'Aprobada').slice(0, 3),
      ...publicacionesComunidad
    ],
    [misPublicaciones, publicacionesComunidad]
  );

  const donacionesDisponibles = useMemo(
    () =>
      todas.filter(
        (p) =>
          p.tipo === 'Donación' &&
          p.autorRol === 'donante' &&
          p.estado === 'Activa' &&
          p.revision === 'Aprobada' &&
          (p.cantidad ?? 0) > 0
      ),
    [todas]
  );

  const misSolicitudes = useMemo(
    () => aplanarSolicitudes(todas, (s) => s.aprendizId === usuarioId),
    [todas, usuarioId]
  );

  const solicitudesRecibidas = useMemo(
    () => aplanarSolicitudes(misPublicaciones, () => true),
    [misPublicaciones]
  );

  const stats = useMemo<StatsPublicaciones>(
    () => ({
      total: misPublicaciones.length,
      activas: misPublicaciones.filter((p) => p.estado === 'Activa').length,
      conPropuestas: misPublicaciones.filter((p) => p.propuestas.length > 0).length,
      pausadas: misPublicaciones.filter((p) => p.estado === 'Pausada').length,
      cerradas: misPublicaciones.filter((p) => p.estado === 'Cerrada').length,
      vistasSemana: misPublicaciones.reduce((acc, p) => acc + p.vistas, 0)
    }),
    [misPublicaciones]
  );

  const activasPropias = useMemo(
    () => misPublicaciones.filter((p) => p.estado === 'Activa' && p.revision !== 'Rechazada').length,
    [misPublicaciones]
  );
  // El administrador no tiene tope: no publica, solo modera.
  const verificado = estaVerificado(usuario);
  const puedePublicar = usuario?.rol === 'administrador' || (verificado && activasPropias < limite);

  const cambiarLimite = useCallback(
    (nuevo: number): void => {
      if (!Number.isInteger(nuevo) || nuevo < 1) return;
      setLimite(nuevo);
      try {
        localStorage.setItem(LIMITE_KEY, String(nuevo));
      } catch {
        /* se ignora en el prototipo */
      }
      registrar({ tipo: 'sistema', accion: 'Límite de publicaciones actualizado', detalle: `Máximo de ${nuevo} publicaciones activas por usuario.` });
    },
    [registrar]
  );

  const actualizarUna = useCallback((id: string, cambios: (p: Publicacion) => Partial<Publicacion>): void => {
    setTodas((lista) => lista.map((p) => (p.id === id ? { ...p, ...cambios(p) } : p)));
  }, []);

  /* ---------------------------------------------------------------- Crear / editar */

  const crearPublicacion = useCallback(
    (datos: DatosNuevaPublicacion): Publicacion => {
      const esDonacion = datos.tipo === 'Donación' && usuario?.rol === 'donante';
      const nueva: Publicacion = {
        id: 'p-' + Date.now(),
        titulo: datos.titulo,
        descripcion: datos.descripcion,
        tipo: datos.tipo,
        categoria: datos.categoria,
        sede: datos.sede,
        estado: 'Activa',
        publicadaHace: 'Publicada hoy',
        vistas: 0,
        icono: ICONOS_POR_CATEGORIA[datos.categoria] ?? '📦',
        colorFondo: FONDOS[Math.floor(Math.random() * FONDOS.length)],
        autorNombre: usuario ? (usuario.rol === 'aprendiz' ? primerNombre(usuario.nombre) + ' ' + (usuario.nombre.split(' ')[1]?.charAt(0) ?? '') + '.' : usuario.nombre) : 'Johan G.',
        autorIniciales: usuario?.iniciales ?? 'JG',
        autorColor: usuario?.colorAvatar ?? '#1a6b3c',
        progreso: 0,
        esNueva: true,
        propuestas: [],
        fotos: datos.fotos,
        queEspera: datos.queEspera,
        autorId: usuario?.id ?? 'u-jg',
        autorRol: usuario?.rol ?? 'aprendiz',
        // Toda publicación nueva espera la revisión del administrador antes de ser visible.
        revision: 'Pendiente',
        ...(esDonacion
          ? { cantidad: datos.cantidad ?? 1, cantidadTotal: datos.cantidad ?? 1, condicion: datos.condicion, solicitudes: [] }
          : {})
      };
      setTodas((lista) => [nueva, ...lista]);
      registrar({
        tipo: 'publicacion',
        accion: nueva.tipo === 'Donación' ? 'Donación publicada' : 'Publicación creada',
        detalle: `"${nueva.titulo}" quedó pendiente de revisión.`
      });
      notificar({
        tipo: 'sistema',
        icono: '🕵️',
        titulo: 'Publicación por revisar',
        descripcion: `${nueva.autorNombre} publicó "${nueva.titulo}" y espera tu revisión.`,
        paraRol: 'administrador',
        ruta: '/admin/publicaciones'
      });
      return nueva;
    },
    [usuario, registrar, notificar]
  );

  const cambiarEstado = useCallback(
    (id: string, estado: EstadoPublicacion): void => {
      const pub = todas.find((p) => p.id === id);
      actualizarUna(id, () => ({ estado }));
      if (pub) {
        registrar({
          tipo: 'publicacion',
          accion: estado === 'Pausada' ? 'Publicación pausada' : 'Publicación reactivada',
          detalle: `"${pub.titulo}"`
        });
      }
    },
    [todas, actualizarUna, registrar]
  );

  const pausar = useCallback((id: string) => cambiarEstado(id, 'Pausada'), [cambiarEstado]);
  const reactivar = useCallback((id: string) => cambiarEstado(id, 'Activa'), [cambiarEstado]);

  const editar = useCallback(
    (id: string, cambios: Partial<Pick<Publicacion, 'titulo' | 'descripcion' | 'tipo' | 'categoria' | 'sede' | 'fotos' | 'queEspera'>>) => {
      actualizarUna(id, () => cambios);
    },
    [actualizarUna]
  );

  const aceptarPropuesta = useCallback(
    (publicacionId: string, propuestaId: string): void => {
      actualizarUna(publicacionId, (p) => ({
        estado: 'Cerrada',
        progreso: 100,
        propuestas: p.propuestas.filter((pr) => pr.id !== propuestaId)
      }));
    },
    [actualizarUna]
  );

  const rechazarPropuesta = useCallback(
    (publicacionId: string, propuestaId: string): void => {
      actualizarUna(publicacionId, (p) => ({ propuestas: p.propuestas.filter((pr) => pr.id !== propuestaId) }));
    },
    [actualizarUna]
  );

  const agregarPropuestaComunidad = useCallback(
    (publicacionId: string, propuesta: PropuestaRecibida): void => {
      actualizarUna(publicacionId, (p) => ({ propuestas: [...p.propuestas, propuesta] }));
    },
    [actualizarUna]
  );

  /* ---------------------------------------------------------------- Donaciones */

  const solicitarDonacion = useCallback(
    (publicacionId: string, motivo: string): ResultadoSolicitud => {
      const pub = todas.find((p) => p.id === publicacionId);
      if (!usuario || !pub) return { ok: false, error: 'No se encontró la donación.' };
      if (!verificado) return { ok: false, error: 'Tu cuenta aún no está verificada. Cuando el administrador la verifique podrás contactar a los donantes.' };
      if ((pub.cantidad ?? 0) <= 0) return { ok: false, error: 'Esta donación ya no tiene unidades disponibles.' };
      const yaPidio = (pub.solicitudes ?? []).some(
        (s) => s.aprendizId === usuario.id && (s.estado === 'Pendiente' || s.estado === 'Aprobada')
      );
      if (yaPidio) return { ok: false, error: 'Ya tienes una solicitud activa para esta donación.' };

      // Prioridad al aprendiz que aún no ha recibido ninguna donación.
      const prioridad = (usuario.donacionesRecibidas ?? 0) === 0 ? 'Alta' : 'Normal';
      const nueva: SolicitudDonacion = {
        id: 'sol-' + Date.now(),
        aprendizId: usuario.id,
        nombre: usuario.nombre,
        iniciales: usuario.iniciales,
        color: usuario.colorAvatar,
        programa: usuario.programa,
        sede: usuario.sede,
        motivo,
        fecha: hoy(),
        prioridad,
        estado: 'Pendiente'
      };
      actualizarUna(publicacionId, (p) => ({ solicitudes: [...(p.solicitudes ?? []), nueva] }));
      registrar({
        tipo: 'donacion',
        accion: 'Donación solicitada',
        detalle: `Solicitud sobre "${pub.titulo}" · prioridad ${prioridad.toLowerCase()}.`
      });
      notificar({
        tipo: 'propuesta',
        icono: '🎓',
        titulo: 'Nueva solicitud de donación',
        descripcion: `${usuario.nombre} solicitó "${pub.titulo}". Su solicitud tiene prioridad ${prioridad.toLowerCase()}.`,
        paraRol: 'donante',
        ruta: '/mis-donaciones?tab=solicitudes'
      });
      return { ok: true };
    },
    [todas, usuario, verificado, actualizarUna, registrar, notificar]
  );

  const aprobarSolicitud = useCallback(
    (publicacionId: string, solicitudId: string, entrega: { punto: string; fecha: string }): void => {
      const pub = todas.find((p) => p.id === publicacionId);
      if (!pub || (pub.cantidad ?? 0) <= 0) return;
      const sol = (pub.solicitudes ?? []).find((s) => s.id === solicitudId);
      const quedan = (pub.cantidad ?? 0) - 1;
      actualizarUna(publicacionId, (p) => ({
        cantidad: quedan,
        // Al asignar la última unidad, la donación se cierra y se descartan las solicitudes pendientes.
        estado: quedan === 0 ? 'Cerrada' : p.estado,
        progreso: quedan === 0 ? 100 : p.progreso,
        solicitudes: (p.solicitudes ?? []).map((s) => {
          if (s.id === solicitudId) {
            return { ...s, estado: 'Aprobada', puntoEntrega: entrega.punto, fechaEntrega: entrega.fecha };
          }
          if (quedan === 0 && s.estado === 'Pendiente') {
            return { ...s, estado: 'Rechazada', motivoRechazo: 'Se agotaron las unidades disponibles.' };
          }
          return s;
        })
      }));
      registrar({
        tipo: 'donacion',
        accion: 'Solicitud aprobada',
        detalle: `"${pub.titulo}" asignada a ${sol?.nombre ?? 'un aprendiz'}.`
      });
      notificar({
        tipo: 'sistema',
        icono: '🎁',
        titulo: 'Tu solicitud de donación fue aprobada',
        descripcion: `"${pub.titulo}" · Entrega: ${entrega.punto}, ${entrega.fecha}.`,
        paraRol: 'aprendiz',
        ruta: '/donaciones?tab=solicitudes'
      });
    },
    [todas, actualizarUna, registrar, notificar]
  );

  const rechazarSolicitud = useCallback(
    (publicacionId: string, solicitudId: string, motivo: string): void => {
      const pub = todas.find((p) => p.id === publicacionId);
      const sol = pub?.solicitudes?.find((s) => s.id === solicitudId);
      actualizarUna(publicacionId, (p) => ({
        solicitudes: (p.solicitudes ?? []).map((s) =>
          s.id === solicitudId ? { ...s, estado: 'Rechazada', motivoRechazo: motivo } : s
        )
      }));
      if (pub) {
        registrar({ tipo: 'donacion', accion: 'Solicitud rechazada', detalle: `"${pub.titulo}" · ${sol?.nombre ?? ''}: ${motivo}` });
        notificar({
          tipo: 'sistema',
          icono: '📭',
          titulo: 'Tu solicitud de donación no fue aprobada',
          descripcion: `"${pub.titulo}": ${motivo}`,
          paraRol: 'aprendiz',
          ruta: '/donaciones?tab=solicitudes'
        });
      }
    },
    [todas, actualizarUna, registrar, notificar]
  );

  const marcarEntregada = useCallback(
    (publicacionId: string, solicitudId: string): void => {
      const pub = todas.find((p) => p.id === publicacionId);
      const sol = pub?.solicitudes?.find((s) => s.id === solicitudId);
      if (!pub || !sol) return;
      actualizarUna(publicacionId, (p) => ({
        solicitudes: (p.solicitudes ?? []).map((s) =>
          s.id === solicitudId ? { ...s, estado: 'Entregada', fechaEntregaReal: hoy() } : s
        )
      }));
      const beneficiado = porId(sol.aprendizId);
      if (beneficiado) actualizar(beneficiado.id, { donacionesRecibidas: (beneficiado.donacionesRecibidas ?? 0) + 1 });
      registrar({ tipo: 'donacion', accion: 'Entrega registrada', detalle: `"${pub.titulo}" entregado a ${sol.nombre}.` });
      notificar({
        tipo: 'sistema',
        icono: '📦',
        titulo: 'Donación entregada',
        descripcion: `Se registró la entrega de "${pub.titulo}". ¡Que la disfrutes!`,
        paraRol: 'aprendiz',
        ruta: '/donaciones?tab=solicitudes'
      });
    },
    [todas, actualizarUna, porId, actualizar, registrar, notificar]
  );

  /* ---------------------------------------------------------------- Moderación */

  const moderar = useCallback(
    (id: string, decision: 'Aprobada' | 'Rechazada', motivo?: string): void => {
      const pub = todas.find((p) => p.id === id);
      if (!pub) return;
      actualizarUna(id, () => ({
        revision: decision,
        motivoRevision: decision === 'Rechazada' ? motivo : undefined,
        revisadaPor: usuario?.nombre ?? 'Administrador RAS',
        fechaRevision: hoy(),
        esNueva: false
      }));
      registrar({
        tipo: 'publicacion',
        accion: decision === 'Aprobada' ? 'Publicación aprobada' : 'Publicación rechazada',
        detalle: decision === 'Aprobada' ? `"${pub.titulo}" ya es visible para la comunidad.` : `"${pub.titulo}": ${motivo ?? 'Sin motivo'}`
      });
      notificar({
        tipo: 'sistema',
        icono: decision === 'Aprobada' ? '✅' : '⛔',
        titulo: decision === 'Aprobada' ? 'Tu publicación fue aprobada' : 'Tu publicación fue rechazada',
        descripcion:
          decision === 'Aprobada'
            ? `"${pub.titulo}" ya es visible para los aprendices.`
            : `"${pub.titulo}": ${motivo ?? 'Revisa la descripción y vuelve a publicar.'}`,
        paraRol: pub.autorRol,
        ruta: pub.autorRol === 'donante' ? '/mis-donaciones' : '/mis-publicaciones'
      });
    },
    [todas, usuario, actualizarUna, registrar, notificar]
  );

  const value = useMemo<PublicacionesContextValue>(
    () => ({
      todas,
      misPublicaciones,
      publicacionesComunidad,
      publicacionesRecientes,
      donacionesDisponibles,
      misSolicitudes,
      solicitudesRecibidas,
      stats,
      limite,
      activasPropias,
      verificado,
      puedePublicar,
      cambiarLimite,
      crearPublicacion,
      pausar,
      reactivar,
      editar,
      aceptarPropuesta,
      rechazarPropuesta,
      agregarPropuestaComunidad,
      solicitarDonacion,
      aprobarSolicitud,
      rechazarSolicitud,
      marcarEntregada,
      moderar
    }),
    [
      todas, misPublicaciones, publicacionesComunidad, publicacionesRecientes, donacionesDisponibles,
      misSolicitudes, solicitudesRecibidas, stats, limite, activasPropias, verificado, puedePublicar, cambiarLimite, crearPublicacion, pausar, reactivar, editar,
      aceptarPropuesta, rechazarPropuesta, agregarPropuestaComunidad, solicitarDonacion,
      aprobarSolicitud, rechazarSolicitud, marcarEntregada, moderar
    ]
  );

  return <PublicacionesContext.Provider value={value}>{children}</PublicacionesContext.Provider>;
}

export function usePublicaciones(): PublicacionesContextValue {
  const ctx = useContext(PublicacionesContext);
  if (!ctx) throw new Error('usePublicaciones debe usarse dentro de <PublicacionesProvider>');
  return ctx;
}
