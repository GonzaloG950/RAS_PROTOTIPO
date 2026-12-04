import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { EstadoReporte, Reporte, TipoReporte } from '../types/reporte';
import { useAuth } from './AuthContext';
import { useAuditoria } from './AuditoriaContext';
import { useNotificaciones } from './NotificacionesContext';
import { hoy } from '../utils/fechas';

interface DatosReporte {
  tipo: TipoReporte;
  objetivoId: string;
  objetivoNombre: string;
  motivo: string;
  descripcion: string;
}

interface ReportesContextValue {
  reportes: Reporte[];
  pendientes: number;
  reportar: (datos: DatosReporte) => void;
  resolver: (id: string, estado: Exclude<EstadoReporte, 'Pendiente'>, resolucion: string) => void;
}

const REPORTES_MOCK: Reporte[] = [
  {
    id: 'rep1', tipo: 'Usuario', objetivoId: 'u-dv', objetivoNombre: 'Diego Valencia Ruiz', motivo: 'No asistió al punto de encuentro',
    descripcion: 'Quedamos en la sede Sur y nunca llegó.', reportanteId: 'u-lc', reportanteNombre: 'Laura Camila Herrera',
    fecha: '12 nov. 2026', estado: 'Atendido', resolucion: 'Cuenta suspendida por reportes repetidos.'
  },
  {
    id: 'rep2', tipo: 'Publicación', objetivoId: 'c3', objetivoNombre: 'Audífonos bluetooth', motivo: 'La descripción no coincide con el artículo',
    descripcion: 'En las fotos se ve distinto a lo descrito.', reportanteId: 'u-am', reportanteNombre: 'Andrés M. Torres',
    fecha: '18 nov. 2026', estado: 'Pendiente'
  }
];

const ReportesContext = createContext<ReportesContextValue | null>(null);

export function ReportesProvider({ children }: { children: ReactNode }) {
  const { usuario } = useAuth();
  const { registrar } = useAuditoria();
  const { notificar } = useNotificaciones();
  const [reportes, setReportes] = useState<Reporte[]>(REPORTES_MOCK);

  const pendientes = useMemo(() => reportes.filter((r) => r.estado === 'Pendiente').length, [reportes]);

  const reportar = useCallback(
    (datos: DatosReporte): void => {
      const nuevo: Reporte = {
        ...datos,
        id: 'rep-' + Date.now(),
        reportanteId: usuario?.id ?? 'u-jg',
        reportanteNombre: usuario?.nombre ?? 'Aprendiz',
        fecha: hoy(),
        estado: 'Pendiente'
      };
      setReportes((lista) => [nuevo, ...lista]);
      registrar({ tipo: 'usuario', accion: 'Reporte radicado', detalle: `${nuevo.tipo} "${nuevo.objetivoNombre}": ${nuevo.motivo}` });
      notificar({
        tipo: 'sistema',
        icono: '🚩',
        titulo: 'Nuevo reporte',
        descripcion: `${nuevo.reportanteNombre} reportó ${nuevo.tipo === 'Usuario' ? 'al usuario' : 'la publicación'} "${nuevo.objetivoNombre}".`,
        paraRol: 'administrador',
        ruta: '/admin/pqr?tab=reportes'
      });
    },
    [usuario, registrar, notificar]
  );

  const resolver = useCallback(
    (id: string, estado: Exclude<EstadoReporte, 'Pendiente'>, resolucion: string): void => {
      const rep = reportes.find((r) => r.id === id);
      setReportes((lista) => lista.map((r) => (r.id === id ? { ...r, estado, resolucion } : r)));
      if (rep) {
        registrar({
          tipo: 'usuario',
          accion: estado === 'Atendido' ? 'Reporte atendido' : 'Reporte descartado',
          detalle: `${rep.tipo} "${rep.objetivoNombre}": ${resolucion}`
        });
      }
    },
    [reportes, registrar]
  );

  const value = useMemo(() => ({ reportes, pendientes, reportar, resolver }), [reportes, pendientes, reportar, resolver]);
  return <ReportesContext.Provider value={value}>{children}</ReportesContext.Provider>;
}

export function useReportes(): ReportesContextValue {
  const ctx = useContext(ReportesContext);
  if (!ctx) throw new Error('useReportes debe usarse dentro de <ReportesProvider>');
  return ctx;
}
