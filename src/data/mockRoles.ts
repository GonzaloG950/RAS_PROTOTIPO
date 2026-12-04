import type { Usuario } from '../types/usuario';
import type { Publicacion, SolicitudDonacion } from '../types/publicacion';
import type { Notificacion } from '../types/notificacion';
import type { Pqr } from '../types/pqr';
import type { EventoAuditoria } from '../types/auditoria';
import type { TruequePlataforma } from '../types/seguimiento';
import type { Conversacion } from '../types/mensaje';
import { USUARIO_ACTUAL } from './mockData';

/* ----------------------------------------------------------------------------
   Credenciales de demostración (una por rol)
   ---------------------------------------------------------------------------- */
export const CREDENCIALES_DEMO = [
  { rol: 'aprendiz', etiqueta: 'Aprendiz', icono: '🎓', correo: 'jgarcia@misena.edu.co', contrasena: 'Sena2025*' },
  { rol: 'donante', etiqueta: 'Donante', icono: '🎁', correo: 'donante@ras.co', contrasena: 'Dona2026*' },
  { rol: 'administrador', etiqueta: 'Administrador', icono: '🛡️', correo: 'admin@ras.co', contrasena: 'Admin2026*' }
] as const;

/* ----------------------------------------------------------------------------
   Usuarios de la plataforma
   ---------------------------------------------------------------------------- */
function aprendiz(
  id: string,
  nombre: string,
  correo: string,
  programa: string,
  sede: string,
  color: string,
  extra: Partial<Usuario> = {}
): Usuario {
  const iniciales = nombre
    .split(' ')
    .slice(0, 2)
    .map((p) => p.charAt(0))
    .join('');
  return {
    id,
    nombre,
    correo,
    contrasena: 'Sena2025*',
    programa,
    telefono: '+57 300 000 0000',
    sede,
    cedula: 'CC 1000000000',
    miembroDesde: 'Feb. 2026',
    etapa: 'Etapa lectiva · Activo',
    iniciales,
    colorAvatar: color,
    rating: 4.5,
    totalResenas: 3,
    totalTrueques: 2,
    totalArticulos: 2,
    rol: 'aprendiz',
    estadoCuenta: 'Activo',
    donacionesRecibidas: 0,
    ...extra
  };
}

