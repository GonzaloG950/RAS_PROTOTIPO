import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Badge } from '../../components/shared/Badge';
import { Avatar } from '../../components/shared/Avatar';
import { Modal } from '../../components/shared/Modal';
import { usePqr } from '../../context/PqrContext';
import { useUsuarios } from '../../context/UsuariosContext';
import { useReportes } from '../../context/ReportesContext';
import { usePublicaciones } from '../../context/PublicacionesContext';
import type { Reporte } from '../../types/reporte';
import { useAviso } from '../../hooks/useAviso';
import { useAuditoria } from '../../context/AuditoriaContext';
import { ETIQUETA_ROL } from '../../types/usuario';
import type { EstadoPqr } from '../../types/pqr';

type Filtro = 'todas' | EstadoPqr;

/** Atención de peticiones, quejas y reclamos de toda la plataforma. */
export function AdminPqr() {
  const { todas, pasarARevision, responder } = usePqr();
  const { usuarios, actualizar } = useUsuarios();
  const { reportes, resolver } = useReportes();
  const { pausar } = usePublicaciones();
  const { registrar } = useAuditoria();
  const { aviso, mostrar } = useAviso();
  const [params, setParams] = useSearchParams();
  const vista = params.get('tab') === 'reportes' ? 'reportes' : 'pqr';
  const [reporteSel, setReporteSel] = useState<Reporte | null>(null);
  const [notaReporte, setNotaReporte] = useState('');
  const [errorReporte, setErrorReporte] = useState('');

  const abrirReporte = (r: Reporte): void => {
    setReporteSel(r);
    setNotaReporte('');
    setErrorReporte('');
  };

  /** Resuelve un reporte; si hay sanción, la aplica a la publicación o a la cuenta reportada. */
  const resolverReporte = (decision: 'descartar' | 'pausar' | 'suspender'): void => {
    if (!reporteSel) return;
    if (notaReporte.trim().length < 10) {
      setErrorReporte('Escribe una nota con tu decisión (mínimo 10 caracteres). Queda en la bitácora.');
      return;
    }
    if (decision === 'pausar') pausar(reporteSel.objetivoId);
    if (decision === 'suspender') {
      actualizar(reporteSel.objetivoId, { estadoCuenta: 'Suspendido' });
      registrar({ tipo: 'usuario', accion: 'Cuenta suspendida', detalle: `${reporteSel.objetivoNombre} · por reporte: ${reporteSel.motivo}` });
    }
    resolver(reporteSel.id, decision === 'descartar' ? 'Descartado' : 'Atendido', notaReporte.trim());
    setReporteSel(null);
    mostrar('Reporte resuelto.');
  };

  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [seleccionId, setSeleccionId] = useState<string | null>(null);
  const [respuesta, setRespuesta] = useState('');
  const [error, setError] = useState('');

  const lista = todas.filter((p) => filtro === 'todas' || p.estado === filtro);
  const pqr = seleccionId ? todas.find((p) => p.id === seleccionId) : undefined;
  const conteo = (e: EstadoPqr): number => todas.filter((p) => p.estado === e).length;

  const abrir = (id: string): void => {
    setSeleccionId(id);
    setRespuesta('');
    setError('');
  };

  const enviarRespuesta = (): void => {
    if (!pqr) return;
    if (respuesta.trim().length < 20) {
      setError('La respuesta debe tener al menos 20 caracteres para que sea útil.');
      return;
    }
    responder(pqr.id, respuesta.trim());
    setSeleccionId(null);
    mostrar(`${pqr.referencia} resuelta. ${pqr.autorNombre} fue notificado.`);
  };

  const chip = (valor: Filtro, etiqueta: string, n: number) => (
    <button key={valor} type="button" className={'rx-chip' + (filtro === valor ? ' activo' : '')} onClick={() => setFiltro(valor)}>
      {etiqueta} ({n})
    </button>
  );

  return (
    <div className="container-page">
      <div className="rx-head">
        <div>
          <h1>PQR de la plataforma</h1>
          <p className="text-muted">Peticiones, quejas y reclamos radicados por aprendices y donantes</p>
        </div>
      </div>

      <div className="rx-tabs">
        <button type="button" className={'rx-tab' + (vista === 'pqr' ? ' activo' : '')} onClick={() => setParams({}, { replace: true })}>
          PQR <span className="rx-tab-n">{todas.length}</span>
        </button>
        <button type="button" className={'rx-tab' + (vista === 'reportes' ? ' activo' : '')} onClick={() => setParams({ tab: 'reportes' }, { replace: true })}>
          Reportes <span className={'rx-tab-n' + (reportes.some((r) => r.estado === 'Pendiente') ? ' alerta' : '')}>{reportes.length}</span>
        </button>
      </div>

      {vista === 'reportes' && (
        <>
          {reportes.length === 0 ? (
            <div className="card rx-vacio"><strong>No hay reportes</strong></div>
          ) : (
            <div className="rx-lista">
              {reportes.map((r) => (
                <div className="card rx-fila" key={r.id}>
                  <div className="rx-avatar" style={{ background: '#fee2e2', width: 40, height: 40, fontSize: 18 }}>🚩</div>
                  <div className="rx-fila-main">
                    <div className="flex items-center justify-between gap-2" style={{ flexWrap: 'wrap' }}>
                      <h3>{r.tipo}: {r.objetivoNombre}</h3>
                      <Badge estado={r.estado === 'Pendiente' ? 'Pendiente' : r.estado === 'Atendido' ? 'Aprobada' : 'Cerrada'} conPunto />
                    </div>
                    <div className="rx-fila-meta">
                      <span><strong>{r.motivo}</strong></span>
                      <span>· Reporta {r.reportanteNombre}</span>
                      <span>· {r.fecha}</span>
                    </div>
                    {r.descripcion && <p className="rx-cita">{r.descripcion}</p>}
                    {r.resolucion && <p className="rx-cita rx-cita-motivo">Resolución: {r.resolucion}</p>}
                    {r.estado === 'Pendiente' && (
                      <div className="rx-fila-acciones">
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => abrirReporte(r)}>Atender</button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {vista === 'pqr' && <>
      <div className="rx-chips">
        {chip('todas', 'Todas', todas.length)}
        {chip('Radicada', 'Radicadas', conteo('Radicada'))}
        {chip('En revisión', 'En revisión', conteo('En revisión'))}
        {chip('Resuelta', 'Resueltas', conteo('Resuelta'))}
      </div>

      {lista.length === 0 ? (
        <div className="card rx-vacio">
          <strong>No hay PQR en este estado</strong>
        </div>
      ) : (
        <div className="rx-lista">
          {lista.map((p) => {
            const autor = usuarios.find((u) => u.id === p.autorId);
            return (
              <div className="card rx-fila" key={p.id}>
                <Avatar iniciales={autor?.iniciales ?? '?'} color={autor?.colorAvatar ?? '#94a3b8'} tamano={40} />
                <div className="rx-fila-main">
                  <div className="flex items-center justify-between gap-2" style={{ flexWrap: 'wrap' }}>
                    <h3>{p.asunto}</h3>
                    <div className="flex gap-2">
                      <Badge estado={p.tipo} />
                      <Badge estado={p.estado} conPunto />
                    </div>
                  </div>
                  <div className="rx-fila-meta">
                    <span><strong>{p.referencia}</strong></span>
                    <span>· {p.autorNombre} ({ETIQUETA_ROL[p.autorRol].toLowerCase()})</span>
                    <span>· {p.fechaRadicada}</span>
                  </div>
                  <div className="rx-fila-acciones">
                    <button type="button" className={'btn btn-sm ' + (p.estado === 'Resuelta' ? 'btn-outline' : 'btn-primary')} onClick={() => abrir(p.id)}>
                      {p.estado === 'Resuelta' ? 'Ver detalle' : 'Atender'}
                    </button>
                    {p.estado === 'Radicada' && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          pasarARevision(p.id);
                          mostrar(`${p.referencia} pasó a revisión.`);
                        }}
                      >
                        Pasar a revisión
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      </>}

      {reporteSel && (
        <Modal titulo="Atender reporte" icono="🚩" ancho={520} onCerrar={() => setReporteSel(null)}>
          <dl className="rx-kv">
            <div><dt>{reporteSel.tipo} reportado</dt><dd>{reporteSel.objetivoNombre}</dd></div>
            <div><dt>Reportado por</dt><dd>{reporteSel.reportanteNombre}</dd></div>
            <div><dt>Motivo</dt><dd>{reporteSel.motivo}</dd></div>
            <div><dt>Fecha</dt><dd>{reporteSel.fecha}</dd></div>
          </dl>
          {reporteSel.descripcion && <p className="rx-cita">{reporteSel.descripcion}</p>}
          {errorReporte && <div className="rx-alerta rx-alerta-danger" style={{ marginTop: 12 }}>{errorReporte}</div>}
          <div className="form-field" style={{ marginTop: 14 }}>
            <label htmlFor="notaReporte">Decisión y nota</label>
            <textarea id="notaReporte" rows={3} value={notaReporte} onChange={(e) => setNotaReporte(e.target.value)} placeholder="Qué revisaste y qué decides." />
          </div>
          <div className="rx-acciones">
            <button type="button" className="btn btn-ghost" onClick={() => setReporteSel(null)}>Cancelar</button>
            <button type="button" className="btn btn-outline" onClick={() => resolverReporte('descartar')}>Descartar</button>
            {reporteSel.tipo === 'Publicación' && (
              <button type="button" className="btn btn-outline-danger" onClick={() => resolverReporte('pausar')}>Pausar publicación</button>
            )}
            {reporteSel.tipo === 'Usuario' && usuarios.some((u) => u.id === reporteSel.objetivoId) && (
              <button type="button" className="btn btn-outline-danger" onClick={() => resolverReporte('suspender')}>Suspender cuenta</button>
            )}
          </div>
        </Modal>
      )}

      {pqr && (
        <Modal titulo={pqr.referencia} icono="📮" ancho={580} onCerrar={() => setSeleccionId(null)}>
          <div className="flex gap-2" style={{ marginBottom: 14, flexWrap: 'wrap' }}>
            <Badge estado={pqr.tipo} />
            <Badge estado={pqr.estado} conPunto />
          </div>
          <h3 style={{ fontSize: 16, marginBottom: 8 }}>{pqr.asunto}</h3>
          <dl className="rx-kv">
            <div><dt>Radicada por</dt><dd>{pqr.autorNombre} ({ETIQUETA_ROL[pqr.autorRol].toLowerCase()})</dd></div>
            <div><dt>Relacionada con</dt><dd>{pqr.relacionado}</dd></div>
          </dl>
          <div className="rx-modal-bloque">
            <h4>Descripción</h4>
            <p className="rx-cita">{pqr.descripcion}</p>
          </div>
          <div className="rx-modal-bloque">
            <h4>Seguimiento</h4>
            {pqr.timeline.map((e, i) => (
              <div className="rx-cola" key={i}>
                <span className="rx-cola-n cero" style={{ minWidth: 28, height: 28, fontSize: 12 }}>{i + 1}</span>
                <div className="rx-cola-info">
                  <strong>{e.texto}</strong>
                  <span>{e.fecha}</span>
                </div>
              </div>
            ))}
          </div>

          {pqr.estado === 'Resuelta' ? (
            <div className="rx-alerta rx-alerta-info">
              <span>✅</span>
              <span>
                <strong>Respuesta enviada:</strong> {pqr.respuesta}
              </span>
            </div>
          ) : (
            <>
              {error && <div className="rx-alerta rx-alerta-danger">{error}</div>}
              <div className="form-field">
                <label htmlFor="respuestaPqr">Respuesta para {pqr.autorNombre}</label>
                <textarea id="respuestaPqr" rows={4} value={respuesta} onChange={(e) => setRespuesta(e.target.value)} placeholder="Escribe una respuesta clara y, si aplica, los pasos a seguir." />
              </div>
            </>
          )}

          <div className="rx-acciones">
            <button type="button" className="btn btn-ghost" onClick={() => setSeleccionId(null)}>
              Cerrar
            </button>
            {pqr.estado === 'Radicada' && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  pasarARevision(pqr.id);
                  mostrar(`${pqr.referencia} pasó a revisión.`);
                }}
              >
                Pasar a revisión
              </button>
            )}
            {pqr.estado !== 'Resuelta' && (
              <button type="button" className="btn btn-primary" onClick={enviarRespuesta}>
                Responder y resolver
              </button>
            )}
          </div>
        </Modal>
      )}

      {aviso && <div className="rx-toast">{aviso}</div>}
    </div>
  );
}
