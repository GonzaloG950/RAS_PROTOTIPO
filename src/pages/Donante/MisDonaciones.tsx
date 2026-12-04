import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Badge } from '../../components/shared/Badge';
import { Avatar } from '../../components/shared/Avatar';
import { Modal } from '../../components/shared/Modal';
import { SubirFotos } from '../../components/shared/SubirFotos';
import { usePublicaciones, type SolicitudConPublicacion } from '../../context/PublicacionesContext';
import { useAviso } from '../../hooks/useAviso';

type Pestana = 'publicaciones' | 'solicitudes' | 'entregas';

const CATEGORIAS = ['Uniformes', 'Libros', 'Equipos', 'Ropa', 'Herramientas', 'Material'];
const CONDICIONES = ['Nuevo', 'Como nuevo', 'Buen estado', 'Usado'];
const SEDES = ['Sede Kennedy', 'Sede Norte', 'Sede Centro', 'Sede Sur'];
const PUNTOS_ENTREGA = [
  'Bienestar al aprendiz',
  'Recepción principal',
  'Biblioteca',
  'Otro (se coordina con el aprendiz)'
];

const FORM_VACIO = { titulo: '', descripcion: '', categoria: 'Material', cantidad: 1, condicion: 'Nuevo', sede: 'Sede Kennedy', fotos: [] as string[] };

