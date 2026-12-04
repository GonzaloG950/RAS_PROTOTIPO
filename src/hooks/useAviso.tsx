import { useCallback, useEffect, useRef, useState } from 'react';

/** Aviso breve (toast) que se oculta solo. Devuelve el texto actual y la función para mostrarlo. */
export function useAviso(duracionMs = 3200) {
  const [aviso, setAviso] = useState('');
  const temporizador = useRef<number | undefined>(undefined);

  const mostrar = useCallback(
    (texto: string): void => {
      setAviso(texto);
      window.clearTimeout(temporizador.current);
      temporizador.current = window.setTimeout(() => setAviso(''), duracionMs);
    },
    [duracionMs]
  );

  useEffect(() => () => window.clearTimeout(temporizador.current), []);

  return { aviso, mostrar };
}