export const USUARIOS_MOCK: Usuario[] = [
  USUARIO_ACTUAL,
  aprendiz('u-lc', 'Laura Camila Herrera', 'lherrera@misena.edu.co', 'Análisis y Desarrollo de Software', 'Sede Kennedy', '#2f9d5b', {
    donacionesRecibidas: 1,
    etapaFormativa: 'Productiva',
    ficha: '2758102',
    etapaValidada: false,
    etapa: 'Etapa productiva · Ficha 2758102'
  }),
  aprendiz('u-am', 'Andrés M. Torres', 'atorres@misena.edu.co', 'Análisis y Desarrollo de Software', 'Sede Norte', '#3b82f6', {
    etapaFormativa: 'Lectiva',
    ficha: '2758965',
    etapaValidada: true
  }),
  aprendiz('u-sr', 'Sara R. López', 'slopez@misena.edu.co', 'Multimedia', 'Sede Centro', '#c4b5fd'),
  aprendiz('u-nk', 'Nikol C. Pardo', 'npardo@misena.edu.co', 'Contabilización de operaciones', 'Sede Kennedy', '#f9a8d4', {
    donacionesRecibidas: 1
  }),
  aprendiz('u-mo', 'María V. Ospina', 'mospina@misena.edu.co', 'Cocina', 'Sede Sur', '#f472b6', {
    rolSolicitado: 'donante',
    etapa: 'Etapa productiva · Ficha 2670331',
    etapaFormativa: 'Productiva',
    ficha: '2670331',
    etapaValidada: false
  }),
  aprendiz('u-cr', 'Camila Rojas Beltrán', 'camila.rojas@gmail.com', 'Multimedia', 'Sede Centro', '#fb923c', {
    verificacion: 'Pendiente',
    miembroDesde: 'Nov. 2026'
  }),
  aprendiz('u-dv', 'Diego Valencia Ruiz', 'dvalencia@misena.edu.co', 'Mecánica automotriz', 'Sede Sur', '#94a3b8', {
    estadoCuenta: 'Suspendido'
  }),
  {
    id: 'u-dn',
    nombre: 'Fundación Manos Solidarias',
    correo: 'donante@ras.co',
    contrasena: 'Dona2026*',
    programa: 'Organización social · Bogotá',
    telefono: '+57 601 555 0142',
    sede: 'Bogotá D.C.',
    cedula: 'NIT 900.123.456-7',
    miembroDesde: 'Mar. 2026',
    etapa: 'Donante verificado',
    iniciales: 'FM',
    colorAvatar: '#b45309',
    rating: 0,
    totalResenas: 0,
    totalTrueques: 0,
    totalArticulos: 0,
    rol: 'donante',
    estadoCuenta: 'Activo'
  },
  {
    id: 'u-dn2',
    nombre: 'Papelería Don Pablo',
    correo: 'papeleria@ras.co',
    contrasena: 'Dona2026*',
    programa: 'Comercio local · Sede Sur',
    telefono: '+57 601 555 0199',
    sede: 'Sede Sur',
    cedula: 'NIT 800.987.654-3',
    miembroDesde: 'Jun. 2026',
    etapa: 'Donante verificado',
    iniciales: 'PD',
    colorAvatar: '#7c3aed',
    rating: 0,
    totalResenas: 0,
    totalTrueques: 0,
    totalArticulos: 0,
    rol: 'donante',
    estadoCuenta: 'Activo'
  },
  {
    id: 'u-ad',
    nombre: 'Administrador RAS',
    correo: 'admin@ras.co',
    contrasena: 'Admin2026*',
    programa: 'Coordinación Red de Apoyo SENA',
    telefono: '+57 601 555 0100',
    sede: 'Sede Kennedy, Bogotá',
    cedula: 'CC 52123456',
    miembroDesde: 'Ene. 2025',
    etapa: 'Administrador de la plataforma',
    iniciales: 'AR',
    colorAvatar: '#1f2937',
    rating: 0,
    totalResenas: 0,
    totalTrueques: 0,
    totalArticulos: 0,
    rol: 'administrador',
    estadoCuenta: 'Activo'
  }
];

/* ----------------------------------------------------------------------------
   Donaciones (publicaciones de donantes) y publicaciones por revisar
   ---------------------------------------------------------------------------- */
function solicitud(
  id: string,
  u: { id: string; nombre: string; iniciales: string; color: string; programa: string; sede: string },
  motivo: string,
  fecha: string,
  prioridad: SolicitudDonacion['prioridad'],
  estado: SolicitudDonacion['estado'],
  extra: Partial<SolicitudDonacion> = {}
): SolicitudDonacion {
  return {
    id,
    aprendizId: u.id,
    nombre: u.nombre,
    iniciales: u.iniciales,
    color: u.color,
    programa: u.programa,
    sede: u.sede,
    motivo,
    fecha,
    prioridad,
    estado,
    ...extra
  };
}

const LAURA = { id: 'u-lc', nombre: 'Laura Camila Herrera', iniciales: 'LC', color: '#2f9d5b', programa: 'Análisis y Desarrollo de Software', sede: 'Sede Kennedy' };
const NIKOL = { id: 'u-nk', nombre: 'Nikol C. Pardo', iniciales: 'NK', color: '#f9a8d4', programa: 'Contabilización de operaciones', sede: 'Sede Kennedy' };
const SARA = { id: 'u-sr', nombre: 'Sara R. López', iniciales: 'SR', color: '#c4b5fd', programa: 'Multimedia', sede: 'Sede Centro' };
const ANDRES = { id: 'u-am', nombre: 'Andrés M. Torres', iniciales: 'AM', color: '#3b82f6', programa: 'Análisis y Desarrollo de Software', sede: 'Sede Norte' };
const MARIA = { id: 'u-mo', nombre: 'María V. Ospina', iniciales: 'MO', color: '#f472b6', programa: 'Cocina', sede: 'Sede Sur' };

