import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Badge } from '../../components/shared/Badge';
import { Avatar } from '../../components/shared/Avatar';
import { Modal } from '../../components/shared/Modal';
import { useAuth } from '../../context/AuthContext';
import { usePublicaciones } from '../../context/PublicacionesContext';
import { useAviso } from '../../hooks/useAviso';
import { useContactarDonante } from '../../hooks/useContactarDonante';
import { useFavoritos } from '../../context/FavoritosContext';
import { useReportes } from '../../context/ReportesContext';
import { ImagenPublicacion } from '../../components/shared/ImagenPublicacion';
import type { Publicacion } from '../../types/publicacion';

const CATEGORIAS = ['Todas', 'Uniformes', 'Libros', 'Equipos', 'Ropa', 'Herramientas', 'Material'];
const MIN_MOTIVO = 15;

/** Catálogo de donaciones de donantes, pensado para el aprendiz. */
export function Donaciones() {
  const { usuario } = useAuth();
  const { donacionesDisponibles, misSolicitudes } = usePublicaciones();
  const contactar = useContactarDonante();
  const { esFavorito, alternar } = useFavoritos();
  const { reportar } = useReportes();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { aviso, mostrar } = useAviso();

  const tab = params.get('tab') === 'solicitudes' ? 'solicitudes' : 'disponibles';
  const idParam = params.get('id');

  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('Todas');
  const [seleccion, setSeleccion] = useState<Publicacion | null>(null);
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');

  const sinDonaciones = (usuario?.donacionesRecibidas ?? 0) === 0;

  const abrir = (pub: Publicacion): void => {
    setSeleccion(pub);
    setMotivo('');
    setError('');
  };

  // Permite llegar desde el inicio o una notificación con la donación ya abierta.
  useEffect(() => {
    if (!idParam) return;
    const pub = donacionesDisponibles.find((p) => p.id === idParam);
    if (pub) {
      setSeleccion(pub);
      setMotivo('');
      setError('');
    }
    setParams(
      (prev) => {
        const siguiente = new URLSearchParams(prev);
        siguiente.delete('id');
        return siguiente;
      },
      { replace: true }
    );
  }, [idParam, donacionesDisponibles, setParams]);

  const cambiarTab = (nueva: 'disponibles' | 'solicitudes'): void => {
    setParams(nueva === 'solicitudes' ? { tab: 'solicitudes' } : {}, { replace: true });
  };

  const resultados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return donacionesDisponibles.filter(
      (p) =>
        (!texto || p.titulo.toLowerCase().includes(texto) || p.descripcion.toLowerCase().includes(texto)) &&
        (categoria === 'Todas' || p.categoria === categoria)
    );
  }, [donacionesDisponibles, busqueda, categoria]);

  const solicitudActiva = (pubId: string) =>
    misSolicitudes.find(
      (s) => s.publicacion.id === pubId && (s.solicitud.estado === 'Pendiente' || s.solicitud.estado === 'Aprobada')
    );

  const enviar = (): void => {
    if (!seleccion) return;
    if (motivo.trim().length < MIN_MOTIVO) {
      setError(`Cuéntale al donante para qué lo necesitas (mínimo ${MIN_MOTIVO} caracteres).`);
      return;
    }
    const resultado = contactar(seleccion, motivo.trim());
    if (!resultado.ok) {
      setError(resultado.error ?? 'No se pudo enviar la solicitud.');
      return;
    }
    setSeleccion(null);
    mostrar('¡Listo! Se abrió un chat con el donante en Mensajes para coordinar la entrega.');
    cambiarTab('solicitudes');
  };

  const pendientes = misSolicitudes.filter((s) => s.solicitud.estado === 'Pendiente').length;

  return (
    <div className="container-page">
      <div className="rx-head">
        <div>
          <h1>Donaciones</h1>
          <p className="text-muted">Útiles, equipos y uniformes que donantes quieren entregar a aprendices como tú</p>
        </div>
      </div>

      <div className="rx-alerta rx-alerta-info">
        <span>⭐</span>
        <span>
          {sinDonaciones ? (
            <>
              Aún no has recibido ninguna donación: <strong>tus solicitudes tienen prioridad alta</strong>. Los donantes
              atienden primero a quienes menos han recibido.
            </>
          ) : (
            <>
              Estas donaciones son solo para aprendices. Los donantes atienden primero a quienes menos han recibido, pero
              puedes solicitar las que necesites.
            </>
          )}
        </span>
      </div>

      <div className="rx-tabs">
        <button type="button" className={'rx-tab' + (tab === 'disponibles' ? ' activo' : '')} onClick={() => cambiarTab('disponibles')}>
          Disponibles <span className="rx-tab-n">{donacionesDisponibles.length}</span>
        </button>
        <button type="button" className={'rx-tab' + (tab === 'solicitudes' ? ' activo' : '')} onClick={() => cambiarTab('solicitudes')}>
          Mis solicitudes <span className="rx-tab-n">{misSolicitudes.length}</span>
          {pendientes > 0 && <span className="rx-tab-n alerta">{pendientes} en espera</span>}
        </button>
      </div>

      {tab === 'disponibles' && (
        <>
          <div className="card rx-toolbar">
            <div className="form-field rx-buscar">
              <label htmlFor="busquedaDon">Buscar donación</label>
              <input id="busquedaDon" type="text" placeholder="Ej: cuadernos, portátil, uniforme..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            </div>
            <div className="form-field">
              <label htmlFor="catDon">Categoría</label>
              <select id="catDon" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                {CATEGORIAS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {resultados.length === 0 ? (
            <div className="card rx-vacio">
              <strong>No encontramos donaciones con esos filtros</strong>
              Prueba con otra categoría o vuelve más tarde: los donantes publican nuevas con frecuencia.
            </div>
          ) : (
            <div className="rx-grid-cards">
              {resultados.map((pub) => {
                const activa = solicitudActiva(pub.id);
                return (
                  <article className="card rx-card" key={pub.id}>
                    <div className="rx-card-img" style={{ background: pub.colorFondo, padding: 0, height: 120 }}>
                      <ImagenPublicacion publicacion={pub} alto={120} />
                      <span className="rx-card-etiqueta">
                        <span className="rx-unidades">{pub.cantidad} disponibles</span>
                      </span>
                      <button
                        type="button"
                        className="rx-fav"
                        aria-label={esFavorito(pub.id) ? 'Quitar de favoritos' : 'Agregar a favoritos'}
                        aria-pressed={esFavorito(pub.id)}
                        onClick={() => alternar(pub.id)}
                      >
                        {esFavorito(pub.id) ? '❤️' : '🤍'}
                      </button>
                    </div>
                    <div className="rx-card-body">
                      <h3>{pub.titulo}</h3>
                      <p className="text-muted" style={{ fontSize: 12.5, lineHeight: 1.5 }}>
                        {pub.descripcion}
                      </p>
                      <div className="rx-card-meta">
                        <span>📍 {pub.sede}</span>
                        {pub.condicion && <span>· {pub.condicion}</span>}
                      </div>
                      <div className="rx-card-pie">
                        <span className="rx-autor">
                          <Avatar iniciales={pub.autorIniciales} color={pub.autorColor} tamano={22} />
                          <span>{pub.autorNombre}</span>
                        </span>
                        {activa ? (
                          <Badge estado={activa.solicitud.estado === 'Aprobada' ? 'Aprobada' : 'Pendiente'} />
                        ) : (
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => abrir(pub)}>
                            Solicitar
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === 'solicitudes' && (
        <>
          {misSolicitudes.length === 0 ? (
            <div className="card rx-vacio">
              <strong>Todavía no has pedido ninguna donación</strong>
              Explora las disponibles y cuéntale al donante para qué la necesitas.
              <div style={{ marginTop: 14 }}>
                <button type="button" className="btn btn-primary" onClick={() => cambiarTab('disponibles')}>
                  Ver donaciones disponibles
                </button>
              </div>
            </div>
          ) : (
            <div className="rx-lista">
              {misSolicitudes.map(({ publicacion, solicitud }) => (
                <div className="card rx-fila" key={solicitud.id}>
                  <div
                    className="rx-avatar"
                    style={{ background: publicacion.colorFondo, width: 44, height: 44, fontSize: 22 }}
                  >
                    {publicacion.icono}
                  </div>
                  <div className="rx-fila-main">
                    <div className="flex items-center justify-between gap-2" style={{ flexWrap: 'wrap' }}>
                      <h3>{publicacion.titulo}</h3>
                      <Badge estado={solicitud.estado} conPunto />
                    </div>
                    <div className="rx-fila-meta">
                      <span>{publicacion.autorNombre}</span>
                      <span>· Solicitada {solicitud.fecha}</span>
                      <Badge estado={solicitud.prioridad === 'Alta' ? 'Prioridad alta' : 'Prioridad normal'} />
                    </div>
                    <p className="rx-cita rx-cita-motivo">Tu motivo: {solicitud.motivo}</p>

                    {solicitud.estado === 'Pendiente' && (
                      <p className="text-muted" style={{ fontSize: 13, marginTop: 10 }}>
                        ⏳ Esperando la respuesta del donante.
                      </p>
                    )}
                    {(solicitud.estado === 'Pendiente' || solicitud.estado === 'Aprobada') && (
                      <div className="rx-fila-acciones">
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => navigate('/mensajes')}>
                          💬 Ir al chat con el donante
                        </button>
                      </div>
                    )}
                    {solicitud.estado === 'Aprobada' && (
                      <div className="rx-alerta rx-alerta-info" style={{ marginTop: 10, marginBottom: 0 }}>
                        <span>📍</span>
                        <span>
                          <strong>¡Aprobada!</strong> Recógela en <strong>{solicitud.puntoEntrega}</strong> el{' '}
                          <strong>{solicitud.fechaEntrega}</strong>. Lleva tu carné de aprendiz.
                        </span>
                      </div>
                    )}
                    {solicitud.estado === 'Entregada' && (
                      <p className="text-muted" style={{ fontSize: 13, marginTop: 10 }}>
                        ✅ Entregada el {solicitud.fechaEntregaReal}.
                      </p>
                    )}
                    {solicitud.estado === 'Rechazada' && (
                      <p className="rx-cita rx-cita-rechazo">
                        No fue aprobada: {solicitud.motivoRechazo ?? 'el donante no dio un motivo.'}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {seleccion && (
        <Modal titulo="Contactar al donante" icono="🎁" ancho={500} onCerrar={() => setSeleccion(null)}>
          <div className="rx-fila" style={{ padding: 0, marginBottom: 14 }}>
            <div className="rx-avatar" style={{ background: seleccion.colorFondo, width: 48, height: 48, fontSize: 24 }}>
              {seleccion.icono}
            </div>
            <div className="rx-fila-main">
              <h3>{seleccion.titulo}</h3>
              <div className="rx-fila-meta">
                <span>Dona: {seleccion.autorNombre}</span>
                <span>· {seleccion.sede}</span>
                {seleccion.condicion && <span>· {seleccion.condicion}</span>}
              </div>
            </div>
          </div>

          <div className="rx-alerta rx-alerta-info">
            <span>{sinDonaciones ? '⭐' : 'ℹ️'}</span>
            <span>
              Tu solicitud tendrá <strong>prioridad {sinDonaciones ? 'alta' : 'normal'}</strong>.{' '}
              {sinDonaciones ? 'Aún no has recibido donaciones.' : 'Ya has recibido donaciones antes.'}
            </span>
          </div>

          {error && <div className="rx-alerta rx-alerta-danger">{error}</div>}

          <div className="form-field">
            <label htmlFor="motivoDon">Tu mensaje al donante: ¿para qué la necesitas?</label>
            <textarea
              id="motivoDon"
              rows={4}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Cuéntale al donante tu situación y cómo te ayudará en tu formación."
            />
            <span className="form-hint">
              Mínimo {MIN_MOTIVO} caracteres. Se abrirá un chat con el donante para coordinar la entrega; él verá tu programa y tu sede.
            </span>
          </div>

          <div className="rx-acciones">
            <button type="button" className="btn btn-outline" onClick={() => setSeleccion(null)}>
              Cancelar
            </button>
            <button type="button" className="btn btn-primary" onClick={enviar}>
              Enviar mensaje y solicitar
            </button>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ marginTop: 10 }}
            onClick={() => {
              reportar({ tipo: 'Publicación', objetivoId: seleccion.id, objetivoNombre: seleccion.titulo, motivo: 'Contenido inapropiado o engañoso', descripcion: '' });
              setSeleccion(null);
              mostrar('Reporte enviado al administrador.');
            }}
          >
            🚩 Reportar esta publicación
          </button>
        </Modal>
      )}

      {aviso && <div className="rx-toast">{aviso}</div>}
    </div>
  );
}
