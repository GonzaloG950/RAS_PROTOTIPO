import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Modal } from '../../components/shared/Modal';
import { useMensajes } from '../../context/MensajesContext';
import { useAuth } from '../../context/AuthContext';
import { useReportes } from '../../context/ReportesContext';
import './Mensajes.css';

type FiltroConv = 'todos' | 'noLeidos';

export function Mensajes() {
  const { conversaciones, marcarLeida, enviarMensaje, bloquear, desbloquear } = useMensajes();
  const { rol } = useAuth();
  const { reportar } = useReportes();
  const navigate = useNavigate();

  const [filtro, setFiltro] = useState<FiltroConv>('todos');
  const [busqueda, setBusqueda] = useState('');
  const [conversacionActivaId, setConversacionActivaId] = useState<string>(conversaciones[0]?.id ?? '');
  const [mostrarChatMovil, setMostrarChatMovil] = useState(false);
  const [nuevoMensaje, setNuevoMensaje] = useState('');
  const [modalPerfilAbierto, setModalPerfilAbierto] = useState(false);
  const [avisoChat, setAvisoChat] = useState('');
  const [modalBloqueo, setModalBloqueo] = useState(false);
  const [modalReporte, setModalReporte] = useState(false);
  const [motivoReporte, setMotivoReporte] = useState('Acoso o lenguaje inapropiado');
  const [detalleReporte, setDetalleReporte] = useState('');

  const conversacionesFiltradas = useMemo(() => {
    let lista = conversaciones;
    if (filtro === 'noLeidos') {
      lista = lista.filter((c) => c.noLeidos > 0);
    }
    const texto = busqueda.trim().toLowerCase();
    if (texto) {
      lista = lista.filter(
        (c) =>
          c.contactoNombre.toLowerCase().includes(texto) ||
          c.etiquetaArticulo.toLowerCase().includes(texto) ||
          c.ultimoMensaje.toLowerCase().includes(texto)
      );
    }
    return lista;
  }, [conversaciones, filtro, busqueda]);

  const conversacionActiva = conversaciones.find((c) => c.id === conversacionActivaId);

  const seleccionar = (id: string): void => {
    setConversacionActivaId(id);
    marcarLeida(id);
    setMostrarChatMovil(true);
  };

  const enviar = (e: FormEvent): void => {
    e.preventDefault();
    const texto = nuevoMensaje.trim();
    if (!texto || !conversacionActiva) return;
    const resultado = enviarMensaje(conversacionActiva.id, texto);
    if (!resultado.ok) {
      setAvisoChat(resultado.error ?? 'No se pudo enviar el mensaje.');
      return;
    }
    setAvisoChat(resultado.enmascarado ? 'Tu mensaje tenía lenguaje ofensivo y se envió enmascarado. Mantengamos un trato respetuoso.' : '');
    setNuevoMensaje('');
  };

  const enviarReporte = (): void => {
    if (!conversacionActiva) return;
    reportar({
      tipo: 'Usuario',
      objetivoId: conversacionActiva.contactoId ?? conversacionActiva.id,
      objetivoNombre: conversacionActiva.contactoNombre,
      motivo: motivoReporte,
      descripcion: detalleReporte.trim()
    });
    setModalReporte(false);
    setDetalleReporte('');
    setAvisoChat('Reporte enviado al administrador. Gracias por ayudarnos a cuidar la comunidad.');
  };

  const verIntercambio = (): void => {
    void navigate(rol === 'donante' ? '/mis-donaciones?tab=solicitudes' : '/mis-trueques');
  };

  return (
    <>
      <div className="mensajes-layout">
        <aside className={'lista-conversaciones' + (mostrarChatMovil ? ' oculta-movil' : '')}>
          <div className="lista-header">
            <h2>Mensajes</h2>
            <input
              type="text"
              placeholder="Buscar conversación..."
              className="buscador"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            <div className="tabs">
              <button type="button" className={filtro === 'todos' ? 'activo' : ''} onClick={() => setFiltro('todos')}>
                Todos
              </button>
              <button
                type="button"
                className={filtro === 'noLeidos' ? 'activo' : ''}
                onClick={() => setFiltro('noLeidos')}
              >
                No leídos
              </button>
            </div>
          </div>

          <div className="conversaciones">
            {conversacionesFiltradas.map((c) => (
              <button
                key={c.id}
                type="button"
                className={'conversacion-item' + (c.id === conversacionActivaId ? ' activa' : '')}
                onClick={() => seleccionar(c.id)}
              >
                <span className="avatar-mini" style={{ background: c.contactoColor }}>
                  {c.contactoIniciales}
                </span>
                <div className="conversacion-info">
                  <div className="conversacion-top">
                    <strong>{c.contactoNombre}</strong>
                    <span className="text-soft">{c.hora}</span>
                  </div>
                  <p className="text-muted ultimo-msj">{c.ultimoMensaje}</p>
                  <span className="etiqueta-articulo">🏷️ {c.etiquetaArticulo}</span>
                </div>
                {c.noLeidos > 0 && <span className="badge-no-leidos">{c.noLeidos}</span>}
              </button>
            ))}
            {conversacionesFiltradas.length === 0 && (
              <div className="vacio-conversaciones text-soft">No se encontraron conversaciones.</div>
            )}
          </div>
        </aside>

        <section className={'panel-chat' + (mostrarChatMovil ? ' visible-movil' : '')}>
          {conversacionActiva ? (
            <>
              <header className="chat-header">
                <button type="button" className="btn-volver-movil" onClick={() => setMostrarChatMovil(false)}>
                  ←
                </button>
                <div className="chat-header-info" onClick={() => setModalPerfilAbierto(true)}>
                  <strong>{conversacionActiva.contactoNombre}</strong>
                  <span className="text-soft">
                    {conversacionActiva.enLinea ? '● En línea' : conversacionActiva.ultimaConexion} ·{' '}
                    {conversacionActiva.contactoPrograma} — {conversacionActiva.contactoSede}
                  </span>
                </div>
                <div className="chat-header-acciones">
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setModalPerfilAbierto(true)}>
                    Ver perfil
                  </button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={verIntercambio}>
                    {rol === 'donante' ? 'Ver donación' : 'Ver intercambio'}
                  </button>
                  {!conversacionActiva.bloqueadaPorContacto && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => (conversacionActiva.bloqueadaPorMi ? desbloquear(conversacionActiva.id) : setModalBloqueo(true))}
                    >
                      {conversacionActiva.bloqueadaPorMi ? 'Desbloquear' : '🚫 Bloquear'}
                    </button>
                  )}
                  <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => setModalReporte(true)}>
                    🚩 Reportar
                  </button>
                </div>
              </header>

              <div className="intercambio-relacionado">
                Intercambio relacionado: <strong>{conversacionActiva.intercambioArticulo}</strong>
                <span className="badge badge-blue">{conversacionActiva.intercambioEstado}</span>
              </div>

              <div className="chat-mensajes">
                <span className="separador-fecha">Hoy</span>
                {conversacionActiva.mensajes.map((m) => (
                  <div className={'mensaje-fila' + (m.propio ? ' propio' : '')} key={m.id}>
                    {!m.propio && (
                      <span className="avatar-mini" style={{ background: conversacionActiva.contactoColor }}>
                        {conversacionActiva.contactoIniciales}
                      </span>
                    )}
                    <div className="burbuja">
                      <p>{m.texto}</p>
                      <span className="hora-msj">{m.hora}</span>
                    </div>
                  </div>
                ))}
              </div>

              {avisoChat && <div className="rx-alerta rx-alerta-warn" style={{ margin: '8px 14px 0' }}>{avisoChat}</div>}
              {conversacionActiva.bloqueadaPorMi || conversacionActiva.bloqueadaPorContacto ? (
                <div className="rx-alerta rx-alerta-danger" style={{ margin: 14 }}>
                  {conversacionActiva.bloqueadaPorMi
                    ? 'Bloqueaste a este usuario: no puede escribirte ni tú a él. Puedes desbloquearlo cuando quieras.'
                    : 'Este usuario no puede recibir mensajes tuyos.'}
                </div>
              ) : (
                <form className="chat-input" onSubmit={enviar}>
                  <input
                    type="text"
                    placeholder="Escribe un mensaje..."
                    value={nuevoMensaje}
                    onChange={(e) => setNuevoMensaje(e.target.value)}
                  />
                  <button type="submit" className="btn-enviar" aria-label="Enviar">
                    ➤
                  </button>
                </form>
              )}
            </>
          ) : (
            <div className="chat-vacio">Selecciona una conversación para comenzar a chatear.</div>
          )}
        </section>
      </div>

      <div className="container-page volver-wrap">
        <Link to="/inicio" className="btn btn-outline">
          ← Volver
        </Link>
      </div>

      {modalBloqueo && conversacionActiva && (
        <Modal titulo="Bloquear usuario" icono="🚫" ancho={420} onCerrar={() => setModalBloqueo(false)}>
          <p style={{ fontSize: 14, lineHeight: 1.6, marginBottom: 14 }}>
            <strong>{conversacionActiva.contactoNombre}</strong> no podrá enviarte mensajes y tú tampoco a él, hasta que lo desbloquees.
          </p>
          <div className="modal-acciones">
            <button type="button" className="btn btn-outline" onClick={() => setModalBloqueo(false)}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-outline-danger"
              onClick={() => {
                bloquear(conversacionActiva.id);
                setModalBloqueo(false);
              }}
            >
              Bloquear
            </button>
          </div>
        </Modal>
      )}

      {modalReporte && conversacionActiva && (
        <Modal titulo="Reportar usuario" icono="🚩" ancho={440} onCerrar={() => setModalReporte(false)}>
          <p className="text-muted" style={{ fontSize: 13.5, marginBottom: 12 }}>
            El administrador revisará el reporte sobre <strong>{conversacionActiva.contactoNombre}</strong>.
          </p>
          <div className="form-field">
            <label htmlFor="motivoRep">Motivo</label>
            <select id="motivoRep" value={motivoReporte} onChange={(e) => setMotivoReporte(e.target.value)}>
              <option>Acoso o lenguaje inapropiado</option>
              <option>No asistió al punto de encuentro</option>
              <option>Intento de estafa o cobro de dinero</option>
              <option>Perfil falso</option>
              <option>Otro</option>
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="detalleRep">Descripción (opcional)</label>
            <textarea id="detalleRep" rows={3} value={detalleReporte} onChange={(e) => setDetalleReporte(e.target.value)} />
          </div>
          <div className="modal-acciones">
            <button type="button" className="btn btn-outline" onClick={() => setModalReporte(false)}>
              Cancelar
            </button>
            <button type="button" className="btn btn-primary" onClick={enviarReporte}>
              Enviar reporte
            </button>
          </div>
        </Modal>
      )}

      {modalPerfilAbierto && conversacionActiva && (
        <Modal titulo="Perfil del chat" icono="👤" ancho={360} onCerrar={() => setModalPerfilAbierto(false)}>
          <div className="perfil-chat-modal">
            <span className="avatar-grande" style={{ background: conversacionActiva.contactoColor }}>
              {conversacionActiva.contactoIniciales}
            </span>
            <h3>{conversacionActiva.contactoNombre}</h3>
            <p className="text-muted">{conversacionActiva.contactoPrograma}</p>
            <p className="text-soft">{conversacionActiva.contactoSede}</p>
            <p className="estado-conexion">
              {conversacionActiva.enLinea ? '● En línea' : conversacionActiva.ultimaConexion}
            </p>
            <div className="intercambio-mini">
              <strong>Intercambio relacionado</strong>
              <p>{conversacionActiva.intercambioArticulo}</p>
              <span className="badge badge-blue">{conversacionActiva.intercambioEstado}</span>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
