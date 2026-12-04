import { Link } from 'react-router-dom';
import { StatCard } from '../../components/shared/StatCard';
import { Badge } from '../../components/shared/Badge';
import { Avatar } from '../../components/shared/Avatar';
import { useAuth } from '../../context/AuthContext';
import { usePublicaciones } from '../../context/PublicacionesContext';
import { primerNombre } from '../../utils/fechas';

/** Inicio del donante: qué necesita su atención y qué impacto ha tenido. */
export function PanelDonante() {
  const { usuario } = useAuth();
  const { misPublicaciones, solicitudesRecibidas } = usePublicaciones();

  const donaciones = misPublicaciones.filter((p) => p.tipo === 'Donación');
  const unidadesDisponibles = donaciones
    .filter((p) => p.estado === 'Activa' && p.revision === 'Aprobada')
    .reduce((acc, p) => acc + (p.cantidad ?? 0), 0);
  const entregadas = solicitudesRecibidas.filter((s) => s.solicitud.estado === 'Entregada');
  const beneficiados = new Set(entregadas.map((s) => s.solicitud.aprendizId)).size;
  const porAtender = solicitudesRecibidas
    .filter((s) => s.solicitud.estado === 'Pendiente')
    .sort((a, b) => Number(b.solicitud.prioridad === 'Alta') - Number(a.solicitud.prioridad === 'Alta'));
  const porRevisar = donaciones.filter((p) => p.revision === 'Pendiente').length;
  const rechazadas = donaciones.filter((p) => p.revision === 'Rechazada');

  return (
    <div className="container-page">
      <section className="rx-banner rx-banner-donante">
        <div>
          <h1>Gracias, {usuario ? primerNombre(usuario.nombre) : 'donante'} 🎁</h1>
          <p>
            Cada donación que publicas llega directamente a un aprendiz SENA. En RAS los aprendices son la prioridad, por eso
            solo ellos pueden solicitar tus donaciones.
          </p>
        </div>
        <div className="rx-banner-acciones">
          <Link to="/mis-donaciones?nueva=1" className="btn btn-blanco">
            ➕ Nueva donación
          </Link>
          <Link to="/mis-donaciones?tab=solicitudes" className="btn btn-outline">
            Ver solicitudes
          </Link>
        </div>
      </section>

      <section className="stats-grid">
        <StatCard icono="🎁" valor={donaciones.length} etiqueta="Donaciones publicadas" className="card" />
        <StatCard icono="📦" valor={unidadesDisponibles} etiqueta="Unidades disponibles" className="card" />
        <StatCard icono="📨" valor={porAtender.length} etiqueta="Solicitudes por atender" className="card" />
        <StatCard icono="🎓" valor={beneficiados} etiqueta="Aprendices beneficiados" className="card" />
      </section>

      {rechazadas.length > 0 && (
        <div className="rx-alerta rx-alerta-warn">
          <span>⚠️</span>
          <span>
            El administrador rechazó {rechazadas.length === 1 ? 'una de tus donaciones' : `${rechazadas.length} de tus donaciones`}.{' '}
            <Link to="/mis-donaciones" style={{ fontWeight: 700, textDecoration: 'underline' }}>
              Revisa el motivo
            </Link>{' '}
            y vuelve a publicarla.
          </span>
        </div>
      )}

      <div className="rx-dos-col">
        <section className="card rx-panel">
          <h3>📨 Solicitudes por atender</h3>
          {porAtender.length === 0 ? (
            <p className="text-muted" style={{ fontSize: 13.5 }}>
              No tienes solicitudes pendientes. ¡Todo al día!
            </p>
          ) : (
            porAtender.slice(0, 4).map(({ publicacion, solicitud }) => (
              <div className="rx-cola" key={solicitud.id}>
                <Avatar iniciales={solicitud.iniciales} color={solicitud.color} tamano={36} />
                <div className="rx-cola-info">
                  <strong>{solicitud.nombre}</strong>
                  <span>
                    {publicacion.titulo} · {solicitud.sede}
                  </span>
                </div>
                <Badge estado={solicitud.prioridad === 'Alta' ? 'Prioridad alta' : 'Prioridad normal'} />
              </div>
            ))
          )}
          {porAtender.length > 0 && (
            <Link to="/mis-donaciones?tab=solicitudes" className="link-ver" style={{ display: 'inline-block', marginTop: 12 }}>
              Atender solicitudes →
            </Link>
          )}
        </section>

        <section className="card rx-panel">
          <h3>📋 Estado de tus donaciones</h3>
          {donaciones.length === 0 ? (
            <p className="text-muted" style={{ fontSize: 13.5 }}>
              Aún no has publicado donaciones.
            </p>
          ) : (
            donaciones.slice(0, 5).map((p) => (
              <div className="rx-cola" key={p.id}>
                <div className="rx-avatar" style={{ background: p.colorFondo, width: 36, height: 36, fontSize: 18 }}>
                  {p.icono}
                </div>
                <div className="rx-cola-info">
                  <strong>{p.titulo}</strong>
                  <span>
                    {p.cantidad}/{p.cantidadTotal} disponibles
                  </span>
                </div>
                <Badge estado={p.revision} />
              </div>
            ))
          )}
          {porRevisar > 0 && (
            <p className="text-muted" style={{ fontSize: 12.5, marginTop: 12 }}>
              {porRevisar} en revisión del administrador. Se publican cuando las apruebe.
            </p>
          )}
        </section>
      </div>

      <section className="card rx-panel" style={{ marginTop: 20 }}>
        <h3>💚 Tu impacto</h3>
        <p className="text-muted" style={{ fontSize: 14, lineHeight: 1.6 }}>
          Has entregado <strong>{entregadas.length}</strong> {entregadas.length === 1 ? 'donación' : 'donaciones'} a{' '}
          <strong>{beneficiados}</strong> {beneficiados === 1 ? 'aprendiz' : 'aprendices'}. Las solicitudes de quienes aún no
          han recibido ninguna donación aparecen marcadas con prioridad alta para que puedas atenderlas primero.
        </p>
      </section>
    </div>
  );
}
