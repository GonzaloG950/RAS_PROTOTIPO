import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { EstadoPqr, Pqr, TipoPqr } from '../types/pqr';
import { PQR_MOCK } from '../data/mockData';
import { PQR_PLATAFORMA_MOCK } from '../data/mockRoles';
import { useAuth } from './AuthContext';
import { useAuditoria } from './AuditoriaContext';
import { useNotificaciones } from './NotificacionesContext';
import { hoy } from '../utils/fechas';

interface DatosNuevaPqr {
  tipo: TipoPqr;
  asunto: string;
  descripcion: string;
  relacionado: string;
}

interface StatsPqr {
  radicadas: number;
  resueltas: number;
  enProceso: number;
  satisfaccion: number;
}

interface PqrContextValue {
  /** PQR radicadas por la persona con la sesión abierta. */
  pqrs: Pqr[];
  /** Todas las PQR de la plataforma (vista del administrador). */
  todas: Pqr[];
  stats: StatsPqr;
  radicar: (datos: DatosNuevaPqr) => Pqr;
  pasarARevision: (id: string) => void;
  responder: (id: string, respuesta: string) => void;
}

const PqrContext = createContext<PqrContextValue | null>(null);

export function PqrProvider({ children }: { children: ReactNode }) {
  const { usuario } = useAuth();
  const { registrar } = useAuditoria();
  const { notificar } = useNotificaciones();
  const [todas, setTodas] = useState<Pqr[]>([...PQR_MOCK, ...PQR_PLATAFORMA_MOCK]);

  const pqrs = useMemo(() => todas.filter((p) => p.autorId === usuario?.id), [todas, usuario?.id]);

  const stats = useMemo<StatsPqr>(() => {
    const resueltas = pqrs.filter((p) => p.estado === 'Resuelta').length;
    return { radicadas: pqrs.length, resueltas, enProceso: pqrs.length - resueltas, satisfaccion: 4.8 };
  }, [pqrs]);

  const radicar = useCallback(
    (datos: DatosNuevaPqr): Pqr => {
      const numero = String(todas.length + 41).padStart(4, '0');
      const nueva: Pqr = {
        id: 'pqr-' + Date.now(),
        referencia: `#PQR-2026-${numero}`,
        tipo: datos.tipo,
        asunto: datos.asunto,
        descripcion: datos.descripcion,
        relacionado: datos.relacionado || 'Consulta general',
        estado: 'Radicada',
        fechaRadicada: 'Radicada hoy',
        timeline: [{ texto: 'PQR radicada exitosamente', fecha: 'Hoy · pendiente de asignación' }],
        autorId: usuario?.id ?? 'u-jg',
        autorNombre: usuario?.nombre ?? 'Johan Gonzalo García W.',
        autorRol: usuario?.rol ?? 'aprendiz'
      };
      setTodas((lista) => [nueva, ...lista]);
      registrar({ tipo: 'pqr', accion: 'PQR radicada', detalle: `${nueva.referencia} · ${nueva.tipo}: "${nueva.asunto}".` });
      notificar({
        tipo: 'pqr',
        icono: '📮',
        titulo: 'Nueva PQR radicada',
        descripcion: `${nueva.autorNombre} radicó ${nueva.referencia}: "${nueva.asunto}".`,
        paraRol: 'administrador',
        ruta: '/admin/pqr'
      });
      return nueva;
    },
    [todas.length, usuario, registrar, notificar]
  );

  const cambiar = useCallback((id: string, cambios: (p: Pqr) => Partial<Pqr>): void => {
    setTodas((lista) => lista.map((p) => (p.id === id ? { ...p, ...cambios(p) } : p)));
  }, []);

  const pasarARevision = useCallback(
    (id: string): void => {
      const pqr = todas.find((p) => p.id === id);
      if (!pqr || pqr.estado !== 'Radicada') return;
      cambiar(id, (p) => ({
        estado: 'En revisión' as EstadoPqr,
        timeline: [...p.timeline, { texto: 'En revisión por el administrador', fecha: hoy() }]
      }));
      registrar({ tipo: 'pqr', accion: 'PQR en revisión', detalle: `${pqr.referencia} · "${pqr.asunto}".` });
    },
    [todas, cambiar, registrar]
  );

  const responder = useCallback(
    (id: string, respuesta: string): void => {
      const pqr = todas.find((p) => p.id === id);
      if (!pqr) return;
      cambiar(id, (p) => ({
        estado: 'Resuelta' as EstadoPqr,
        respuesta,
        fechaResuelta: 'Resuelta: ' + hoy(),
        timeline: [...p.timeline, { texto: 'PQR resuelta', fecha: hoy() }]
      }));
      registrar({ tipo: 'pqr', accion: 'PQR resuelta', detalle: `${pqr.referencia} respondida a ${pqr.autorNombre}.` });
      notificar({
        tipo: 'pqr',
        icono: '📬',
        titulo: 'Tu PQR fue resuelta',
        descripcion: `${pqr.referencia}: ya tienes una respuesta del administrador.`,
        paraRol: pqr.autorRol,
        ruta: '/pqr'
      });
    },
    [todas, cambiar, registrar, notificar]
  );

  const value = useMemo(
    () => ({ pqrs, todas, stats, radicar, pasarARevision, responder }),
    [pqrs, todas, stats, radicar, pasarARevision, responder]
  );
  return <PqrContext.Provider value={value}>{children}</PqrContext.Provider>;
}

export function usePqr(): PqrContextValue {
  const ctx = useContext(PqrContext);
  if (!ctx) throw new Error('usePqr debe usarse dentro de <PqrProvider>');
  return ctx;
}
