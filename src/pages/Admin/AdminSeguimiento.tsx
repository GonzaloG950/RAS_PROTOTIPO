import { useMemo, useState } from 'react';
import { Badge } from '../../components/shared/Badge';
import { Avatar } from '../../components/shared/Avatar';
import { Modal } from '../../components/shared/Modal';
import { StatCard } from '../../components/shared/StatCard';
import { useAuditoria } from '../../context/AuditoriaContext';
import { usePublicaciones } from '../../context/PublicacionesContext';
import { useTrueques } from '../../context/TruequesContext';
import { TRUEQUES_PLATAFORMA_MOCK } from '../../data/mockRoles';
import { USUARIO_ACTUAL } from '../../data/mockData';
import type { TruequePlataforma } from '../../types/seguimiento';
import type { TipoEvento } from '../../types/auditoria';
import { ETIQUETA_ROL } from '../../types/usuario';
import { ETIQUETA_EVENTO, ICONO_EVENTO, PASOS_TRUEQUE } from './utilsAdmin';
import { useUsuarios } from '../../context/UsuariosContext';
import { usePqr } from '../../context/PqrContext';
import { useReportes } from '../../context/ReportesContext';
import { descargarBlob, exportarXlsx } from '../../utils/exportar';
import { ahora } from '../../utils/fechas';

type Pestana = 'trueques' | 'donaciones' | 'bitacora' | 'exportar';
type FiltroTrueque = 'todos' | 'proceso' | 'Completado' | 'Cancelado' | 'incidencias';

