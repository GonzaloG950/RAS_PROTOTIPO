import type { Publicacion } from '../../types/publicacion';

interface ImagenPublicacionProps {
  publicacion: Pick<Publicacion, 'fotos' | 'icono' | 'colorFondo' | 'titulo'>;
  alto?: number;
}

/** Muestra la primera foto de la publicación o, si no tiene, su ícono. */
export function ImagenPublicacion({ publicacion, alto = 84 }: ImagenPublicacionProps) {
  const foto = publicacion.fotos?.[0];
  return (
    <div className="rx-imagen-pub" style={{ background: publicacion.colorFondo, height: alto }}>
      {foto ? <img src={foto} alt={publicacion.titulo} /> : <span>{publicacion.icono}</span>}
    </div>
  );
}
