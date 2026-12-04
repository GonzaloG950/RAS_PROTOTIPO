import { useId, useState } from 'react';

/** RF32 · Formatos y tamaño permitidos para las imágenes. */
export const FORMATOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'];
export const TAMANO_MAX_MB = 2;
export const MAX_FOTOS = 4;

interface SubirFotosProps {
  fotos: string[];
  onChange: (fotos: string[]) => void;
  max?: number;
  etiqueta?: string;
}

function leerComoDataUrl(archivo: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve(String(lector.result));
    lector.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    lector.readAsDataURL(archivo);
  });
}

/** Selector de fotos con validación de formato, tamaño y cantidad (RF04 y RF32). */
export function SubirFotos({ fotos, onChange, max = MAX_FOTOS, etiqueta = 'Fotos' }: SubirFotosProps) {
  const id = useId();
  const [errores, setErrores] = useState<string[]>([]);

  const agregar = async (lista: FileList | null): Promise<void> => {
    if (!lista) return;
    const nuevosErrores: string[] = [];
    const aceptadas: string[] = [];
    for (const archivo of Array.from(lista)) {
      if (fotos.length + aceptadas.length >= max) {
        nuevosErrores.push(`Máximo ${max} fotos.`);
        break;
      }
      if (!FORMATOS_IMAGEN.includes(archivo.type)) {
        nuevosErrores.push(`"${archivo.name}": formato no permitido (usa JPG, PNG o WEBP).`);
        continue;
      }
      if (archivo.size > TAMANO_MAX_MB * 1024 * 1024) {
        nuevosErrores.push(`"${archivo.name}": pesa más de ${TAMANO_MAX_MB} MB.`);
        continue;
      }
      try {
        aceptadas.push(await leerComoDataUrl(archivo));
      } catch {
        nuevosErrores.push(`"${archivo.name}": no se pudo leer.`);
      }
    }
    setErrores(nuevosErrores);
    if (aceptadas.length > 0) onChange([...fotos, ...aceptadas]);
  };

  return (
    <div className="form-field">
      <label htmlFor={id}>
        {etiqueta} <span className="text-soft">(opcional · hasta {max}, JPG/PNG/WEBP, máx. {TAMANO_MAX_MB} MB c/u)</span>
      </label>
      {fotos.length > 0 && (
        <div className="rx-fotos">
          {fotos.map((f, i) => (
            <div className="rx-foto" key={i}>
              <img src={f} alt={`Foto ${i + 1}`} />
              <button type="button" aria-label={`Quitar foto ${i + 1}`} onClick={() => onChange(fotos.filter((_, j) => j !== i))}>
                ×
              </button>
            </div>
          ))}
        </div>
      )}
      {fotos.length < max && (
        <input
          id={id}
          type="file"
          accept={FORMATOS_IMAGEN.join(',')}
          multiple
          onChange={(e) => {
            void agregar(e.target.files);
            e.target.value = '';
          }}
        />
      )}
      {errores.map((er) => (
        <span className="form-hint" style={{ color: 'var(--badge-red-text)' }} key={er}>
          {er}
        </span>
      ))}
    </div>
  );
}
