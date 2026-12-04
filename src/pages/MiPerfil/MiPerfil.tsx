import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Modal } from '../../components/shared/Modal';
import { useAuth } from '../../context/AuthContext';
import { useResenas } from '../../context/ResenasContext';
import { usePublicaciones } from '../../context/PublicacionesContext';
import { Badge } from '../../components/shared/Badge';
import { ETIQUETA_ROL, estaVerificado, type EtapaFormativa } from '../../types/usuario';
import { SubirFotos } from '../../components/shared/SubirFotos';
import './MiPerfil.css';

function estrellas(cantidad: number): string[] {
  return Array.from({ length: 5 }, (_, i) => (i < Math.round(cantidad) ? '★' : '☆'));
}

export function MiPerfil() {
  const { usuario, actualizarPerfil } = useAuth();
  const { resenas } = useResenas();
  const { misPublicaciones, solicitudesRecibidas } = usePublicaciones();

  const [modalEditarAbierto, setModalEditarAbierto] = useState(false);
  const [nombreEditado, setNombreEditado] = useState('');
  const [programaEditado, setProgramaEditado] = useState('');
  const [telefonoEditado, setTelefonoEditado] = useState('');
  const [sedeEditada, setSedeEditada] = useState('');
  const [etapaEditada, setEtapaEditada] = useState<EtapaFormativa>('Lectiva');
  const [fichaEditada, setFichaEditada] = useState('');
  const [interesesEditados, setInteresesEditados] = useState('');
  const [fotoEditada, setFotoEditada] = useState<string[]>([]);
  const [errorPerfil, setErrorPerfil] = useState('');

  const abrirEditar = (): void => {
    if (!usuario) return;
    setNombreEditado(usuario.nombre);
    setProgramaEditado(usuario.programa);
    setTelefonoEditado(usuario.telefono);
    setSedeEditada(usuario.sede);
    setEtapaEditada(usuario.etapaFormativa ?? 'Lectiva');
    setFichaEditada(usuario.ficha ?? '');
    setInteresesEditados(usuario.intereses ?? '');
    setFotoEditada(usuario.foto ? [usuario.foto] : []);
    setErrorPerfil('');
    setModalEditarAbierto(true);
  };

  const guardarPerfil = (): void => {
    if (!usuario) return;
    const esApr = usuario.rol === 'aprendiz';
    if (esApr && fichaEditada.trim() && !/^\d{6,8}$/.test(fichaEditada.trim())) {
      setErrorPerfil('La ficha debe tener entre 6 y 8 dígitos.');
      return;
    }
    const cambios: Partial<typeof usuario> = {
      nombre: nombreEditado,
      programa: programaEditado,
      telefono: telefonoEditado,
      sede: sedeEditada,
      intereses: interesesEditados.trim() || undefined,
      foto: fotoEditada[0]
    };
    // RF13: si el aprendiz cambia su etapa o ficha, los datos quedan pendientes de validación del administrador.
    if (esApr) {
      const ficha = fichaEditada.trim();
      const cambioEtapa = etapaEditada !== usuario.etapaFormativa || ficha !== (usuario.ficha ?? '');
      cambios.etapaFormativa = etapaEditada;
      cambios.ficha = ficha || undefined;
      if (cambioEtapa) {
        cambios.etapaValidada = false;
        cambios.etapa = `Etapa ${etapaEditada.toLowerCase()}${ficha ? ' · Ficha ' + ficha : ''}`;
      }
    }
    actualizarPerfil(cambios);
    setModalEditarAbierto(false);
  };

  if (!usuario) return null;

  const esAprendiz = usuario.rol === 'aprendiz';
  const etiquetaPrograma = esAprendiz ? 'Programa de formación' : usuario.rol === 'donante' ? 'Organización' : 'Cargo / dependencia';
  const entregadas = solicitudesRecibidas.filter((s) => s.solicitud.estado === 'Entregada').length;
  const donacionesPublicadas = misPublicaciones.filter((p) => p.tipo === 'Donación').length;
  const PERMISOS: Record<string, string[]> = {
    donante: [
      'Publicar donaciones (el administrador las revisa antes de hacerlas visibles)',
      'Aprobar o rechazar solicitudes de aprendices, con prioridad a quienes menos han recibido',
      'Coordinar el punto y la fecha de entrega y registrar la entrega',
      'Radicar PQR'
    ],
    administrador: [
      'Asignar roles y suspender o reactivar cuentas',
      'Revisar a detalle y aprobar o rechazar cada publicación',
      'Hacer seguimiento de trueques, donaciones y bitácora de la plataforma',
      'Atender y resolver las PQR'
    ]
  };

  return (
    <>
      <div className="container-page">
        <div className="perfil-grid">
          <div className="card perfil-card">
            <div className="perfil-portada" />
            <div className="perfil-info">
              <div className="perfil-avatar" style={{ background: usuario.colorAvatar, overflow: 'hidden' }}>
                {usuario.foto ? <img src={usuario.foto} alt="Foto de perfil" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : usuario.iniciales}
              </div>
              <h2>{usuario.nombre}</h2>
              <p className="text-muted">{usuario.programa}</p>
              <div style={{ margin: '8px 0 2px' }}>
                <Badge estado={ETIQUETA_ROL[usuario.rol]} />
              </div>
              <p className="etapa">● {usuario.etapa}</p>
              {esAprendiz && (
                <div className="flex gap-2" style={{ justifyContent: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
                  <Badge estado={estaVerificado(usuario) ? 'Aprobada' : usuario.verificacion === 'Rechazada' ? 'Rechazada' : 'Pendiente'} />
                  <span className="text-soft" style={{ fontSize: 12, alignSelf: 'center' }}>
                    {estaVerificado(usuario) ? 'Identidad verificada' : usuario.verificacion === 'Rechazada' ? 'Verificación rechazada' : 'Identidad por verificar'}
                  </span>
                </div>
              )}
              {esAprendiz && usuario.etapaFormativa && (
                <p className="text-soft" style={{ fontSize: 12.5, marginBottom: 8 }}>
                  {usuario.etapaValidada ? '✅ Etapa validada por el administrador' : '⏳ Etapa pendiente de validación'}
                </p>
              )}
              {usuario.intereses && (
                <p className="text-muted" style={{ fontSize: 13, marginBottom: 8 }}>
                  ⭐ {usuario.intereses}
                </p>
              )}

              {esAprendiz && (
                <div className="perfil-stats">
                  <div>
                    <strong>{usuario.totalTrueques}</strong>
                    <span>Trueques</span>
                  </div>
                  <div>
                    <strong>{usuario.rating}</strong>
                    <span>Rating</span>
                  </div>
                  <div>
                    <strong>{usuario.totalArticulos}</strong>
                    <span>Artículos</span>
                  </div>
                </div>
              )}
              {usuario.rol === 'donante' && (
                <div className="perfil-stats">
                  <div>
                    <strong>{donacionesPublicadas}</strong>
                    <span>Donaciones</span>
                  </div>
                  <div>
                    <strong>{entregadas}</strong>
                    <span>Entregas</span>
                  </div>
                </div>
              )}

              <button className="btn btn-outline btn-block" type="button" onClick={abrirEditar}>
                ✏️ Editar perfil
              </button>

              <ul className="perfil-datos">
                <li>✉️ {usuario.correo}</li>
                <li>📱 {usuario.telefono}</li>
                <li>📍 {usuario.sede}</li>
                <li>🪪 {usuario.cedula}</li>
                <li>📅 Miembro desde {usuario.miembroDesde}</li>
              </ul>

              {usuario.rol !== 'administrador' && (
                <Link to="/pqr" className="btn btn-outline-danger btn-block">
                  Radicar PQR
                </Link>
              )}
            </div>
          </div>

          {esAprendiz ? (
          <div className="resenas-col">
            <div className="resenas-header">
              <div>
                <h2>Calificaciones recibidas</h2>
                <p className="text-muted">Lo que dicen otros aprendices de ti</p>
              </div>
              <div className="card rating-grande">
                <strong>{usuario.rating}</strong>
                <span className="estrellas-mini">★★★★★</span>
                <span className="text-soft">{usuario.totalResenas} reseñas</span>
              </div>
            </div>

            <div className="lista-resenas">
              {resenas.map((r, i) => (
                <div className="resena-item" key={i}>
                  <div className="resena-cabecera">
                    <span className="avatar-mini" style={{ background: r.color }}>
                      {r.iniciales}
                    </span>
                    <div>
                      <strong>{r.nombre}</strong>
                      <div className="estrellas">
                        {estrellas(r.estrellas).map((e, j) => (
                          <span key={j}>{e}</span>
                        ))}
                        <span className="text-soft fecha">{r.fecha}</span>
                      </div>
                    </div>
                  </div>
                  <p className="resena-comentario">{r.comentario}</p>
                </div>
              ))}
            </div>

            <Link to="/inicio" className="btn btn-outline volver-btn">
              ← Volver
            </Link>
          </div>
          ) : (
            <div className="resenas-col">
              <div className="card rx-panel">
                <h3>Tu rol en RAS: {ETIQUETA_ROL[usuario.rol]}</h3>
                <p className="text-muted" style={{ fontSize: 13.5, margin: '6px 0 12px' }}>
                  Estas son las acciones que tu rol permite. El administrador es quien asigna los roles.
                </p>
                <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.8, fontSize: 14 }}>
                  {PERMISOS[usuario.rol].map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
              <Link to="/inicio" className="btn btn-outline volver-btn">
                ← Volver
              </Link>
            </div>
          )}
        </div>
      </div>

      {modalEditarAbierto && (
        <Modal titulo="Editar perfil" icono="✏️" ancho={440} onCerrar={() => setModalEditarAbierto(false)}>
          <div className="form-field">
            <label htmlFor="nombreEditado">Nombre completo</label>
            <input id="nombreEditado" type="text" value={nombreEditado} onChange={(e) => setNombreEditado(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="programaEditado">{etiquetaPrograma}</label>
            <input
              id="programaEditado"
              type="text"
              value={programaEditado}
              onChange={(e) => setProgramaEditado(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="telefonoEditado">Teléfono</label>
            <input
              id="telefonoEditado"
              type="text"
              value={telefonoEditado}
              onChange={(e) => setTelefonoEditado(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="sedeEditada">Sede</label>
            <input id="sedeEditada" type="text" value={sedeEditada} onChange={(e) => setSedeEditada(e.target.value)} />
          </div>
          {esAprendiz && (
            <div className="flex gap-3" style={{ flexWrap: 'wrap' }}>
              <div className="form-field" style={{ flex: 1, minWidth: 150 }}>
                <label htmlFor="etapaEditada">Etapa formativa</label>
                <select id="etapaEditada" value={etapaEditada} onChange={(e) => setEtapaEditada(e.target.value as EtapaFormativa)}>
                  <option value="Lectiva">Lectiva</option>
                  <option value="Productiva">Productiva</option>
                </select>
              </div>
              <div className="form-field" style={{ flex: 1, minWidth: 150 }}>
                <label htmlFor="fichaEditada">Ficha</label>
                <input id="fichaEditada" type="text" inputMode="numeric" value={fichaEditada} onChange={(e) => setFichaEditada(e.target.value)} placeholder="2758965" />
              </div>
            </div>
          )}
          {esAprendiz && <p className="form-hint" style={{ marginTop: -6, marginBottom: 12 }}>Si cambias tu etapa o ficha, el administrador deberá validarlas de nuevo.</p>}
          <div className="form-field">
            <label htmlFor="interesesEditados">Intereses <span className="text-soft">(separados por coma)</span></label>
            <input id="interesesEditados" type="text" value={interesesEditados} onChange={(e) => setInteresesEditados(e.target.value)} placeholder="Programación, libros, música" />
          </div>
          <SubirFotos fotos={fotoEditada} onChange={setFotoEditada} max={1} etiqueta="Foto de perfil" />
          {errorPerfil && <div className="rx-alerta rx-alerta-danger">{errorPerfil}</div>}

          <div className="modal-acciones">
            <button type="button" className="btn btn-outline" onClick={() => setModalEditarAbierto(false)}>
              Cancelar
            </button>
            <button type="button" className="btn btn-primary" onClick={guardarPerfil}>
              💾 Guardar cambios
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
