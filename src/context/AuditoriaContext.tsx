import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { EventoAuditoria, TipoEvento } from '../types/auditoria';
import { AUDITORIA_MOCK } from '../data/mockRoles';
import { useAuth } from './AuthContext';
import { ahora } from '../utils/fechas';

interface DatosEvento {
  tipo: TipoEvento;
  accion: string;
  detalle: string;
}

interface AuditoriaContextValue {
  eventos: EventoAuditoria[];
  registrar: (datos: DatosEvento) => void;
}

const AuditoriaContext = createContext<AuditoriaContextValue | null>(null);

/** Bitácora de la plataforma: el administrador la consulta para hacer seguimiento de todo. */
export function AuditoriaProvider({ children }: { children: ReactNode }) {
  const { usuario } = useAuth();
  const [eventos, setEventos] = useState<EventoAuditoria[]>([...AUDITORIA_MOCK]);

  const registrar = useCallback(
    (datos: DatosEvento): void => {
      const evento: EventoAuditoria = {
        id: 'a-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        fecha: ahora(),
        actor: usuario?.nombre ?? 'Sistema',
        rolActor: usuario?.rol ?? 'sistema',
        ...datos
      };
      setEventos((lista) => [evento, ...lista]);
    },
    [usuario]
  );

  const value = useMemo(() => ({ eventos, registrar }), [eventos, registrar]);
  return <AuditoriaContext.Provider value={value}>{children}</AuditoriaContext.Provider>;
}

export function useAuditoria(): AuditoriaContextValue {
  const ctx = useContext(AuditoriaContext);
  if (!ctx) throw new Error('useAuditoria debe usarse dentro de <AuditoriaProvider>');
  return ctx;
}
