export type TipoReporte = 'Publicación' | 'Usuario';
export type EstadoReporte = 'Pendiente' | 'Atendido' | 'Descartado';

export interface Reporte {
  id: string;
  tipo: TipoReporte;
  objetivoId: string;
  objetivoNombre: string;
  motivo: string;
  descripcion: string;
  reportanteId: string;
  reportanteNombre: string;
  fecha: string;
  estado: EstadoReporte;
  resolucion?: string;
}