/** Gestión del donante: sus donaciones, las solicitudes de los aprendices y las entregas. */
export function MisDonaciones() {
  const { limite, verificado, puedePublicar, misPublicaciones, solicitudesRecibidas, crearPublicacion, pausar, reactivar, aprobarSolicitud, rechazarSolicitud, marcarEntregada } =
    usePublicaciones();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { aviso, mostrar } = useAviso();

  const tabParam = params.get('tab');
  const tab: Pestana = tabParam === 'solicitudes' || tabParam === 'entregas' ? tabParam : 'publicaciones';

  const donaciones = misPublicaciones.filter((p) => p.tipo === 'Donación');
  const solicitudesPendientes = solicitudesRecibidas.filter((s) => s.solicitud.estado === 'Pendiente').length;
  const entregas = solicitudesRecibidas.filter((s) => s.solicitud.estado === 'Entregada');

  // Solicitudes: primero las pendientes y, dentro de ellas, las de prioridad alta.
  const solicitudesOrdenadas = useMemo(() => {
    const peso = (s: SolicitudConPublicacion): number =>
      (s.solicitud.estado === 'Pendiente' ? 100 : s.solicitud.estado === 'Aprobada' ? 50 : 0) +
      (s.solicitud.prioridad === 'Alta' ? 10 : 0);
    return [...solicitudesRecibidas]
      .filter((s) => s.solicitud.estado !== 'Entregada')
      .sort((a, b) => peso(b) - peso(a));
  }, [solicitudesRecibidas]);

  const cambiarTab = (nueva: Pestana): void => {
    setParams(nueva === 'publicaciones' ? {} : { tab: nueva }, { replace: true });
  };

  /* ---- Nueva donación ---- */
  const [modalNueva, setModalNueva] = useState(false);
  const [form, setForm] = useState(FORM_VACIO);
  const [errorForm, setErrorForm] = useState('');

  useEffect(() => {
    if (params.get('nueva') === '1') {
      if (puedePublicar) setModalNueva(true);
      else setAvisoLimite(true);
      setParams(
        (prev) => {
          const siguiente = new URLSearchParams(prev);
          siguiente.delete('nueva');
          return siguiente;
        },
        { replace: true }
      );
    }
  }, [params, setParams, puedePublicar]);

  const [avisoLimite, setAvisoLimite] = useState(false);

  const abrirNueva = (): void => {
    if (!puedePublicar) {
      setAvisoLimite(true);
      return;
    }
    setForm(FORM_VACIO);
    setErrorForm('');
    setModalNueva(true);
  };

  const publicar = (): void => {
    if (form.titulo.trim().length < 5 || form.descripcion.trim().length < 20) {
      setErrorForm('Escribe un título claro y una descripción de al menos 20 caracteres con el estado real de lo que donas.');
      return;
    }
    if (!Number.isFinite(form.cantidad) || form.cantidad < 1) {
      setErrorForm('La cantidad debe ser de al menos 1 unidad.');
      return;
    }
    crearPublicacion({ ...form, titulo: form.titulo.trim(), descripcion: form.descripcion.trim(), tipo: 'Donación' });
    setModalNueva(false);
    mostrar('Donación enviada. El administrador la revisará antes de publicarla.');
  };

  /* ---- Aprobar / rechazar ---- */
  const [aprobando, setAprobando] = useState<SolicitudConPublicacion | null>(null);
  const [punto, setPunto] = useState(PUNTOS_ENTREGA[0]);
  const [fechaEntrega, setFechaEntrega] = useState('');
  const [errorAprobar, setErrorAprobar] = useState('');

  const [rechazando, setRechazando] = useState<SolicitudConPublicacion | null>(null);
  const [motivoRechazo, setMotivoRechazo] = useState('');
  const [errorRechazo, setErrorRechazo] = useState('');

  const abrirAprobar = (s: SolicitudConPublicacion): void => {
    setAprobando(s);
    setPunto(PUNTOS_ENTREGA[0]);
    setFechaEntrega('');
    setErrorAprobar('');
  };

  const confirmarAprobar = (): void => {
    if (!aprobando) return;
    if (!fechaEntrega.trim()) {
      setErrorAprobar('Indica el día y la hora de entrega para que el aprendiz pueda recogerla.');
      return;
    }
    aprobarSolicitud(aprobando.publicacion.id, aprobando.solicitud.id, {
      punto: `${aprobando.publicacion.sede} — ${punto}`,
      fecha: fechaEntrega.trim()
    });
    setAprobando(null);
    mostrar(`Solicitud aprobada. ${aprobando.solicitud.nombre} recibirá los datos de entrega.`);
  };

  const confirmarRechazo = (): void => {
    if (!rechazando) return;
    if (motivoRechazo.trim().length < 10) {
      setErrorRechazo('Explica brevemente el motivo para que el aprendiz lo entienda.');
      return;
    }
    rechazarSolicitud(rechazando.publicacion.id, rechazando.solicitud.id, motivoRechazo.trim());
    setRechazando(null);
    setMotivoRechazo('');
    mostrar('Solicitud rechazada. El aprendiz fue notificado.');
  };

  return (
    <div className="container-page">
      <div className="rx-head">
        <div>
          <h1>Mis donaciones</h1>
          <p className="text-muted">Publica lo que quieres donar y atiende las solicitudes de los aprendices</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={abrirNueva}>
          ➕ Nueva donación
        </button>
      </div>

      <div className="rx-tabs">
        <button type="button" className={'rx-tab' + (tab === 'publicaciones' ? ' activo' : '')} onClick={() => cambiarTab('publicaciones')}>
          Publicadas <span className="rx-tab-n">{donaciones.length}</span>
        </button>
        <button type="button" className={'rx-tab' + (tab === 'solicitudes' ? ' activo' : '')} onClick={() => cambiarTab('solicitudes')}>
          Solicitudes {solicitudesPendientes > 0 && <span className="rx-tab-n alerta">{solicitudesPendientes} por atender</span>}
        </button>
        <button type="button" className={'rx-tab' + (tab === 'entregas' ? ' activo' : '')} onClick={() => cambiarTab('entregas')}>
          Entregas <span className="rx-tab-n">{entregas.length}</span>
        </button>
      </div>

      {/* ------------------------------------------------------------ Publicadas */}
      {tab === 'publicaciones' &&
        (donaciones.length === 0 ? (
          <div className="card rx-vacio">
            <strong>Aún no has publicado donaciones</strong>
            Publica tu primera donación: el administrador la revisa y luego los aprendices podrán solicitarla.
            <div style={{ marginTop: 14 }}>
              <button type="button" className="btn btn-primary" onClick={abrirNueva}>
                ➕ Nueva donación
              </button>
            </div>
          </div>
        ) : (
          <div className="rx-lista">
            {donaciones.map((p) => {
              const pendientes = (p.solicitudes ?? []).filter((s) => s.estado === 'Pendiente').length;
              return (
                <div className="card rx-fila" key={p.id}>
                  <div className="rx-avatar" style={{ background: p.colorFondo, width: 48, height: 48, fontSize: 24, overflow: 'hidden' }}>
                    {p.fotos?.[0] ? <img src={p.fotos[0]} alt={p.titulo} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : p.icono}
                  </div>
                  <div className="rx-fila-main">
                    <div className="flex items-center justify-between gap-2" style={{ flexWrap: 'wrap' }}>
                      <h3>{p.titulo}</h3>
                      <div className="flex gap-2">
                        <Badge estado={p.revision} conPunto />
                        {p.revision === 'Aprobada' && <Badge estado={p.estado} />}
                      </div>
                    </div>
                    <div className="rx-fila-meta">
                      <span>{p.categoria}</span>
                      <span>· 📍 {p.sede}</span>
                      <span>· {p.condicion}</span>
                      <span>
                        · <strong>{p.cantidad}</strong> de {p.cantidadTotal} unidades disponibles
                      </span>
                      <span>· 👁️ {p.vistas} vistas</span>
                    </div>

                    {p.revision === 'Pendiente' && (
                      <p className="rx-cita">🕵️ En revisión del administrador. Se publicará cuando la apruebe.</p>
                    )}
                    {p.revision === 'Rechazada' && (
                      <p className="rx-cita rx-cita-rechazo">
                        <strong>Rechazada por {p.revisadaPor}:</strong> {p.motivoRevision}
                      </p>
                    )}

                    <div className="rx-fila-acciones">
                      {p.revision === 'Aprobada' && pendientes > 0 && (
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => cambiarTab('solicitudes')}>
                          {pendientes} {pendientes === 1 ? 'solicitud' : 'solicitudes'} por atender
                        </button>
                      )}
                      {p.revision === 'Aprobada' && p.estado === 'Activa' && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            pausar(p.id);
                            mostrar('Donación pausada: los aprendices ya no la ven.');
                          }}
                        >
                          ⏸ Pausar
                        </button>
                      )}
                      {p.revision === 'Aprobada' && p.estado === 'Pausada' && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            reactivar(p.id);
                            mostrar('Donación reactivada.');
                          }}
                        >
                          ▶ Reactivar
                        </button>
                      )}
                      {p.revision === 'Rechazada' && (
                        <button type="button" className="btn btn-outline btn-sm" onClick={abrirNueva}>
                          Publicar de nuevo
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}

      {/* ------------------------------------------------------------ Solicitudes */}
      {tab === 'solicitudes' &&
        (solicitudesOrdenadas.length === 0 ? (
          <div className="card rx-vacio">
            <strong>No hay solicitudes por ahora</strong>
            Cuando un aprendiz pida una de tus donaciones aparecerá aquí.
          </div>
        ) : (
          <>
            <div className="rx-alerta rx-alerta-info">
              <span>⭐</span>
              <span>
                Las solicitudes con <strong>prioridad alta</strong> son de aprendices que aún no han recibido ninguna donación.
                Atiéndelas primero.
              </span>
            </div>
            <div className="rx-lista">
              {solicitudesOrdenadas.map((item) => {
                const { publicacion, solicitud } = item;
                return (
                  <div className="card rx-fila" key={solicitud.id}>
                    <Avatar iniciales={solicitud.iniciales} color={solicitud.color} tamano={42} />
                    <div className="rx-fila-main">
                      <div className="flex items-center justify-between gap-2" style={{ flexWrap: 'wrap' }}>
                        <h3>{solicitud.nombre}</h3>
                        <div className="flex gap-2">
                          <Badge estado={solicitud.prioridad === 'Alta' ? 'Prioridad alta' : 'Prioridad normal'} />
                          <Badge estado={solicitud.estado} conPunto />
                        </div>
                      </div>
                      <div className="rx-fila-meta">
                        <span>{solicitud.programa}</span>
                        <span>· {solicitud.sede}</span>
                        <span>· Solicitó {solicitud.fecha}</span>
                      </div>
                      <div className="rx-fila-meta">
                        <span>
                          🎁 <strong>{publicacion.titulo}</strong>
                        </span>
                      </div>
                      <p className="rx-cita rx-cita-motivo">“{solicitud.motivo}”</p>

                      {(solicitud.estado === 'Pendiente' || solicitud.estado === 'Aprobada') && (
                        <div className="rx-fila-acciones">
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => navigate('/mensajes')}>
                            💬 Abrir chat con {solicitud.nombre.split(' ')[0]}
                          </button>
                        </div>
                      )}
                      {solicitud.estado === 'Pendiente' && (
                        <div className="rx-fila-acciones">
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => abrirAprobar(item)}>
                            ✓ Aprobar y coordinar entrega
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => {
                              setRechazando(item);
                              setMotivoRechazo('');
                              setErrorRechazo('');
                            }}
                          >
                            Rechazar
                          </button>
                        </div>
                      )}
                      {solicitud.estado === 'Aprobada' && (
                        <>
                          <p className="text-muted" style={{ fontSize: 13, marginTop: 10 }}>
                            📍 {solicitud.puntoEntrega} · {solicitud.fechaEntrega}
                          </p>
                          <div className="rx-fila-acciones">
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => {
                                marcarEntregada(publicacion.id, solicitud.id);
                                mostrar('Entrega registrada. ¡Gracias por apoyar a un aprendiz!');
                              }}
                            >
                              📦 Marcar como entregada
                            </button>
                          </div>
                        </>
                      )}
                      {solicitud.estado === 'Rechazada' && (
                        <p className="rx-cita rx-cita-rechazo">Rechazada: {solicitud.motivoRechazo}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ))}

      {/* ------------------------------------------------------------ Entregas */}
      {tab === 'entregas' &&
        (entregas.length === 0 ? (
          <div className="card rx-vacio">
            <strong>Todavía no has registrado entregas</strong>
            Cuando entregues una donación quedará registrada aquí.
          </div>
        ) : (
          <div className="rx-lista">
            {entregas.map(({ publicacion, solicitud }) => (
              <div className="card rx-fila" key={solicitud.id}>
                <Avatar iniciales={solicitud.iniciales} color={solicitud.color} tamano={42} />
                <div className="rx-fila-main">
                  <h3>{publicacion.titulo}</h3>
                  <div className="rx-fila-meta">
                    <span>Entregada a {solicitud.nombre}</span>
                    <span>· {solicitud.programa}</span>
                    <span>· ✅ {solicitud.fechaEntregaReal}</span>
                  </div>
                </div>
                <Badge estado="Entregada" />
              </div>
            ))}
          </div>
        ))}

      {/* ------------------------------------------------------------ Modales */}
      {modalNueva && (
        <Modal titulo="Nueva donación" icono="🎁" ancho={520} onCerrar={() => setModalNueva(false)}>
          <div className="rx-alerta rx-alerta-info">
            <span>🕵️</span>
            <span>El administrador revisa cada donación antes de publicarla. Entre más detalle des, más rápido se aprueba.</span>
          </div>
          {errorForm && <div className="rx-alerta rx-alerta-danger">{errorForm}</div>}

          <div className="form-field">
            <label htmlFor="donTitulo">¿Qué vas a donar?</label>
            <input id="donTitulo" type="text" value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Ej: Kit de útiles escolares" />
          </div>
          <div className="form-field">
            <label htmlFor="donDesc">Descripción y estado</label>
            <textarea id="donDesc" rows={3} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} placeholder="Qué incluye, estado real, tallas o marcas si aplica." />
          </div>
          <div className="flex gap-3" style={{ flexWrap: 'wrap' }}>
            <div className="form-field" style={{ flex: 1, minWidth: 150 }}>
              <label htmlFor="donCat">Categoría</label>
              <select id="donCat" value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })}>
                {CATEGORIAS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="form-field" style={{ flex: 1, minWidth: 150 }}>
              <label htmlFor="donCond">Condición</label>
              <select id="donCond" value={form.condicion} onChange={(e) => setForm({ ...form, condicion: e.target.value })}>
                {CONDICIONES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex gap-3" style={{ flexWrap: 'wrap' }}>
            <div className="form-field" style={{ flex: 1, minWidth: 150 }}>
              <label htmlFor="donCant">Unidades disponibles</label>
              <input id="donCant" type="number" min={1} value={form.cantidad} onChange={(e) => setForm({ ...form, cantidad: Number(e.target.value) })} />
            </div>
            <div className="form-field" style={{ flex: 1, minWidth: 150 }}>
              <label htmlFor="donSede">Sede de entrega</label>
              <select id="donSede" value={form.sede} onChange={(e) => setForm({ ...form, sede: e.target.value })}>
                {SEDES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <SubirFotos fotos={form.fotos} onChange={(fotos) => setForm({ ...form, fotos })} etiqueta="Fotos de lo que donas" />

          <div className="rx-acciones">
            <button type="button" className="btn btn-outline" onClick={() => setModalNueva(false)}>
              Cancelar
            </button>
            <button type="button" className="btn btn-primary" onClick={publicar}>
              Enviar a revisión
            </button>
          </div>
        </Modal>
      )}

      {avisoLimite && (
        <Modal titulo={verificado ? 'Llegaste al límite' : 'Cuenta sin verificar'} icono="⚠️" ancho={420} onCerrar={() => setAvisoLimite(false)}>
          <p style={{ fontSize: 14, lineHeight: 1.6 }}>
            {verificado ? (
              <>
                Puedes tener máximo <strong>{limite}</strong> publicaciones activas a la vez. Pausa alguna para publicar una nueva.
              </>
            ) : (
              <>Tu cuenta aún no está verificada por el administrador, por eso todavía no puedes publicar.</>
            )}
          </p>
          <div className="rx-acciones">
            <button type="button" className="btn btn-primary" onClick={() => setAvisoLimite(false)}>
              Entendido
            </button>
          </div>
        </Modal>
      )}

      {aprobando && (
        <Modal titulo="Aprobar y coordinar entrega" icono="✓" ancho={480} onCerrar={() => setAprobando(null)}>
          <p className="text-muted" style={{ fontSize: 13.5, marginBottom: 14 }}>
            Vas a asignar <strong>{aprobando.publicacion.titulo}</strong> a <strong>{aprobando.solicitud.nombre}</strong>. Se
            descontará 1 unidad de la donación.
          </p>
          {errorAprobar && <div className="rx-alerta rx-alerta-danger">{errorAprobar}</div>}
          <div className="form-field">
            <label htmlFor="puntoEntrega">Punto de entrega ({aprobando.publicacion.sede})</label>
            <select id="puntoEntrega" value={punto} onChange={(e) => setPunto(e.target.value)}>
              {PUNTOS_ENTREGA.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="fechaEntrega">Día y hora</label>
            <input id="fechaEntrega" type="text" value={fechaEntrega} onChange={(e) => setFechaEntrega(e.target.value)} placeholder="Ej: Viernes 28 nov., 10:00 am" />
          </div>
          <div className="rx-acciones">
            <button type="button" className="btn btn-outline" onClick={() => setAprobando(null)}>
              Cancelar
            </button>
            <button type="button" className="btn btn-primary" onClick={confirmarAprobar}>
              Confirmar aprobación
            </button>
          </div>
        </Modal>
      )}

      {rechazando && (
        <Modal titulo="Rechazar solicitud" icono="✋" ancho={460} onCerrar={() => setRechazando(null)}>
          <p className="text-muted" style={{ fontSize: 13.5, marginBottom: 14 }}>
            El aprendiz <strong>{rechazando.solicitud.nombre}</strong> verá el motivo que escribas.
          </p>
          {errorRechazo && <div className="rx-alerta rx-alerta-danger">{errorRechazo}</div>}
          <div className="form-field">
            <label htmlFor="motivoRechazo">Motivo</label>
            <textarea id="motivoRechazo" rows={3} value={motivoRechazo} onChange={(e) => setMotivoRechazo(e.target.value)} placeholder="Ej: Esta unidad ya fue asignada a otro aprendiz de la misma sede." />
          </div>
          <div className="rx-acciones">
            <button type="button" className="btn btn-outline" onClick={() => setRechazando(null)}>
              Cancelar
            </button>
            <button type="button" className="btn btn-outline-danger" onClick={confirmarRechazo}>
              Rechazar solicitud
            </button>
          </div>
        </Modal>
      )}

      {aviso && <div className="rx-toast">{aviso}</div>}
    </div>
  );
}
