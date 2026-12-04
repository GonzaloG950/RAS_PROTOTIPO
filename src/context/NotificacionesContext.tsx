import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Notificacion, TipoNotificacion } from '../types/notificacion';
import { NOTIFICACIONES_MOCK } from '../data/mockData';
import { NOTIFICACIONES_ROLES_MOCK } from '../data/mockRoles';
import { useAuth } from './AuthContext';

type DatosNotificacion = Omit<Notificacion, 'id' | 'fecha' | 'leida'>;

/** RF29 · Qué tipos de aviso quiere recibir la persona y si desea copia por correo. */
export interface PreferenciasNotificacion {
  tipos: Record<TipoNotificacion, boolean>;
  porCorreo: boolean;
}

const PREFERENCIAS_INICIALES: PreferenciasNotificacion = {
  tipos: { propuesta: true, mensaje: true, trueque: true, pqr: true, sistema: true },
  porCorreo: false
};

function leerPreferencias(clave: string): PreferenciasNotificacion {
  try {
    const raw = localStorage.getItem(clave);
    if (raw) return { ...PREFERENCIAS_INICIALES, ...(JSON.parse(raw) as Partial<PreferenciasNotificacion>) };
  } catch {
    /* se usan los valores por defecto */
  }
  return PREFERENCIAS_INICIALES;
}

interface NotificacionesContextValue {
  /** Notificaciones dirigidas al rol de la persona que tiene la sesión abierta. */
  notificaciones: Notificacion[];
  noLeidas: number;
  marcarLeida: (id: string) => void;
  marcarTodasLeidas: () => void;
  notificar: (datos: DatosNotificacion) => void;
  preferencias: PreferenciasNotificacion;
  cambiarPreferencias: (cambios: Partial<PreferenciasNotificacion> & { tipo?: [TipoNotificacion, boolean] }) => void;
}

const NotificacionesContext = createContext<NotificacionesContextValue | null>(null);

export function NotificacionesProvider({ children }: { children: ReactNode }) {
  const { rol, usuario } = useAuth();
  const claveRef = 'ras_pref_notif_' + (usuario?.id ?? 'anonimo');
  const [prefs, setPrefs] = useState<{ clave: string; valor: PreferenciasNotificacion }>(() => ({ clave: claveRef, valor: leerPreferencias(claveRef) }));
  const preferencias = prefs.clave === claveRef ? prefs.valor : leerPreferencias(claveRef);

  useEffect(() => {
    if (prefs.clave !== claveRef) setPrefs({ clave: claveRef, valor: leerPreferencias(claveRef) });
  }, [claveRef, prefs.clave]);

  const cambiarPreferencias = useCallback(
    (cambios: Partial<PreferenciasNotificacion> & { tipo?: [TipoNotificacion, boolean] }): void => {
      const actual = leerPreferencias(claveRef);
      const siguiente: PreferenciasNotificacion = {
        porCorreo: cambios.porCorreo ?? actual.porCorreo,
        tipos: cambios.tipo ? { ...actual.tipos, [cambios.tipo[0]]: cambios.tipo[1] } : actual.tipos
      };
      try {
        localStorage.setItem(claveRef, JSON.stringify(siguiente));
      } catch {
        /* se ignora en el prototipo */
      }
      setPrefs({ clave: claveRef, valor: siguiente });
    },
    [claveRef]
  );
  const [todas, setTodas] = useState<Notificacion[]>([...NOTIFICACIONES_MOCK, ...NOTIFICACIONES_ROLES_MOCK]);

  const notificaciones = useMemo(
    () => todas.filter((n) => (n.paraRol ?? 'aprendiz') === rol && preferencias.tipos[n.tipo] !== false),
    [todas, rol, preferencias]
  );
  const noLeidas = useMemo(() => notificaciones.filter((n) => !n.leida).length, [notificaciones]);

  const marcarLeida = useCallback((id: string): void => {
    setTodas((lista) => lista.map((n) => (n.id === id ? { ...n, leida: true } : n)));
  }, []);

  const marcarTodasLeidas = useCallback((): void => {
    setTodas((lista) => lista.map((n) => ((n.paraRol ?? 'aprendiz') === rol ? { ...n, leida: true } : n)));
  }, [rol]);

  const notificar = useCallback((datos: DatosNotificacion): void => {
    const nueva: Notificacion = { ...datos, id: 'n-' + Date.now() + '-' + Math.floor(Math.random() * 1000), fecha: 'Ahora', leida: false };
    setTodas((lista) => [nueva, ...lista]);
  }, []);

  const value = useMemo(
    () => ({ notificaciones, noLeidas, marcarLeida, marcarTodasLeidas, notificar, preferencias, cambiarPreferencias }),
    [notificaciones, noLeidas, marcarLeida, marcarTodasLeidas, notificar, preferencias, cambiarPreferencias]
  );
  return <NotificacionesContext.Provider value={value}>{children}</NotificacionesContext.Provider>;
}

export function useNotificaciones(): NotificacionesContextValue {
  const ctx = useContext(NotificacionesContext);
  if (!ctx) throw new Error('useNotificaciones debe usarse dentro de <NotificacionesProvider>');
  return ctx;
}
