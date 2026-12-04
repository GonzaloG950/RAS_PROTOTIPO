import { Link } from 'react-router-dom';
import { StatCard } from '../../components/shared/StatCard';
import { Badge } from '../../components/shared/Badge';
import { Avatar } from '../../components/shared/Avatar';
import { useAuth } from '../../context/AuthContext';
import { usePublicaciones } from '../../context/PublicacionesContext';
import { useTrueques } from '../../context/TruequesContext';
import { primerNombre } from '../../utils/fechas';
import './Inicio.css';

const PASOS = [
  { numero: 1, icono: '🎁', titulo: 'Pide una donación', texto: 'Los donantes publican útiles, equipos y uniformes pensando en ti. Cuéntales para qué lo necesitas.' },
  { numero: 2, icono: '📦', titulo: 'Publica o busca', texto: 'Publica lo que ya no uses o busca lo que necesitas entre los artículos de tu comunidad.' },
  { numero: 3, icono: '🤝', titulo: 'Propón un trueque', texto: 'Envía una propuesta, negocia por chat y coordina el punto de encuentro en tu sede.' },
  { numero: 4, icono: '⭐', titulo: 'Califica y listo', texto: 'Sube la evidencia del intercambio, califica al otro aprendiz y disfruta lo que obtuviste.' }
];

