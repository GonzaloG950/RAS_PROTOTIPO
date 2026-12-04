import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from './AuthContext';

interface FavoritosContextValue {
  favoritos: string[];
  esFavorito: (publicacionId: string) => boolean;
  alternar: (publicacionId: string) => void;
}

const FavoritosContext = createContext<FavoritosContextValue | null>(null);

function leer(clave: string): string[] {
  try {
    const raw = localStorage.getItem(clave);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

/** RF18 · Lista de favoritos por usuario. */
export function FavoritosProvider({ children }: { children: ReactNode }) {
  const { usuario } = useAuth();
  const clave = 'ras_favoritos_' + (usuario?.id ?? 'anonimo');
  const [porClave, setPorClave] = useState<{ clave: string; ids: string[] }>(() => ({ clave, ids: leer(clave) }));

  // Al cambiar de usuario se carga su propia lista.
  const ids = porClave.clave === clave ? porClave.ids : leer(clave);

  useEffect(() => {
    if (porClave.clave !== clave) setPorClave({ clave, ids: leer(clave) });
  }, [clave, porClave.clave]);

  const alternar = useCallback(
    (publicacionId: string): void => {
      const actuales = leer(clave);
      const siguiente = actuales.includes(publicacionId) ? actuales.filter((i) => i !== publicacionId) : [...actuales, publicacionId];
      try {
        localStorage.setItem(clave, JSON.stringify(siguiente));
      } catch {
        /* se ignora en el prototipo */
      }
      setPorClave({ clave, ids: siguiente });
    },
    [clave]
  );

  const esFavorito = useCallback((id: string) => ids.includes(id), [ids]);
  const value = useMemo(() => ({ favoritos: ids, esFavorito, alternar }), [ids, esFavorito, alternar]);
  return <FavoritosContext.Provider value={value}>{children}</FavoritosContext.Provider>;
}

export function useFavoritos(): FavoritosContextValue {
  const ctx = useContext(FavoritosContext);
  if (!ctx) throw new Error('useFavoritos debe usarse dentro de <FavoritosProvider>');
  return ctx;
}
