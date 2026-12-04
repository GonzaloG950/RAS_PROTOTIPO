import { Link } from 'react-router-dom';
import { StatCard } from '../../components/shared/StatCard';
import { useAuth } from '../../context/AuthContext';
import { useUsuarios } from '../../context/UsuariosContext';
import { usePublicaciones } from '../../context/PublicacionesContext';
import { usePqr } from '../../context/PqrContext';
import { useAuditoria } from '../../context/AuditoriaContext';
import { useReportes } from '../../context/ReportesContext';
import { TRUEQUES_PLATAFORMA_MOCK } from '../../data/mockRoles';
import { primerNombre } from '../../utils/fechas';
import { ICONO_EVENTO } from './utilsAdmin';

interface Cola {
  n: number;
  titulo: string;
  detalle: string;
  ruta: string;
  critica?: boolean;
}

/** Panel del administrador: qué requiere su atención y qué está pasando en la plataforma. */
export function PanelAdmin() {
  const { usuario } = useAuth();
  const { usuarios } = useUsuarios();
  const { todas } = usePublicaciones();
  const { todas: pqrs } = usePqr();
  const { eventos } = useAuditoria();
  const { pendientes: reportesPendientes } = useReportes();

  const aprendices = usuarios.filter((u) => u.rol === 'aprendiz').length;
  const donantes = usuarios.filter((u) => u.rol === 'donante').length;
  const admins = usuarios.filter((u) => u.rol === 'administrador').length;
  const suspendidos = usuarios.filter((u) => u.estadoCuenta === 'Suspendido').length;

  const visibles = todas.filter((p) => p.revision === 'Aprobada' && p.estado === 'Activa').length;
  const entregadas = todas.flatMap((p) => p.solicitudes ?? []).filter((s) => s.estado === 'Entregada').length;

  const pendientesRevision = todas.filter((p) => p.revision === 'Pendiente').length;
  const rolesPorResolver = usuarios.filter((u) => u.rolSolicitado).length;
  const verificacionesPendientes = usuarios.filter((u) => u.verificacion === 'Pendiente').length;
  const etapasPendientes = usuarios.filter((u) => u.rol === 'aprendiz' && !!u.etapaFormativa && u.etapaValidada === false).length;
  const pqrPorResolver = pqrs.filter((p) => p.estado !== 'Resuelta').length;
  const incidencias = TRUEQUES_PLATAFORMA_MOCK.filter((t) => t.incidencia).length;

  const colas: Cola[] = [
    { n: pendientesRevision, titulo: 'Publicaciones por revisar', detalle: 'Nada es visible para la comunidad hasta que lo apruebes.', ruta: '/admin/publicaciones', critica: pendientesRevision > 0 },
    { n: rolesPorResolver, titulo: 'Solicitudes de rol', detalle: 'Personas que pidieron ser donantes al registrarse.', ruta: '/admin/usuarios', critica: rolesPorResolver > 0 },
    { n: verificacionesPendientes, titulo: 'Identidades por verificar', detalle: 'Aprendices que no usaron correo institucional.', ruta: '/admin/usuarios', critica: verificacionesPendientes > 0 },
    { n: etapasPendientes, titulo: 'Etapas formativas por validar', detalle: 'Etapa y ficha diligenciadas por aprendices.', ruta: '/admin/usuarios', critica: etapasPendientes > 0 },
    { n: pqrPorResolver, titulo: 'PQR sin resolver', detalle: 'Peticiones, quejas y reclamos abiertos.', ruta: '/admin/pqr', critica: pqrPorResolver > 0 },
    { n: reportesPendientes, titulo: 'Reportes por revisar', detalle: 'Publicaciones o usuarios reportados por la comunidad.', ruta: '/admin/pqr?tab=reportes', critica: reportesPendientes > 0 },
    { n: incidencias, titulo: 'Trueques con incidencias', detalle: 'Inasistencias o intercambios sin actividad.', ruta: '/admin/seguimiento' }
  ];

  const total = Math.max(usuarios.length, 1);
  const segmentos = [
    { etiqueta: 'Aprendices', n: aprendices, color: '#1a6b3c' },
    { etiqueta: 'Donantes', n: donantes, color: '#d9a441' },
    { etiqueta: 'Administradores', n: admins, color: '#1f2937' }
  ];

  return (
    <div className="container-page">
      <section className="rx-banner rx-banner-admin">
        <div>
          <h1>Panel de administración</h1>
          <p>
            Hola, {usuario ? primerNombre(usuario.nombre) : 'administrador'}. Desde aquí asignas roles, revisas cada
            publicación y haces seguimiento de lo que ocurre en RAS.
          </p>
        </div>
        <div className="rx-banner-acciones">
          <Link to="/admin/publicaciones" className="btn btn-blanco">
            Revisar publicaciones
          </Link>
          <Link to="/admin/seguimiento" className="btn btn-outline">
            Ver seguimiento
          </Link>
        </div>
      </section>

      <section className="rx-kpis">
        <StatCard icono="👥" valor={usuarios.length} etiqueta="Usuarios registrados" className="card" />
        <StatCard icono="📋" valor={visibles} etiqueta="Publicaciones visibles" className="card" />
        <StatCard icono="🎁" valor={entregadas} etiqueta="Donaciones entregadas" className="card" />
        <StatCard icono="⏳" valor={pendientesRevision} etiqueta="Por revisar" className="card" />
      </section>

      <div className="rx-dos-col">
        <section className="card rx-panel">
          <h3>🔔 Requiere tu atención</h3>
          {colas.map((c) => (
            <div className="rx-cola" key={c.titulo}>
              <span className={'rx-cola-n' + (c.n === 0 ? ' cero' : c.critica ? ' alerta' : '')}>{c.n}</span>
              <div className="rx-cola-info">
                <strong>{c.titulo}</strong>
                <span>{c.detalle}</span>
              </div>
              <Link to={c.ruta} className="btn btn-outline btn-sm">
                Abrir
              </Link>
            </div>
          ))}
        </section>

        <section className="card rx-panel">
          <h3>🕒 Actividad reciente</h3>
          {eventos.slice(0, 6).map((e) => (
            <div className="rx-evento" key={e.id}>
              <span className="rx-evento-icono">{ICONO_EVENTO[e.tipo]}</span>
              <div>
                <strong>{e.accion}</strong>
                <p>{e.detalle}</p>
                <small>
                  {e.actor} · {e.fecha}
                </small>
              </div>
            </div>
          ))}
          <Link to="/admin/seguimiento" className="link-ver" style={{ display: 'inline-block', marginTop: 12 }}>
            Ver toda la bitácora →
          </Link>
        </section>
      </div>

      <section className="card rx-panel" style={{ marginTop: 20 }}>
        <h3>👥 Usuarios por rol</h3>
        <div className="rx-distribucion">
          {segmentos.map((s) => (
            <div key={s.etiqueta} style={{ width: `${(s.n / total) * 100}%`, background: s.color }} title={`${s.etiqueta}: ${s.n}`} />
          ))}
        </div>
        <div className="rx-leyenda">
          {segmentos.map((s) => (
            <span key={s.etiqueta}>
              <i style={{ background: s.color }} />
              {s.etiqueta}: <strong>{s.n}</strong>
            </span>
          ))}
          <span>
            <i style={{ background: '#ef4444' }} />
            Suspendidos: <strong>{suspendidos}</strong>
          </span>
        </div>
      </section>
    </div>
  );
}