/** Inicio del aprendiz: prioriza las donaciones y resume su actividad. */
export function Inicio() {
  const { usuario } = useAuth();
  const { publicacionesRecientes, donacionesDisponibles, misSolicitudes, stats } = usePublicaciones();
  const { stats: truequesStats } = useTrueques();

  const sinDonaciones = (usuario?.donacionesRecibidas ?? 0) === 0;
  const solicitudesActivas = misSolicitudes.filter((s) => s.solicitud.estado === 'Pendiente' || s.solicitud.estado === 'Aprobada');
  const publicaciones = publicacionesRecientes.filter((p) => p.autorRol !== 'donante').slice(0, 6);

  return (
    <div className="container-page">
      <section className="banner-bienvenida">
        <div className="banner-texto">
          <h1>
            Hola, {usuario ? primerNombre(usuario.nombre) : 'aprendiz'} 👋
            <br />
            Qué bueno verte en RAS
          </h1>
          <p>
            Esta red existe para apoyarte durante tu formación. Pide donaciones, intercambia uniformes, útiles y materiales
            con tu comunidad.
          </p>
        </div>
        <div className="banner-ilustracion" aria-hidden="true">
          <svg viewBox="0 0 220 180" xmlns="http://www.w3.org/2000/svg">
            <circle cx="60" cy="46" r="24" fill="#ffe3c4" />
            <path d="M36 96c4-20 20-30 24-30s20 10 24 30v20H36z" fill="#3b6ea5" />
            <circle cx="160" cy="50" r="24" fill="#ffcf9e" />
            <path d="M136 100c4-20 20-30 24-30s20 10 24 30v20h-48z" fill="#2f9d5b" />
            <rect x="86" y="86" width="48" height="40" rx="4" fill="#c98a4b" />
            <rect x="86" y="86" width="48" height="10" fill="#a86f38" />
            <line x1="110" y1="86" x2="110" y2="126" stroke="#a86f38" strokeWidth="3" />
          </svg>
        </div>
      </section>

      <section className="stats-grid">
        <StatCard icono="🎁" valor={donacionesDisponibles.length} etiqueta="Donaciones disponibles" className="card" />
        <StatCard icono="📨" valor={solicitudesActivas.length} etiqueta="Solicitudes activas" className="card" />
        <StatCard icono="🔄" valor={truequesStats.enCurso + truequesStats.negociando} etiqueta="Trueques en proceso" className="card" />
        <StatCard icono="📋" valor={stats.activas} etiqueta="Mis publicaciones activas" className="card" />
      </section>

      <section>
        <div className="rx-head" style={{ marginBottom: 12 }}>
          <div>
            <h2>🎁 Donaciones para ti</h2>
            <p className="text-muted subtitulo" style={{ marginBottom: 0 }}>
              Los donantes publican pensando primero en los aprendices
            </p>
          </div>
          <Link to="/donaciones" className="btn btn-outline btn-sm">
            Ver todas
          </Link>
        </div>

        {sinDonaciones && (
          <div className="rx-alerta rx-alerta-info">
            <span>⭐</span>
            <span>
              Aún no has recibido ninguna donación, así que <strong>tus solicitudes tienen prioridad alta</strong> frente a
              las de otros aprendices.
            </span>
          </div>
        )}

        {donacionesDisponibles.length === 0 ? (
          <div className="card rx-vacio">
            <strong>Por ahora no hay donaciones disponibles</strong>
            Te avisaremos cuando un donante publique una nueva.
          </div>
        ) : (
          <div className="rx-grid-cards">
            {donacionesDisponibles.slice(0, 3).map((pub) => (
              <article className="card rx-card" key={pub.id}>
                <div className="rx-card-img" style={{ background: pub.colorFondo }}>
                  {pub.icono}
                </div>
                <div className="rx-card-body">
                  <h3>{pub.titulo}</h3>
                  <div className="rx-card-meta">
                    <Badge estado="Donación" />
                    <span>{pub.sede}</span>
                    <span className="rx-unidades">{pub.cantidad} disp.</span>
                  </div>
                  <div className="rx-card-pie">
                    <span className="rx-autor">
                      <Avatar iniciales={pub.autorIniciales} color={pub.autorColor} tamano={22} />
                      <span>{pub.autorNombre}</span>
                    </span>
                    <Link to={`/donaciones?id=${pub.id}`} className="btn btn-primary btn-sm">
                      Solicitar
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {misSolicitudes.length > 0 && (
        <section>
          <h2>Mis solicitudes de donación</h2>
          <p className="text-muted subtitulo">Así va el estado de lo que has pedido</p>
          <div className="rx-lista">
            {misSolicitudes.slice(0, 3).map(({ publicacion, solicitud }) => (
              <div className="card rx-fila" key={solicitud.id}>
                <Avatar iniciales="🎁" color={publicacion.colorFondo} tamano={40} />
                <div className="rx-fila-main">
                  <h4>{publicacion.titulo}</h4>
                  <div className="rx-fila-meta">
                    <span>{publicacion.autorNombre}</span>
                    <span>· Solicitada {solicitud.fecha}</span>
                  </div>
                </div>
                <Badge estado={solicitud.estado} />
              </div>
            ))}
          </div>
          <Link to="/donaciones?tab=solicitudes" className="link-ver" style={{ display: 'inline-block', marginTop: 10 }}>
            Ver todas mis solicitudes →
          </Link>
        </section>
      )}

      <section>
        <h2>Publicaciones recientes</h2>
        <p className="text-muted subtitulo">Artículos para intercambiar disponibles en tu comunidad</p>

        <div className="grid-publicaciones">
          {publicaciones.map((pub) => (
            <article className="card pub-card" key={pub.id}>
              <div className="pub-imagen" style={{ background: pub.colorFondo }}>
                {pub.icono}
              </div>
              <div className="pub-body">
                <h3>{pub.titulo}</h3>
                <div className="pub-meta">
                  <Badge estado={pub.tipo} />
                  <span className="text-soft">{pub.sede}</span>
                </div>
                <div className="pub-footer">
                  <span className="autor">
                    <span className="avatar-mini" style={{ background: pub.autorColor }}>
                      {pub.autorIniciales}
                    </span>
                    {pub.autorNombre}
                  </span>
                  <Link to="/explorar" className="link-ver">
                    Ver
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2>¿Cómo funciona RAS?</h2>
        <p className="text-muted subtitulo">Cuatro pasos para empezar</p>

        <div className="grid-pasos">
          {PASOS.map((paso) => (
            <div className="card paso-card" key={paso.numero}>
              <span className="paso-numero">{paso.numero}</span>
              <span className="paso-icono">{paso.icono}</span>
              <h4>{paso.titulo}</h4>
              <p className="text-muted">{paso.texto}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
