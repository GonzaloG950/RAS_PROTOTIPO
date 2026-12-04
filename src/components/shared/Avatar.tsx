interface AvatarProps {
  iniciales: string;
  color: string;
  tamano?: number;
}

export function Avatar({ iniciales, color, tamano = 34 }: AvatarProps) {
  return (
    <span
      className="rx-avatar"
      style={{ background: color, width: tamano, height: tamano, fontSize: Math.max(10, Math.round(tamano * 0.38)) }}
      aria-hidden="true"
    >
      {iniciales}
    </span>
  );
}
