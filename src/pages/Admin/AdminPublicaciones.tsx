import { useMemo, useState } from 'react';
import { Badge } from '../../components/shared/Badge';
import { Avatar } from '../../components/shared/Avatar';
import { Modal } from '../../components/shared/Modal';
import { useUsuarios } from '../../context/UsuariosContext';
import { usePublicaciones } from '../../context/PublicacionesContext';
import { useAviso } from '../../hooks/useAviso';
import { ETIQUETA_ROL } from '../../types/usuario';
import type { EstadoRevision } from '../../types/publicacion';

type FiltroRevision = 'todas' | EstadoRevision;

const CRITERIOS = [
  'El contenido es apropiado y está relacionado con el apoyo entre aprendices.',
  'El título y la descripción son claros y coinciden con la categoría elegida.',
  'No expone datos personales sensibles ni pide dinero.'
];

/** Revisión detallada de cada publicación antes de que sea visible para la comunidad. */
export function AdminPublicaciones() {
  const { usuarios } = useUsuarios();
  const { todas, moderar, pausar, reactivar, limite, cambiarLimite } = usePublicaciones();
  const { aviso, mostrar } = useAviso();

  const [filtro, setFiltro] = useState<FiltroRevision>('Pendiente');
  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState<'todos' | 'Trueque' | 'Donación'>('todos');
  const [seleccionId, setSeleccionId] = useState<string | null>(null);
  const [criterios, setCriterios] = useState<boolean[]>(CRITERIOS.map(() => false));
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');

  const conteo = useMemo(
    () => ({
      todas: todas.length,
      Pendiente: todas.filter((p) => p.revision === 'Pendiente').length,
      Aprobada: todas.filter((p) => p.revision === 'Aprobada').length,
      Rechazada: todas.filter((p) => p.revision === 'Rechazada').length
    }),
    [todas]
  );

  const filtradas = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return todas.filter(
      (p) =>
        (filtro === 'todas' || p.revision === filtro) &&
        (filtroTipo === 'todos' || p.tipo === filtroTipo) &&
        (!texto || p.titulo.toLowerCase().includes(texto) || p.autorNombre.toLowerCase().includes(texto))
    );
  }, [todas, filtro, filtroTipo, busqueda]);

  const pub = seleccionId ? todas.find((p) => p.id === seleccionId) : undefined;
  const autor = pub ? usuarios.find((u) => u.id === pub.autorId) : undefined;

  const abrir = (id: string): void => {
    setSeleccionId(id);
    setCriterios(CRITERIOS.map(() => false));
    setMotivo('');
    setError('');
  };

  const aprobar = (): void => {
    if (!pub) return;
    moderar(pub.id, 'Aprobada');
    setSeleccionId(null);
    mostrar(`"${pub.titulo}" aprobada: ya es visible para la comunidad.`);
  };

  const rechazar = (): void => {
    if (!pub) return;
    if (motivo.trim().length < 10) {
      setError('Escribe el motivo del rechazo (mínimo 10 caracteres). Se lo mostraremos al autor.');
      return;
    }
    moderar(pub.id, 'Rechazada', motivo.trim());
    setSeleccionId(null);
    mostrar(`"${pub.titulo}" rechazada. El autor fue notificado.`);
  };

  const chip = (valor: FiltroRevision, etiqueta: string, n: number) => (
    <button key={valor} type="button" className={'rx-chip' + (filtro === valor ? ' activo' : '')} onClick={() => setFiltro(valor)}>
      {etiqueta} ({n})
    </button>
  );

  return (
    <div className="container-page">
      <div className="rx-head">
        <div>
          <h1>Revisión de publicaciones</h1>
          <p className="text-muted">Ninguna publicación es visible para la comunidad hasta que tú la apruebes</p>
        </div>
      </div>

      <div className="rx-chips">
        {chip('Pendiente', 'Por revisar', conteo.Pendiente)}
        {chip('Aprobada', 'Aprobadas', conteo.Aprobada)}
        {chip('Rechazada', 'Rechazadas', conteo.Rechazada)}
        {chip('todas', 'Todas', conteo.todas)}
      </div>

      <div className="card rx-toolbar">
        <div className="form-field rx-buscar">
          <label htmlFor="busquedaPub">Buscar</label>
          <input id="busquedaPub" type="text" placeholder="Título o autor..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </div>
        <div className="form-field" style={{ minWidth: 190 }}>
          <label htmlFor="limitePub">Máx. publicaciones activas por usuario</label>
          <input id="limitePub" type="number" min={1} max={50} value={limite} onChange={(e) => cambiarLimite(Number(e.target.value))} />
        </div>
        <div className="form-field">
          <label htmlFor="tipoPub">Tipo</label>
          <select id="tipoPub" value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value as 'todos' | 'Trueque' | 'Donación')}>
            <option value="todos">Todos</option>
            <option value="Trueque">Trueque</option>
            <option value="Donación">Donación</option>
          </select>
        </div>
      </div>

      <div className="card rx-tabla-wrap">
        <table className="rx-tabla">
          <thead>
            <tr>
              <th>Publicación</th>
              <th>Autor</th>
              <th>Tipo</th>
              <th>Sede</th>
              <th>Revisión</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtradas.map((p) => {
              const a = usuarios.find((u) => u.id === p.autorId);
              return (
                <tr key={p.id}>
                  <td>
                    <div className="rx-celda-usuario">
                      <span className="rx-avatar" style={{ background: p.colorFondo, width: 38, height: 38, fontSize: 19, borderRadius: 10 }}>
                        {p.icono}
                      </span>
                      <div>
                        <strong>{p.titulo}</strong>
                        <small>{p.publicadaHace}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="rx-celda-usuario" style={{ minWidth: 0 }}>
                      <Avatar iniciales={a?.iniciales ?? p.autorIniciales} color={a?.colorAvatar ?? p.autorColor} tamano={28} />
                      <div>
                        <strong>{a?.nombre ?? p.autorNombre}</strong>
                        <small>{ETIQUETA_ROL[p.autorRol]}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <Badge estado={p.tipo} />
                  </td>
                  <td>{p.sede}</td>
                  <td>
                    <Badge estado={p.revision} conPunto />
                  </td>
                  <td>
                    <Badge estado={p.estado} />
                  </td>
                  <td>
                    <button type="button" className={'btn btn-sm ' + (p.revision === 'Pendiente' ? 'btn-primary' : 'btn-outline')} onClick={() => abrir(p.id)}>
                      {p.revision === 'Pendiente' ? 'Revisar' : 'Ver detalle'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtradas.length === 0 && (
          <div className="rx-vacio">
            <strong>{filtro === 'Pendiente' ? 'No hay publicaciones por revisar 🎉' : 'Sin resultados'}</strong>
            {filtro === 'Pendiente' ? 'Todo está al día.' : 'Ninguna publicación coincide con los filtros.'}
          </div>
        )}
      </div>

      {pub && (
        <Modal titulo="Revisar publicación" icono="🕵️" ancho={680} onCerrar={() => setSeleccionId(null)}>
          <div className="rx-fila" style={{ padding: 0, marginBottom: 16 }}>
            <div className="rx-avatar" style={{ background: pub.colorFondo, width: 56, height: 56, fontSize: 28, borderRadius: 14 }}>
              {pub.icono}
            </div>
            <div className="rx-fila-main">
              <h3 style={{ fontSize: 17 }}>{pub.titulo}</h3>
              <div className="flex gap-2" style={{ marginTop: 6, flexWrap: 'wrap' }}>
                <Badge estado={pub.tipo} />
                <Badge estado={pub.revision} conPunto />
                <Badge estado={pub.estado} />
              </div>
            </div>
          </div>

          <div className="rx-modal-bloque">
            <h4>Descripción</h4>
            <p style={{ fontSize: 14, lineHeight: 1.6 }}>{pub.descripcion}</p>
            {pub.queEspera && (
              <p style={{ fontSize: 13.5, marginTop: 8 }}>
                <strong>Espera a cambio:</strong> {pub.queEspera}
              </p>
            )}
          </div>

          <div className="rx-modal-bloque">
            <h4>Fotos ({pub.fotos?.length ?? 0})</h4>
            {(pub.fotos?.length ?? 0) > 0 ? (
              <div className="rx-galeria" style={{ marginBottom: 0 }}>
                {pub.fotos?.map((f, i) => (
                  <img key={i} src={f} alt={`Foto ${i + 1}`} />
                ))}
              </div>
            ) : (
              <p className="text-muted" style={{ fontSize: 13.5 }}>Sin fotos. Considera pedir al autor que agregue una para dar confianza.</p>
            )}
          </div>

          <dl className="rx-kv">
            <div><dt>Categoría</dt><dd>{pub.categoria}</dd></div>
            <div><dt>Sede</dt><dd>{pub.sede}</dd></div>
            <div><dt>Publicada</dt><dd>{pub.publicadaHace.replace('Publicada ', '')}</dd></div>
            <div><dt>Vistas</dt><dd>{pub.vistas}</dd></div>
            {pub.tipo === 'Donación' && (
              <>
                <div><dt>Unidades</dt><dd>{pub.cantidad} de {pub.cantidadTotal} disponibles</dd></div>
                <div><dt>Condición</dt><dd>{pub.condicion ?? 'No indicada'}</dd></div>
              </>
            )}
          </dl>

          <div className="rx-modal-bloque">
            <h4>Autor</h4>
            <div className="rx-celda-usuario">
              <Avatar iniciales={autor?.iniciales ?? pub.autorIniciales} color={autor?.colorAvatar ?? pub.autorColor} tamano={40} />
              <div>
                <strong>{autor?.nombre ?? pub.autorNombre}</strong>
                <small>
                  {ETIQUETA_ROL[pub.autorRol]} · {autor?.sede ?? pub.sede} · cuenta {autor?.estadoCuenta.toLowerCase() ?? 'activa'}
                </small>
              </div>
            </div>
          </div>

          {(pub.propuestas.length > 0 || (pub.solicitudes?.length ?? 0) > 0) && (
            <div className="rx-modal-bloque">
              <h4>{pub.tipo === 'Donación' ? 'Solicitudes de aprendices' : 'Propuestas recibidas'}</h4>
              {pub.tipo === 'Donación'
                ? (pub.solicitudes ?? []).map((s) => (
                    <div className="rx-cola" key={s.id}>
                      <Avatar iniciales={s.iniciales} color={s.color} tamano={30} />
                      <div className="rx-cola-info">
                        <strong>{s.nombre}</strong>
                        <span>{s.programa} · {s.fecha}</span>
                      </div>
                      <Badge estado={s.estado} />
                    </div>
                  ))
                : pub.propuestas.map((pr) => (
                    <div className="rx-cola" key={pr.id}>
                      <Avatar iniciales={pr.iniciales} color={pr.colorAvatar} tamano={30} />
                      <div className="rx-cola-info">
                        <strong>{pr.nombre}</strong>
                        <span>Ofrece: {pr.ofrece}</span>
                      </div>
                    </div>
                  ))}
            </div>
          )}

          {pub.revisadaPor && (
            <div className={'rx-alerta ' + (pub.revision === 'Rechazada' ? 'rx-alerta-danger' : 'rx-alerta-info')}>
              <span>{pub.revision === 'Rechazada' ? '⛔' : '✅'}</span>
              <span>
                {pub.revision} por <strong>{pub.revisadaPor}</strong> el {pub.fechaRevision}.
                {pub.motivoRevision && <> Motivo: {pub.motivoRevision}</>}
              </span>
            </div>
          )}

          {pub.revision !== 'Aprobada' && (
            <div className="rx-modal-bloque">
              <h4>Lista de verificación</h4>
              <div className="rx-checklist">
                {CRITERIOS.map((c, i) => (
                  <label key={c}>
                    <input
                      type="checkbox"
                      checked={criterios[i]}
                      onChange={(e) => setCriterios((prev) => prev.map((v, j) => (j === i ? e.target.checked : v)))}
                    />
                    <span>{c}</span>
                  </label>
                ))}
              </div>
              {error && <div className="rx-alerta rx-alerta-danger" style={{ marginTop: 12, marginBottom: 0 }}>{error}</div>}
              <div className="form-field" style={{ marginTop: 14, marginBottom: 0 }}>
                <label htmlFor="motivoRev">Motivo del rechazo (obligatorio solo si rechazas)</label>
                <textarea id="motivoRev" rows={2} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Qué debe corregir el autor para volver a publicar." />
              </div>
            </div>
          )}

          <div className="rx-acciones">
            <button type="button" className="btn btn-ghost" onClick={() => setSeleccionId(null)}>
              Cerrar
            </button>
            {pub.revision === 'Aprobada' && pub.estado === 'Activa' && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  pausar(pub.id);
                  mostrar('Publicación pausada: dejó de ser visible.');
                }}
              >
                ⏸ Pausar publicación
              </button>
            )}
            {pub.revision === 'Aprobada' && pub.estado === 'Pausada' && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  reactivar(pub.id);
                  mostrar('Publicación reactivada.');
                }}
              >
                ▶ Reactivar
              </button>
            )}
            {pub.revision !== 'Aprobada' && (
              <>
                {pub.revision !== 'Rechazada' && (
                  <button type="button" className="btn btn-outline-danger" onClick={rechazar}>
                    Rechazar
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!criterios.every(Boolean)}
                  title={criterios.every(Boolean) ? undefined : 'Marca los tres criterios para aprobar.'}
                  onClick={aprobar}
                >
                  ✓ {pub.revision === 'Rechazada' ? 'Aprobar de todas formas' : 'Aprobar'}
                </button>
              </>
            )}
          </div>
        </Modal>
      )}

      {aviso && <div className="rx-toast">{aviso}</div>}
    </div>
  );
}