const DONANTE_BASE = {
  estado: 'Activa' as const,
  progreso: 0,
  propuestas: [],
  autorRol: 'donante' as const,
  tipo: 'Donación' as const,
  revision: 'Aprobada' as const,
  revisadaPor: 'Administrador RAS',
  fechaRevision: '5 nov. 2026'
};

const FUNDACION = { autorId: 'u-dn', autorNombre: 'Fundación Manos Solidarias', autorIniciales: 'FM', autorColor: '#b45309' };
const PAPELERIA = { autorId: 'u-dn2', autorNombre: 'Papelería Don Pablo', autorIniciales: 'PD', autorColor: '#7c3aed' };

export const DONACIONES_MOCK: Publicacion[] = [
  {
    ...DONANTE_BASE,
    ...FUNDACION,
    id: 'd1',
    titulo: 'Kit de útiles escolares (cuadernos, lápices y colores)',
    descripcion: 'Kits nuevos para aprendices en etapa lectiva: 5 cuadernos, lápices, borradores, resaltadores y colores.',
    categoria: 'Material',
    sede: 'Sede Kennedy',
    publicadaHace: 'Publicada hace 14 días',
    vistas: 63,
    icono: '✏️',
    colorFondo: '#fef9c3',
    cantidad: 8,
    cantidadTotal: 10,
    condicion: 'Nuevo',
    solicitudes: [
      solicitud('s1', NIKOL, 'Estoy en etapa lectiva y no cuento con útiles para este trimestre.', '8 nov. 2026', 'Alta', 'Entregada', {
        puntoEntrega: 'Sede Kennedy — Bienestar al aprendiz',
        fechaEntrega: 'Lunes 10 nov., 9:00 am',
        fechaEntregaReal: '10 nov. 2026'
      }),
      solicitud('s2', LAURA, 'Necesito cuadernos y colores para las fichas de diseño.', '14 nov. 2026', 'Normal', 'Aprobada', {
        puntoEntrega: 'Sede Kennedy — Bienestar al aprendiz',
        fechaEntrega: 'Viernes 21 nov., 10:00 am'
      }),
      solicitud('s3', SARA, 'Vivo lejos de la sede y este trimestre no alcanzo a comprar el material.', '17 nov. 2026', 'Alta', 'Pendiente')
    ]
  },
  {
    ...DONANTE_BASE,
    ...FUNDACION,
    id: 'd2',
    titulo: 'Computadores portátiles reacondicionados',
    descripcion: 'Portátiles revisados y con sistema operativo instalado. Ideales para aprendices sin equipo propio.',
    categoria: 'Equipos',
    sede: 'Sede Centro',
    publicadaHace: 'Publicada hace 6 días',
    vistas: 118,
    icono: '💻',
    colorFondo: '#eef2ff',
    cantidad: 2,
    cantidadTotal: 2,
    condicion: 'Buen estado',
    solicitudes: [
      solicitud('s4', ANDRES, 'No tengo computador en casa y las fichas de programación exigen uno.', '15 nov. 2026', 'Alta', 'Pendiente'),
      solicitud('s5', MARIA, 'Mi equipo se dañó y necesito entregar la documentación de la etapa productiva.', '16 nov. 2026', 'Alta', 'Pendiente')
    ]
  },
  {
    ...DONANTE_BASE,
    ...FUNDACION,
    id: 'd3',
    titulo: 'Uniformes SENA tallas S y M',
    descripcion: 'Camisa y pantalón del uniforme institucional, donados por exaprendices.',
    categoria: 'Uniformes',
    sede: 'Sede Norte',
    publicadaHace: 'Publicada hoy',
    vistas: 0,
    icono: '👕',
    colorFondo: '#e7f5ec',
    cantidad: 5,
    cantidadTotal: 5,
    condicion: 'Como nuevo',
    revision: 'Pendiente',
    revisadaPor: undefined,
    fechaRevision: undefined,
    esNueva: true,
    solicitudes: []
  },
  {
    ...DONANTE_BASE,
    ...FUNDACION,
    id: 'd6',
    titulo: 'Chaquetas institucionales',
    descripcion: 'Chaquetas del SENA en talla L, entregadas a aprendices de la Sede Sur.',
    categoria: 'Ropa',
    sede: 'Sede Sur',
    estado: 'Cerrada',
    publicadaHace: 'Cerrada hace 25 días',
    vistas: 52,
    icono: '🧥',
    colorFondo: '#e0f2fe',
    cantidad: 0,
    cantidadTotal: 2,
    condicion: 'Buen estado',
    progreso: 100,
    solicitudes: [
      solicitud('s6', ANDRES, 'Temporada de lluvias y camino largo a la sede.', '20 oct. 2026', 'Alta', 'Entregada', {
        puntoEntrega: 'Sede Sur — Recepción',
        fechaEntrega: 'Jueves 23 oct.',
        fechaEntregaReal: '23 oct. 2026'
      }),
      solicitud('s7', MARIA, 'No tengo chaqueta para las prácticas de cocina.', '21 oct. 2026', 'Alta', 'Entregada', {
        puntoEntrega: 'Sede Sur — Recepción',
        fechaEntrega: 'Jueves 23 oct.',
        fechaEntregaReal: '23 oct. 2026'
      })
    ]
  },
  {
    ...DONANTE_BASE,
    ...PAPELERIA,
    id: 'd4',
    titulo: 'Resmas de papel y marcadores',
    descripcion: 'Paquete de 3 resmas de papel carta y 12 marcadores para exposiciones.',
    categoria: 'Material',
    sede: 'Sede Sur',
    publicadaHace: 'Publicada hace 9 días',
    vistas: 27,
    icono: '🖍️',
    colorFondo: '#fee2e2',
    cantidad: 12,
    cantidadTotal: 12,
    condicion: 'Nuevo',
    solicitudes: [
      solicitud('s8', SARA, 'Necesito papel para imprimir los entregables del trimestre.', '16 nov. 2026', 'Alta', 'Pendiente')
    ]
  },
  {
    ...DONANTE_BASE,
    ...PAPELERIA,
    id: 'd5',
    titulo: 'Calculadoras científicas usadas',
    descripcion: 'Calculadoras varias.',
    categoria: 'Equipos',
    sede: 'Sede Sur',
    publicadaHace: 'Publicada hace 3 días',
    vistas: 2,
    icono: '🧮',
    colorFondo: '#e0f2fe',
    cantidad: 4,
    cantidadTotal: 4,
    condicion: 'Usado',
    revision: 'Rechazada',
    motivoRevision: 'Falta describir el estado real de cada calculadora y adjuntar fotografías. Vuelve a publicar con más detalle.',
    revisadaPor: 'Administrador RAS',
    fechaRevision: '16 nov. 2026',
    solicitudes: []
  }
];

