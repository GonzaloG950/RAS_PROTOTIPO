import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Usuario } from '../types/usuario';
import { USUARIOS_MOCK } from '../data/mockRoles';

const STORAGE_KEY = 'ras_usuarios_v1';

function cargarUsuarios(): Usuario[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const lista = JSON.parse(raw) as Usuario[];
      if (Array.isArray(lista) && lista.length > 0) return lista;
    }
  } catch {
    /* almacenamiento no disponible: se usan los datos de prueba */
  }
  return USUARIOS_MOCK.map((u) => ({ ...u }));
}

interface UsuariosContextValue {
  usuarios: Usuario[];
  porId: (id: string) => Usuario | undefined;
  porCorreo: (correo: string) => Usuario | undefined;
  crear: (usuario: Usuario) => void;
  actualizar: (id: string, cambios: Partial<Usuario>) => void;
}

const UsuariosContext = createContext<UsuariosContextValue | null>(null);

/** Directorio de usuarios de la plataforma. El administrador lo modifica (roles, suspensiones). */
export function UsuariosProvider({ children }: { children: ReactNode }) {
  const [usuarios, setUsuarios] = useState<Usuario[]>(() => cargarUsuarios());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(usuarios));
    } catch {
      /* se ignora en el prototipo */
    }
  }, [usuarios]);

  const porId = useCallback((id: string) => usuarios.find((u) => u.id === id), [usuarios]);
  const porCorreo = useCallback(
    (correo: string) => usuarios.find((u) => u.correo.toLowerCase() === correo.trim().toLowerCase()),
    [usuarios]
  );
  const crear = useCallback((usuario: Usuario): void => setUsuarios((lista) => [...lista, usuario]), []);
  const actualizar = useCallback((id: string, cambios: Partial<Usuario>): void => {
    setUsuarios((lista) => lista.map((u) => (u.id === id ? { ...u, ...cambios } : u)));
  }, []);

  const value = useMemo(() => ({ usuarios, porId, porCorreo, crear, actualizar }), [usuarios, porId, porCorreo, crear, actualizar]);
  return <UsuariosContext.Provider value={value}>{children}</UsuariosContext.Provider>;
}

export function useUsuarios(): UsuariosContextValue {
  const ctx = useContext(UsuariosContext);
  if (!ctx) throw new Error('useUsuarios debe usarse dentro de <UsuariosProvider>');
  return ctx;
}