function descargarCsv(nombre: string, filas: string[][]): void {
  const contenido = filas.map((f) => f.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob(['\ufeff' + contenido], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

/** Seguimiento general: trueques, donaciones y bitácora de todo lo que ocurre en RAS. */
export function AdminSeguimiento() {
  const [tab, setTab] = useState<Pestana>('trueques');
  const { trueques } = useTrueques();
  const { todas } = usePublicaciones();
  const { eventos, registrar } = useAuditoria();
  const { usuarios } = useUsuarios();
  const { todas: pqrs } = usePqr();
  const { reportes } = useReportes();
  const [mensajeExport, setMensajeExport] = useState('');

  /* ---------------- Trueques ---------------- */
  const truequesPlataforma = useMemo<TruequePlataforma[]>(
    () => [
      ...trueques.map((t) => ({
        id: t.id,
        aprendizA: USUARIO_ACTUAL.nombre,
        aprendizB: t.contraparteNombre,
        articuloA: `${t.ofreces.icono} ${t.ofreces.nombre}`,
        articuloB: `${t.recibes.icono} ${t.recibes.nombre}`,
        sede: t.contraparteSede,
        pasoActual: t.pasoActual,
        estado: t.estado,
        actualizado: t.actualizado,
        evidencia: !!t.evidenciaSubida,
        incidencia: t.motivoCancelacion
      })),
      ...TRUEQUES_PLATAFORMA_MOCK
    ],
    [trueques]
  );

  const [filtroT, setFiltroT] = useState<FiltroTrueque>('todos');
  const [truequeId, setTruequeId] = useState<string | null>(null);

  const enProceso = (t: TruequePlataforma): boolean => ['En curso', 'Negociando', 'Esperando respuesta'].includes(t.estado);
  const truequesFiltrados = truequesPlataforma.filter((t) => {
    if (filtroT === 'proceso') return enProceso(t);
    if (filtroT === 'incidencias') return !!t.incidencia;
    if (filtroT === 'Completado' || filtroT === 'Cancelado') return t.estado === filtroT;
    return true;
  });
  const trueque = truequeId ? truequesPlataforma.find((t) => t.id === truequeId) : undefined;

  const chipT = (valor: FiltroTrueque, etiqueta: string, n: number) => (
    <button key={valor} type="button" className={'rx-chip' + (filtroT === valor ? ' activo' : '')} onClick={() => setFiltroT(valor)}>
      {etiqueta} ({n})
    </button>
  );

  /* ---------------- Donaciones ---------------- */
  const donaciones = todas.filter((p) => p.tipo === 'Donación' && p.autorRol === 'donante');
  const solicitudes = donaciones.flatMap((p) => p.solicitudes ?? []);
  const unidadesPublicadas = donaciones.filter((p) => p.revision === 'Aprobada').reduce((a, p) => a + (p.cantidadTotal ?? 0), 0);
  const entregadas = solicitudes.filter((s) => s.estado === 'Entregada');
  const beneficiados = new Set(entregadas.map((s) => s.aprendizId)).size;
  const [donacionId, setDonacionId] = useState<string | null>(null);
  const donacion = donacionId ? donaciones.find((p) => p.id === donacionId) : undefined;

  /* ---------------- Bitácora ---------------- */
  const [tipoEvento, setTipoEvento] = useState<'todos' | TipoEvento>('todos');
  const [busqueda, setBusqueda] = useState('');
  const eventosFiltrados = eventos.filter((e) => {
    const texto = busqueda.trim().toLowerCase();
    return (
      (tipoEvento === 'todos' || e.tipo === tipoEvento) &&
      (!texto || `${e.actor} ${e.accion} ${e.detalle}`.toLowerCase().includes(texto))
    );
  });

  const ultimaCopia = eventos.find((e) => e.accion === 'Copia de seguridad manual');

  const exportarListado = async (cual: 'usuarios' | 'publicaciones' | 'trueques' | 'pqr'): Promise<void> => {
    try {
      if (cual === 'usuarios') {
        await exportarXlsx('usuarios-ras', [{ nombre: 'Usuarios', columnas: ['Nombre', 'Correo', 'Rol', 'Estado', 'Programa / organización', 'Sede', 'Última conexión'], filas: usuarios.map((u) => [u.nombre, u.correo, ETIQUETA_ROL[u.rol], u.estadoCuenta, u.programa, u.sede, u.ultimaConexion ?? '']) }]);
      } else if (cual === 'publicaciones') {
        await exportarXlsx('publicaciones-ras', [{ nombre: 'Publicaciones', columnas: ['Título', 'Tipo', 'Categoría', 'Sede', 'Autor', 'Revisión', 'Estado', 'Vistas'], filas: todas.map((p) => [p.titulo, p.tipo, p.categoria, p.sede, p.autorNombre, p.revision, p.estado, p.vistas]) }]);
      } else if (cual === 'trueques') {
        await exportarXlsx('trueques-ras', [{ nombre: 'Trueques', columnas: ['Aprendiz A', 'Aprendiz B', 'Artículo A', 'Artículo B', 'Sede', 'Paso', 'Estado', 'Evidencia', 'Incidencia'], filas: truequesPlataforma.map((t) => [t.aprendizA, t.aprendizB, t.articuloA, t.articuloB, t.sede, t.pasoActual, t.estado, t.evidencia ? 'Sí' : 'No', t.incidencia ?? '']) }]);
      } else {
        await exportarXlsx('pqr-ras', [
          { nombre: 'PQR', columnas: ['Referencia', 'Tipo', 'Asunto', 'Radicada por', 'Estado', 'Fecha'], filas: pqrs.map((q) => [q.referencia, q.tipo, q.asunto, q.autorNombre, q.estado, q.fechaRadicada]) },
          { nombre: 'Reportes', columnas: ['Tipo', 'Objetivo', 'Motivo', 'Reporta', 'Estado', 'Fecha'], filas: reportes.map((r) => [r.tipo, r.objetivoNombre, r.motivo, r.reportanteNombre, r.estado, r.fecha]) }
        ]);
      }
      registrar({ tipo: 'sistema', accion: 'Exportación a Excel', detalle: `Listado de ${cual}.` });
      setMensajeExport('Archivo .xlsx generado.');
    } catch {
      setMensajeExport('No se pudo generar el archivo. Inténtalo de nuevo.');
    }
  };

  /** RF40 · Copia manual. En el prototipo se descarga un JSON (sin contraseñas); en producción la hace el servidor. */
  const crearCopia = (): void => {
    const copia = {
      generada: ahora(),
      usuarios: usuarios.map(({ contrasena: _omitida, ...resto }) => resto),
      publicaciones: todas,
      pqr: pqrs,
      reportes,
      bitacora: eventos
    };
    descargarBlob(new Blob([JSON.stringify(copia, null, 2)], { type: 'application/json' }), 'copia-seguridad-ras.json');
    registrar({ tipo: 'sistema', accion: 'Copia de seguridad manual', detalle: 'Se generó una copia de los datos de la plataforma.' });
    setMensajeExport('Copia de seguridad generada y registrada en la bitácora.');
  };

  const exportar = (): void => {
    descargarCsv('bitacora-ras.csv', [
      ['Fecha', 'Actor', 'Rol', 'Tipo', 'Acción', 'Detalle'],
      ...eventosFiltrados.map((e) => [e.fecha, e.actor, e.rolActor === 'sistema' ? 'Sistema' : ETIQUETA_ROL[e.rolActor], ETIQUETA_EVENTO[e.tipo], e.accion, e.detalle])
    ]);
  };

  return (
    <div className="container-page">
      <div className="rx-head">
        <div>
          <h1>Seguimiento</h1>
          <p className="text-muted">Trueques, donaciones y bitácora de todo lo que ocurre en la plataforma</p>
        </div>
      </div>

      <div className="rx-tabs">
        <button type="button" className={'rx-tab' + (tab === 'trueques' ? ' activo' : '')} onClick={() => setTab('trueques')}>
          Trueques <span className="rx-tab-n">{truequesPlataforma.length}</span>
        </button>
        <button type="button" className={'rx-tab' + (tab === 'donaciones' ? ' activo' : '')} onClick={() => setTab('donaciones')}>
          Donaciones <span className="rx-tab-n">{donaciones.length}</span>
        </button>
        <button type="button" className={'rx-tab' + (tab === 'bitacora' ? ' activo' : '')} onClick={() => setTab('bitacora')}>
          Bitácora <span className="rx-tab-n">{eventos.length}</span>
        </button>
        <button type="button" className={'rx-tab' + (tab === 'exportar' ? ' activo' : '')} onClick={() => setTab('exportar')}>
          Exportar y respaldo
        </button>
      </div>

      {/* ------------------------------------------------------- Trueques */}
      {tab === 'trueques' && (
        <>
          <div className="rx-chips">
            {chipT('todos', 'Todos', truequesPlataforma.length)}
            {chipT('proceso', 'En proceso', truequesPlataforma.filter(enProceso).length)}
            {chipT('Completado', 'Completados', truequesPlataforma.filter((t) => t.estado === 'Completado').length)}
            {chipT('Cancelado', 'Cancelados', truequesPlataforma.filter((t) => t.estado === 'Cancelado').length)}
            {chipT('incidencias', '⚠️ Con incidencias', truequesPlataforma.filter((t) => t.incidencia).length)}
          </div>
          <div className="card rx-tabla-wrap">
            <table className="rx-tabla">
              <thead>
                <tr>
                  <th>Aprendices</th>
                  <th>Artículos</th>
                  <th>Progreso</th>
                  <th>Estado</th>
                  <th>Evidencia</th>
                  <th>Actualizado</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {truequesFiltrados.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <strong>{t.aprendizA}</strong>
                      <br />
                      <small className="text-muted">⇄ {t.aprendizB} · {t.sede}</small>
                    </td>
                    <td>
                      <div>{t.articuloA}</div>
                      <small className="text-muted">por {t.articuloB}</small>
                    </td>
                    <td>
                      <div className="rx-barra"><span style={{ width: `${(t.pasoActual / 5) * 100}%` }} /></div>
                      <small className="text-muted">Paso {t.pasoActual} de 5</small>
                    </td>
                    <td>
                      <Badge estado={t.estado} conPunto />
                      {t.incidencia && <div style={{ fontSize: 12, marginTop: 4 }}>⚠️ Incidencia</div>}
                    </td>
                    <td>{t.evidencia ? '✅' : '—'}</td>
                    <td>{t.actualizado}</td>
                    <td>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setTruequeId(t.id)}>
                        Ver
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {truequesFiltrados.length === 0 && <div className="rx-vacio"><strong>Sin trueques en este filtro</strong></div>}
          </div>
        </>
      )}

      {/* ------------------------------------------------------- Donaciones */}
      {tab === 'donaciones' && (
        <>
          <div className="rx-kpis">
            <StatCard icono="📦" valor={unidadesPublicadas} etiqueta="Unidades publicadas" className="card" />
            <StatCard icono="✅" valor={entregadas.length} etiqueta="Entregadas" className="card" />
            <StatCard icono="⏳" valor={solicitudes.filter((s) => s.estado === 'Pendiente').length} etiqueta="Solicitudes por atender" className="card" />
            <StatCard icono="🎓" valor={beneficiados} etiqueta="Aprendices beneficiados" className="card" />
          </div>
          <div className="card rx-tabla-wrap">
            <table className="rx-tabla">
              <thead>
                <tr>
                  <th>Donación</th>
                  <th>Donante</th>
                  <th>Revisión</th>
                  <th>Unidades</th>
                  <th>Solicitudes (pend. / aprob. / entreg.)</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {donaciones.map((p) => {
                  const s = p.solicitudes ?? [];
                  const n = (e: string): number => s.filter((x) => x.estado === e).length;
                  return (
                    <tr key={p.id}>
                      <td><strong>{p.icono} {p.titulo}</strong><br /><small className="text-muted">{p.sede}</small></td>
                      <td>{p.autorNombre}</td>
                      <td><Badge estado={p.revision} conPunto /></td>
                      <td>{p.cantidad} / {p.cantidadTotal}</td>
                      <td>{n('Pendiente')} / {n('Aprobada')} / {n('Entregada')}</td>
                      <td>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => setDonacionId(p.id)}>
                          Ver solicitudes
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ------------------------------------------------------- Bitácora */}
      {tab === 'bitacora' && (
        <>
          <div className="card rx-toolbar">
            <div className="form-field rx-buscar">
              <label htmlFor="busquedaBit">Buscar en la bitácora</label>
              <input id="busquedaBit" type="text" placeholder="Actor, acción o detalle..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            </div>
            <div className="form-field">
              <label htmlFor="tipoBit">Tipo</label>
              <select id="tipoBit" value={tipoEvento} onChange={(e) => setTipoEvento(e.target.value as 'todos' | TipoEvento)}>
                <option value="todos">Todos</option>
                {(Object.keys(ETIQUETA_EVENTO) as TipoEvento[]).map((t) => (
                  <option key={t} value={t}>{ETIQUETA_EVENTO[t]}</option>
                ))}
              </select>
            </div>
            <button type="button" className="btn btn-outline" onClick={exportar} disabled={eventosFiltrados.length === 0}>
              ⬇ Descargar CSV
            </button>
          </div>
          <div className="card rx-panel">
            {eventosFiltrados.length === 0 ? (
              <div className="rx-vacio"><strong>Sin eventos</strong></div>
            ) : (
              eventosFiltrados.map((e) => (
                <div className="rx-evento" key={e.id}>
                  <span className="rx-evento-icono">{ICONO_EVENTO[e.tipo]}</span>
                  <div>
                    <strong>{e.accion}</strong>
                    <p>{e.detalle}</p>
                    <small>
                      {e.actor} ({e.rolActor === 'sistema' ? 'sistema' : ETIQUETA_ROL[e.rolActor].toLowerCase()}) · {e.fecha}
                    </small>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {tab === 'exportar' && (
        <>
          <div className="card rx-panel" style={{ marginBottom: 20 }}>
            <h3>📊 Exportar a Excel (.xlsx)</h3>
            <p className="text-muted" style={{ fontSize: 13.5, marginBottom: 14 }}>Descarga los listados de la plataforma para informes y seguimiento.</p>
            <div className="rx-fila-acciones" style={{ marginTop: 0 }}>
              <button type="button" className="btn btn-outline" onClick={() => void exportarListado('usuarios')}>Usuarios</button>
              <button type="button" className="btn btn-outline" onClick={() => void exportarListado('publicaciones')}>Publicaciones</button>
              <button type="button" className="btn btn-outline" onClick={() => void exportarListado('trueques')}>Trueques</button>
              <button type="button" className="btn btn-outline" onClick={() => void exportarListado('pqr')}>PQR y reportes</button>
            </div>
          </div>
          <div className="card rx-panel">
            <h3>💾 Copia de seguridad</h3>
            <p className="text-muted" style={{ fontSize: 13.5, marginBottom: 14 }}>
              La copia automática diaria la hace el servidor. Aquí puedes generar una copia manual en cualquier momento.
              {ultimaCopia ? ` Última copia manual: ${ultimaCopia.fecha}.` : ' Aún no hay copias manuales registradas.'}
            </p>
            <button type="button" className="btn btn-primary" onClick={crearCopia}>Crear copia ahora</button>
          </div>
          {mensajeExport && <div className="rx-alerta rx-alerta-info" style={{ marginTop: 16 }}><span>ℹ️</span><span>{mensajeExport}</span></div>}
        </>
      )}

      {trueque && (
        <Modal titulo={`Trueque ${trueque.id}`} icono="🔄" ancho={600} onCerrar={() => setTruequeId(null)}>
          <div className="flex gap-2" style={{ marginBottom: 14 }}>
            <Badge estado={trueque.estado} conPunto />
            <span className="text-muted" style={{ fontSize: 13 }}>{trueque.sede} · {trueque.actualizado}</span>
          </div>
          <dl className="rx-kv">
            <div><dt>Aprendiz A ofrece</dt><dd>{trueque.articuloA}<br /><small>{trueque.aprendizA}</small></dd></div>
            <div><dt>Aprendiz B ofrece</dt><dd>{trueque.articuloB}<br /><small>{trueque.aprendizB}</small></dd></div>
          </dl>
          <div className="rx-modal-bloque">
            <h4>Avance</h4>
            <div className="rx-pasos">
              {PASOS_TRUEQUE.map((p, i) => {
                const n = i + 1;
                const clase = trueque.estado === 'Completado' || n < trueque.pasoActual ? 'hecho' : n === trueque.pasoActual ? 'actual' : '';
                return (
                  <div key={p} className={'rx-paso ' + clase}>
                    <span className="rx-paso-punto">{clase === 'hecho' ? '✓' : n}</span>
                    <span>{p}</span>
                  </div>
                );
              })}
            </div>
            <p className="text-muted" style={{ fontSize: 13, marginTop: 10 }}>
              Evidencia: {trueque.evidencia ? 'subida por los aprendices ✅' : 'aún no subida'}
            </p>
          </div>
          {trueque.incidencia && (
            <div className="rx-alerta rx-alerta-warn"><span>⚠️</span><span>{trueque.incidencia}</span></div>
          )}
          <div className="rx-acciones">
            <button type="button" className="btn btn-outline" onClick={() => setTruequeId(null)}>Cerrar</button>
          </div>
        </Modal>
      )}

      {donacion && (
        <Modal titulo={donacion.titulo} icono="🎁" ancho={600} onCerrar={() => setDonacionId(null)}>
          <p className="text-muted" style={{ fontSize: 13.5, marginBottom: 14 }}>
            Donante: <strong>{donacion.autorNombre}</strong> · {donacion.cantidad} de {donacion.cantidadTotal} unidades disponibles
          </p>
          {(donacion.solicitudes ?? []).length === 0 ? (
            <div className="rx-vacio"><strong>Sin solicitudes todavía</strong></div>
          ) : (
            (donacion.solicitudes ?? []).map((s) => (
              <div className="rx-cola" key={s.id}>
                <Avatar iniciales={s.iniciales} color={s.color} tamano={34} />
                <div className="rx-cola-info">
                  <strong>{s.nombre}</strong>
                  <span>{s.programa} · {s.fecha}{s.fechaEntregaReal ? ` · entregada ${s.fechaEntregaReal}` : ''}</span>
                </div>
                <div className="flex gap-2">
                  <Badge estado={s.prioridad === 'Alta' ? 'Prioridad alta' : 'Prioridad normal'} />
                  <Badge estado={s.estado} />
                </div>
              </div>
            ))
          )}
          <div className="rx-acciones" style={{ marginTop: 14 }}>
            <button type="button" className="btn btn-outline" onClick={() => setDonacionId(null)}>Cerrar</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
