import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge } from '../../components/shared/Badge';
import { Modal } from '../../components/shared/Modal';
import { usePublicaciones } from '../../context/PublicacionesContext';
import { useTrueques } from '../../context/TruequesContext';
import { useMensajes } from '../../context/MensajesContext';
import { useAuth } from '../../context/AuthContext';
import { useFavoritos } from '../../context/FavoritosContext';
import { useReportes } from '../../context/ReportesContext';
import { useContactarDonante } from '../../hooks/useContactarDonante';
import { estaVerificado } from '../../types/usuario';
import type { Publicacion } from '../../types/publicacion';
import './Explorar.css';

type TipoFiltro = 'todos' | 'Trueque' | 'Donación';

const CATEGORIAS = ['Todas', 'Uniformes', 'Libros', 'Equipos', 'Ropa', 'Herramientas', 'Material'];
const SEDES = ['Todas', 'Sede Kennedy', 'Sede Norte', 'Sede Centro', 'Sede Sur'];

export function Explorar() {
  const { misPublicaciones, publicacionesComunidad, agregarPropuestaComunidad } = usePublicaciones();
  const { crear } = useTrueques();
  const { iniciarConversacion } = useMensajes();
  const { usuario } = useAuth();
  const { esFavorito, alternar } = useFavoritos();
  const { reportar } = useReportes();
  const contactarDonante = useContactarDonante();
  const navigate = useNavigate();

  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState<TipoFiltro>('todos');
  const [filtroCategoria, setFiltroCategoria] = useState('Todas');
  const [filtroSede, setFiltroSede] = useState('Todas');
  const [soloFavoritos, setSoloFavoritos] = useState(false);

  const todasLasPublicaciones = useMemo<Publicacion[]>(
    () =>
      [...publicacionesComunidad, ...misPublicaciones.filter((p) => p.estado === 'Activa' && p.revision === 'Aprobada')].filter(
        (p) => p.tipo !== 'Donación' || p.autorRol !== 'donante' || (p.cantidad ?? 0) > 0
      ),
    [publicacionesComunidad, misPublicaciones]
  );

  const resultados = useMemo<Publicacion[]>(() => {
    const texto = busqueda.trim().toLowerCase();
    return todasLasPublicaciones.filter((p) => {
      const coincideTexto =
        !texto ||
        p.titulo.toLowerCase().includes(texto) ||
        p.descripcion.toLowerCase().includes(texto) ||
        p.categoria.toLowerCase().includes(texto);
      const coincideTipo = filtroTipo === 'todos' || p.tipo === filtroTipo;
      const coincideCategoria = filtroCategoria === 'Todas' || p.categoria === filtroCategoria;
      const coincideSede = filtroSede === 'Todas' || p.sede === filtroSede;
      const coincideFavorito = !soloFavoritos || esFavorito(p.id);
      return coincideTexto && coincideTipo && coincideCategoria && coincideSede && coincideFavorito;
    });
  }, [todasLasPublicaciones, busqueda, filtroTipo, filtroCategoria, filtroSede, soloFavoritos, esFavorito]);

  const limpiarFiltros = (): void => {
    setBusqueda('');
    setFiltroTipo('todos');
    setFiltroCategoria('Todas');
    setFiltroSede('Todas');
    setSoloFavoritos(false);
  };

  // ---- Modal detalle / proponer trueque ----
  const [publicacionSeleccionada, setPublicacionSeleccionada] = useState<Publicacion | null>(null);
  const [vistaModal, setVistaModal] = useState<'detalle' | 'exito'>('detalle');
  const [ofrezcoTitulo, setOfrezcoTitulo] = useState('');
  const [mensajePropuesta, setMensajePropuesta] = useState('');
  const [errorContacto, setErrorContacto] = useState('');
  const [reportandoId, setReportandoId] = useState<string | null>(null);
  const [motivoRep, setMotivoRep] = useState('Contenido inapropiado o engañoso');

  const misPublicacionesActivas = misPublicaciones.filter((p) => p.estado === 'Activa');

  const esPropia = (pub: Publicacion): boolean => misPublicaciones.some((p) => p.id === pub.id);

  const abrirDetalle = (pub: Publicacion): void => {
    setPublicacionSeleccionada(pub);
    setVistaModal('detalle');
    setOfrezcoTitulo(misPublicacionesActivas[0]?.titulo ?? '');
    setErrorContacto('');
    setReportandoId(null);
    setMensajePropuesta(
      pub.tipo === 'Donación' && pub.autorRol === 'donante'
        ? ''
        : `Hola! Me interesa tu publicación "${pub.titulo}". ¿Seguimos hablando por aquí?`
    );
  };

  const cerrarModal = (): void => setPublicacionSeleccionada(null);

  const enviarPropuesta = (): void => {
    const pub = publicacionSeleccionada;
    if (!pub || !usuario || !ofrezcoTitulo) return;
    if (!estaVerificado(usuario)) {
      setErrorContacto('Tu cuenta aún no está verificada: no puedes enviar propuestas todavía.');
      return;
    }

    agregarPropuestaComunidad(pub.id, {
      id: 'pr-' + Date.now(),
      nombre: usuario.nombre,
      iniciales: usuario.iniciales,
      colorAvatar: usuario.colorAvatar,
      ofrece: ofrezcoTitulo
    });

    crear({
      ofreces: { icono: '📦', nombre: ofrezcoTitulo, categoria: 'General' },
      recibes: { icono: pub.icono, nombre: pub.titulo, categoria: pub.categoria },
      contraparteNombre: pub.autorNombre,
      contraparteSede: pub.sede,
      contraparteIniciales: pub.autorIniciales,
      contraparteColor: pub.autorColor
    });

    iniciarConversacion({
      contactoId: pub.autorId,
      contactoNombre: pub.autorNombre,
      contactoIniciales: pub.autorIniciales,
      contactoColor: pub.autorColor,
      contactoSede: pub.sede,
      etiquetaArticulo: pub.titulo,
      intercambioArticulo: `${ofrezcoTitulo} a cambio de: ${pub.titulo}`,
      mensajeInicial: mensajePropuesta
    });

    setVistaModal('exito');
  };

  const esDonacionDeDonante = (pub: Publicacion): boolean => pub.tipo === 'Donación' && pub.autorRol === 'donante';

  const contactarAlDonante = (): void => {
    const pub = publicacionSeleccionada;
    if (!pub) return;
    if (mensajePropuesta.trim().length < 15) {
      setErrorContacto('Cuéntale al donante para qué lo necesitas (mínimo 15 caracteres).');
      return;
    }
    const resultado = contactarDonante(pub, mensajePropuesta.trim());
    if (!resultado.ok) {
      setErrorContacto(resultado.error ?? 'No se pudo contactar al donante.');
      return;
    }
    cerrarModal();
    navigate('/mensajes');
  };

  const enviarReporte = (): void => {
    const pub = publicacionSeleccionada;
    if (!pub) return;
    reportar({ tipo: 'Publicación', objetivoId: pub.id, objetivoNombre: pub.titulo, motivo: motivoRep, descripcion: '' });
    setReportandoId(null);
    cerrarModal();
  };

  const irAMisTrueques = (): void => {
    cerrarModal();
    navigate('/mis-trueques');
  };

  const irAMensajes = (): void => {
    cerrarModal();
    navigate('/mensajes');
  };

  return (
    <>
      <div className="container-page">
        <h1>Explorar artículos</h1>
        <p className="text-muted subtitulo">Busca y filtra artículos disponibles en toda la comunidad RAS</p>

        <div className="rx-alerta rx-alerta-info">
          <span>🎁</span>
          <span>
            Aquí encuentras trueques y donaciones. Para las donaciones, escríbele al donante: se abre un chat para coordinar la entrega. También las ves en{' '}
            <Link to="/donaciones" style={{ fontWeight: 700, textDecoration: 'underline' }}>
              Donaciones
            </Link>
            .
          </span>
        </div>

        <div className="card panel-filtros">
          <div className="form-field buscador-field">
            <label htmlFor="busqueda">Buscar artículo</label>
            <input
              id="busqueda"
              type="text"
              placeholder="Ej: uniforme, libro, calculadora..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>

          <div className="filtros-fila">
            <div className="form-field">
              <label htmlFor="filtroCategoria">Categoría</label>
              <select id="filtroCategoria" value={filtroCategoria} onChange={(e) => setFiltroCategoria(e.target.value)}>
                {CATEGORIAS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="filtroSede">Sede</label>
              <select id="filtroSede" value={filtroSede} onChange={(e) => setFiltroSede(e.target.value)}>
                {SEDES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="filtroTipo">Tipo</label>
              <select id="filtroTipo" value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value as TipoFiltro)}>
                <option value="todos">Todos</option>
                <option value="Trueque">Trueque</option>
                <option value="Donación">Donación</option>
              </select>
            </div>
            <label className="check-fav">
              <input type="checkbox" checked={soloFavoritos} onChange={(e) => setSoloFavoritos(e.target.checked)} />
              ❤️ Solo favoritos
            </label>
            <button type="button" className="btn btn-outline btn-limpiar" onClick={limpiarFiltros}>
              Limpiar filtros
            </button>
          </div>
        </div>

        <p className="text-soft contador-resultados">Resultados ({resultados.length})</p>

        <div className="grid-publicaciones">
          {resultados.map((pub) => (
            <article className="card pub-card" key={pub.id} onClick={() => abrirDetalle(pub)}>
              <div className="pub-imagen" style={{ background: pub.colorFondo, position: 'relative', overflow: 'hidden' }}>
                {pub.fotos?.[0] ? <img src={pub.fotos[0]} alt={pub.titulo} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : pub.icono}
                <button
                  type="button"
                  className="rx-fav"
                  aria-label={esFavorito(pub.id) ? 'Quitar de favoritos' : 'Agregar a favoritos'}
                  aria-pressed={esFavorito(pub.id)}
                  onClick={(e) => {
                    e.stopPropagation();
                    alternar(pub.id);
                  }}
                >
                  {esFavorito(pub.id) ? '❤️' : '🤍'}
                </button>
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
                  <span className="link-ver">Ver</span>
                </div>
              </div>
            </article>
          ))}

          {resultados.length === 0 && <div className="card vacio">No se encontraron artículos con esos filtros.</div>}
        </div>

        <Link to="/inicio" className="btn btn-outline volver-btn">
          ← Volver
        </Link>
      </div>

      {publicacionSeleccionada && (
        <Modal titulo={publicacionSeleccionada.titulo} icono={publicacionSeleccionada.icono} ancho={480} onCerrar={cerrarModal}>
          {vistaModal === 'detalle' ? (
            <>
              <div className="detalle-meta">
                <Badge estado={publicacionSeleccionada.tipo} />
                <Badge estado={publicacionSeleccionada.estado} conPunto />
                <span className="text-soft">
                  {publicacionSeleccionada.sede} · {publicacionSeleccionada.categoria}
                </span>
              </div>
              {(publicacionSeleccionada.fotos?.length ?? 0) > 0 && (
                <div className="rx-galeria">
                  {publicacionSeleccionada.fotos?.map((f, i) => (
                    <img key={i} src={f} alt={`Foto ${i + 1} de ${publicacionSeleccionada.titulo}`} />
                  ))}
                </div>
              )}
              <p className="detalle-descripcion">{publicacionSeleccionada.descripcion}</p>
              {publicacionSeleccionada.queEspera && (
                <p style={{ fontSize: 13.5, margin: '0 0 10px' }}>
                  <strong>Espera a cambio:</strong> {publicacionSeleccionada.queEspera}
                </p>
              )}
              <p style={{ fontSize: 13, margin: '0 0 12px' }}>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('SENA ' + publicacionSeleccionada.sede + ' Bogotá')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="link-ver"
                >
                  📍 Ver {publicacionSeleccionada.sede} en el mapa
                </a>
              </p>
              <div className="detalle-autor">
                <span className="avatar-mini" style={{ background: publicacionSeleccionada.autorColor }}>
                  {publicacionSeleccionada.autorIniciales}
                </span>
                <div>
                  <strong>{publicacionSeleccionada.autorNombre}</strong>
                  <span className="text-soft d-block">
                    {publicacionSeleccionada.publicadaHace} · {publicacionSeleccionada.vistas} vistas
                  </span>
                </div>
              </div>

              {!esPropia(publicacionSeleccionada) && (
                <div style={{ margin: '4px 0 12px' }}>
                  {reportandoId === publicacionSeleccionada.id ? (
                    <div className="flex gap-2 items-center" style={{ flexWrap: 'wrap' }}>
                      <select value={motivoRep} onChange={(e) => setMotivoRep(e.target.value)} aria-label="Motivo del reporte">
                        <option>Contenido inapropiado o engañoso</option>
                        <option>Pide dinero o datos personales</option>
                        <option>Artículo en mal estado o distinto a lo descrito</option>
                        <option>Otro</option>
                      </select>
                      <button type="button" className="btn btn-primary btn-sm" onClick={enviarReporte}>
                        Enviar reporte
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReportandoId(null)}>
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReportandoId(publicacionSeleccionada.id)}>
                      🚩 Reportar publicación
                    </button>
                  )}
                </div>
              )}

              {esPropia(publicacionSeleccionada) ? (
                <>
                  <div className="info-caja">
                    <strong>ℹ️ Esta es tu publicación</strong>
                    <p>Gestiona sus propuestas desde "Mis publicaciones".</p>
                  </div>
                  <div className="modal-acciones">
                    <Link to="/mis-publicaciones" className="btn btn-primary" onClick={cerrarModal}>
                      Ir a mis publicaciones
                    </Link>
                  </div>
                </>
              ) : esDonacionDeDonante(publicacionSeleccionada) ? (
                <>
                  <div className="info-caja">
                    <strong>🎁 Donación para aprendices</strong>
                    <p>
                      {publicacionSeleccionada.cantidad} unidades disponibles · {publicacionSeleccionada.condicion}. Escríbele al donante
                      y coordinen la entrega por chat.
                    </p>
                  </div>
                  {errorContacto && <div className="rx-alerta rx-alerta-danger">{errorContacto}</div>}
                  <div className="form-field">
                    <label htmlFor="mensajeDonacion">Tu mensaje al donante: ¿para qué lo necesitas?</label>
                    <textarea id="mensajeDonacion" rows={3} value={mensajePropuesta} onChange={(e) => setMensajePropuesta(e.target.value)} />
                  </div>
                  <div className="modal-acciones">
                    <button type="button" className="btn btn-outline" onClick={cerrarModal}>
                      Cancelar
                    </button>
                    <button type="button" className="btn btn-primary" onClick={contactarAlDonante}>
                      💬 Contactar al donante
                    </button>
                  </div>
                </>
              ) : misPublicacionesActivas.length === 0 ? (
                <>
                  <div className="info-caja">
                    <strong>⚠️ Aún no tienes publicaciones activas</strong>
                    <p>Publica un artículo para poder proponer un trueque a cambio.</p>
                  </div>
                  <div className="modal-acciones">
                    <Link to="/mis-publicaciones" className="btn btn-primary" onClick={cerrarModal}>
                      Crear publicación
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <h4 className="titulo-propuesta">🤝 Proponer trueque</h4>
                  <div className="form-field">
                    <label htmlFor="ofrezcoTitulo">¿Qué ofreces a cambio?</label>
                    <select id="ofrezcoTitulo" value={ofrezcoTitulo} onChange={(e) => setOfrezcoTitulo(e.target.value)}>
                      {misPublicacionesActivas.map((mp) => (
                        <option key={mp.id} value={mp.titulo}>
                          {mp.titulo}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-field">
                    <label htmlFor="mensajePropuesta">Mensaje inicial</label>
                    <textarea
                      id="mensajePropuesta"
                      rows={3}
                      value={mensajePropuesta}
                      onChange={(e) => setMensajePropuesta(e.target.value)}
                    />
                  </div>
                  <div className="modal-acciones">
                    <button type="button" className="btn btn-outline" onClick={cerrarModal}>
                      Cancelar
                    </button>
                    <button type="button" className="btn btn-primary" onClick={enviarPropuesta}>
                      Enviar propuesta
                    </button>
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="confirmacion-exito">
              <span className="icono-exito">✅</span>
              <h3>¡Propuesta enviada!</h3>
              <p className="text-muted">
                Se creó un chat y un nuevo trueque en negociación con {publicacionSeleccionada.autorNombre}.
              </p>
              <div className="modal-acciones acciones-centradas">
                <button type="button" className="btn btn-outline" onClick={irAMensajes}>
                  💬 Ver chat
                </button>
                <button type="button" className="btn btn-primary" onClick={irAMisTrueques}>
                  Ver mis trueques
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