/** Publicaciones de aprendices que esperan revisión del administrador. */
export const PUBLICACIONES_PENDIENTES_MOCK: Publicacion[] = [
  {
    id: 'c4', titulo: 'Set de pinceles y colores para dibujo técnico', descripcion: 'Set completo, usado un trimestre. Incluye estuche.',
    tipo: 'Trueque', categoria: 'Material', sede: 'Sede Kennedy', estado: 'Activa',
    publicadaHace: 'Publicada ayer', vistas: 0, icono: '🎨', colorFondo: '#ede9fe',
    autorNombre: 'Nikol P.', autorIniciales: 'NK', autorColor: '#f9a8d4', progreso: 0, esNueva: true, propuestas: [],
    autorId: 'u-nk', autorRol: 'aprendiz', revision: 'Pendiente'
  },
  {
    id: 'c5', titulo: 'Chaqueta SENA talla L', descripcion: 'Chaqueta institucional en buen estado, la ofrezco por un cuaderno o calculadora.',
    tipo: 'Trueque', categoria: 'Uniformes', sede: 'Sede Centro', estado: 'Activa',
    publicadaHace: 'Publicada hoy', vistas: 0, icono: '🧥', colorFondo: '#e0f2fe',
    autorNombre: 'Sara R.', autorIniciales: 'SR', autorColor: '#c4b5fd', progreso: 0, esNueva: true, propuestas: [],
    autorId: 'u-sr', autorRol: 'aprendiz', revision: 'Pendiente'
  }
];

/* ----------------------------------------------------------------------------
   Notificaciones por rol (las de aprendiz están en mockData.ts)
   ---------------------------------------------------------------------------- */
export const NOTIFICACIONES_ROLES_MOCK: Notificacion[] = [
  { id: 'nd1', tipo: 'propuesta', icono: '🎓', titulo: 'Nueva solicitud de donación', descripcion: 'Sara R. López solicitó "Kit de útiles escolares". Su solicitud tiene prioridad alta.', fecha: 'Hace 2 días', leida: false, paraRol: 'donante', ruta: '/mis-donaciones?tab=solicitudes' },
  { id: 'nd2', tipo: 'sistema', icono: '✅', titulo: 'Donación aprobada', descripcion: 'El administrador aprobó "Computadores portátiles reacondicionados". Ya es visible para los aprendices.', fecha: 'Hace 6 días', leida: true, paraRol: 'donante', ruta: '/mis-donaciones' },
  { id: 'na1', tipo: 'sistema', icono: '🕵️', titulo: 'Publicaciones por revisar', descripcion: 'Hay publicaciones nuevas esperando tu revisión.', fecha: 'Hoy', leida: false, paraRol: 'administrador', ruta: '/admin/publicaciones' },
  { id: 'na2', tipo: 'sistema', icono: '🔑', titulo: 'Solicitud de rol', descripcion: 'María V. Ospina pidió el rol de donante al registrarse.', fecha: 'Hace 1 día', leida: false, paraRol: 'administrador', ruta: '/admin/usuarios' },
  { id: 'na3', tipo: 'pqr', icono: '📮', titulo: 'Nueva PQR radicada', descripcion: 'Sara R. López radicó un reclamo sobre una publicación pausada.', fecha: 'Hace 1 día', leida: true, paraRol: 'administrador', ruta: '/admin/pqr' }
];

/* ----------------------------------------------------------------------------
   PQR de otros usuarios (vista del administrador)
   ---------------------------------------------------------------------------- */
export const PQR_PLATAFORMA_MOCK: Pqr[] = [
  {
    id: 'pqr3', referencia: '#PQR-2026-0044', tipo: 'Queja', asunto: 'La contraparte no asistió al punto de encuentro',
    descripcion: 'Acordamos el trueque en la recepción de la sede y la otra persona nunca llegó ni respondió mis mensajes.',
    relacionado: 'Trueque con Diego Valencia Ruiz', estado: 'Radicada', fechaRadicada: 'Radicada: 17 nov. 2026',
    timeline: [{ texto: 'PQR radicada exitosamente', fecha: '17 nov. 2026 · pendiente de asignación' }],
    autorId: 'u-lc', autorNombre: 'Laura Camila Herrera', autorRol: 'aprendiz'
  },
  {
    id: 'pqr4', referencia: '#PQR-2026-0045', tipo: 'Petición', asunto: 'Solicito certificado de donaciones entregadas',
    descripcion: 'Como fundación necesitamos un certificado con las donaciones entregadas a aprendices este año.',
    relacionado: 'Consulta general', estado: 'En revisión', fechaRadicada: 'Radicada: 14 nov. 2026',
    timeline: [
      { texto: 'PQR radicada exitosamente', fecha: '14 nov. 2026' },
      { texto: 'En revisión por el administrador', fecha: '15 nov. 2026' }
    ],
    autorId: 'u-dn', autorNombre: 'Fundación Manos Solidarias', autorRol: 'donante'
  },
  {
    id: 'pqr5', referencia: '#PQR-2026-0046', tipo: 'Reclamo', asunto: 'Mi publicación fue pausada sin explicación',
    descripcion: 'Mi publicación del mouse apareció pausada y nadie me explicó el motivo.',
    relacionado: 'Publicación', estado: 'Radicada', fechaRadicada: 'Radicada: 18 nov. 2026',
    timeline: [{ texto: 'PQR radicada exitosamente', fecha: '18 nov. 2026 · pendiente de asignación' }],
    autorId: 'u-sr', autorNombre: 'Sara R. López', autorRol: 'aprendiz'
  }
];

/* ----------------------------------------------------------------------------
   Trueques de toda la plataforma (seguimiento del administrador)
   ---------------------------------------------------------------------------- */
export const TRUEQUES_PLATAFORMA_MOCK: TruequePlataforma[] = [
  { id: 'tp1', aprendizA: 'Laura Camila Herrera', aprendizB: 'Sara R. López', articuloA: '📗 Libro de SQL', articuloB: '🎧 Audífonos', sede: 'Sede Kennedy', pasoActual: 4, estado: 'En curso', actualizado: 'Hace 2 horas', evidencia: true },
  { id: 'tp2', aprendizA: 'Andrés M. Torres', aprendizB: 'Nikol C. Pardo', articuloA: '🖱️ Mouse', articuloB: '📓 Pack de cuadernos', sede: 'Sede Norte', pasoActual: 2, estado: 'Negociando', actualizado: 'Hace 1 día', evidencia: false },
  { id: 'tp3', aprendizA: 'María V. Ospina', aprendizB: 'Sara R. López', articuloA: '🔪 Set de cuchillos', articuloB: '👕 Uniforme talla S', sede: 'Sede Sur', pasoActual: 5, estado: 'Completado', actualizado: 'Hace 3 días', evidencia: true },
  { id: 'tp4', aprendizA: 'Laura Camila Herrera', aprendizB: 'Diego Valencia Ruiz', articuloA: '🧮 Calculadora', articuloB: '🔧 Kit de llaves', sede: 'Sede Sur', pasoActual: 3, estado: 'Cancelado', actualizado: 'Hace 2 días', evidencia: false, incidencia: 'La contraparte no asistió al punto de encuentro. Hay una PQR radicada (#PQR-2026-0044).' },
  { id: 'tp5', aprendizA: 'Nikol C. Pardo', aprendizB: 'Andrés M. Torres', articuloA: '📘 Libro de contabilidad', articuloB: '⌨️ Teclado', sede: 'Sede Kennedy', pasoActual: 3, estado: 'En curso', actualizado: 'Hace 9 días', evidencia: false, incidencia: 'Sin actividad hace más de una semana. Conviene hacer seguimiento.' },
  { id: 'tp6', aprendizA: 'Sara R. López', aprendizB: 'María V. Ospina', articuloA: '🎒 Maletín', articuloB: '📚 Libros de cocina', sede: 'Sede Centro', pasoActual: 1, estado: 'Esperando respuesta', actualizado: 'Hace 4 horas', evidencia: false }
];

/* ----------------------------------------------------------------------------
   Bitácora de auditoría inicial
   ---------------------------------------------------------------------------- */
export const AUDITORIA_MOCK: EventoAuditoria[] = [
  { id: 'a1', fecha: '18 nov. 2026, 4:12 p. m.', actor: 'Sara R. López', rolActor: 'aprendiz', tipo: 'pqr', accion: 'PQR radicada', detalle: '#PQR-2026-0046 · Reclamo: "Mi publicación fue pausada sin explicación".' },
  { id: 'a2', fecha: '17 nov. 2026, 11:30 a. m.', actor: 'Sara R. López', rolActor: 'aprendiz', tipo: 'donacion', accion: 'Donación solicitada', detalle: 'Solicitud sobre "Kit de útiles escolares" · prioridad alta.' },
  { id: 'a3', fecha: '16 nov. 2026, 3:05 p. m.', actor: 'Administrador RAS', rolActor: 'administrador', tipo: 'publicacion', accion: 'Publicación rechazada', detalle: '"Calculadoras científicas usadas": falta describir el estado y adjuntar fotografías.' },
  { id: 'a4', fecha: '14 nov. 2026, 9:40 a. m.', actor: 'Laura Camila Herrera', rolActor: 'aprendiz', tipo: 'donacion', accion: 'Donación solicitada', detalle: 'Solicitud sobre "Kit de útiles escolares".' },
  { id: 'a5', fecha: '12 nov. 2026, 2:18 p. m.', actor: 'Administrador RAS', rolActor: 'administrador', tipo: 'usuario', accion: 'Cuenta suspendida', detalle: 'Diego Valencia Ruiz · reportes de inasistencia a puntos de encuentro.' },
  { id: 'a6', fecha: '10 nov. 2026, 9:05 a. m.', actor: 'Fundación Manos Solidarias', rolActor: 'donante', tipo: 'donacion', accion: 'Entrega registrada', detalle: '"Kit de útiles escolares" entregado a Nikol C. Pardo.' },
  { id: 'a7', fecha: '5 nov. 2026, 10:20 a. m.', actor: 'Administrador RAS', rolActor: 'administrador', tipo: 'publicacion', accion: 'Publicación aprobada', detalle: '"Computadores portátiles reacondicionados" ya es visible para los aprendices.' },
  { id: 'a8', fecha: '3 nov. 2026, 8:00 a. m.', actor: 'Sistema', rolActor: 'sistema', tipo: 'sistema', accion: 'Respaldo automático', detalle: 'Respaldo diario de la base de datos completado.' }
];

/* ----------------------------------------------------------------------------
   Conversaciones de otros usuarios (bandeja del donante)
   ---------------------------------------------------------------------------- */
export const CONVERSACIONES_ROLES_MOCK: Conversacion[] = [
  {
    id: 'convd1', duenoId: 'u-dn', contactoId: 'u-lc',
    contactoNombre: 'Laura Camila Herrera', contactoIniciales: 'LC', contactoColor: '#2f9d5b',
    contactoPrograma: 'Análisis y Desarrollo de Software', contactoSede: 'Sede Kennedy', enLinea: true, ultimaConexion: 'En línea',
    ultimoMensaje: 'Perfecto, el viernes a las 10 en Bienestar. ¡Gracias!', hora: '9:12 am', etiquetaArticulo: 'Kit de útiles escolares', noLeidos: 1,
    intercambioArticulo: 'Donación: Kit de útiles escolares', intercambioEstado: 'Aprobada',
    mensajes: [
      { id: 'md1', texto: 'Hola, vi el kit de útiles y lo necesito para el trimestre. ¿Sigue disponible?', hora: 'Ayer 4:02 pm', propio: false },
      { id: 'md2', texto: 'Hola Laura, sí. Te lo puedo entregar en Bienestar al aprendiz, ¿el viernes a las 10?', hora: 'Ayer 4:30 pm', propio: true },
      { id: 'md3', texto: 'Perfecto, el viernes a las 10 en Bienestar. ¡Gracias!', hora: '9:12 am', propio: false }
    ]
  },
  {
    id: 'convd2', duenoId: 'u-dn', contactoId: 'u-sr',
    contactoNombre: 'Sara R. López', contactoIniciales: 'SR', contactoColor: '#c4b5fd',
    contactoPrograma: 'Multimedia', contactoSede: 'Sede Centro', enLinea: false, ultimaConexion: 'Última vez ayer',
    ultimoMensaje: 'Vivo lejos de la sede y no alcanzo a comprar el material este trimestre.', hora: 'Ayer', etiquetaArticulo: 'Kit de útiles escolares', noLeidos: 1,
    intercambioArticulo: 'Donación: Kit de útiles escolares', intercambioEstado: 'Solicitada',
    mensajes: [
      { id: 'md4', texto: 'Vivo lejos de la sede y no alcanzo a comprar el material este trimestre.', hora: 'Ayer 11:30 am', propio: false }
    ]
  }
];
