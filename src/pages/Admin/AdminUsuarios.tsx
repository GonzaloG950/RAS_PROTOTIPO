import { useMemo, useState } from 'react';
import { Badge } from '../../components/shared/Badge';
import { Avatar } from '../../components/shared/Avatar';
import { Modal } from '../../components/shared/Modal';
import { useAuth } from '../../context/AuthContext';
import { useUsuarios } from '../../context/UsuariosContext';
import { usePublicaciones } from '../../context/PublicacionesContext';
import { useAuditoria } from '../../context/AuditoriaContext';
import { useAviso } from '../../hooks/useAviso';
import { ETIQUETA_ROL, type Rol, type Usuario } from '../../types/usuario';

const ROLES: Rol[] = ['aprendiz', 'donante', 'administrador'];

const ETAPA_POR_ROL: Record<Rol, string> = {
  aprendiz: 'Etapa lectiva · Activo',
  donante: 'Donante verificado',
  administrador: 'Administrador de la plataforma'
};

type Accion =
  | { tipo: 'rol'; usuario: Usuario; rol: Rol }
  | { tipo: 'resolverRol'; usuario: Usuario; aprobar: boolean }
  | { tipo: 'verificar'; usuario: Usuario; aprobar: boolean }
  | { tipo: 'etapa'; usuario: Usuario; aprobar: boolean }
  | { tipo: 'suspender'; usuario: Usuario }
  | { tipo: 'activar'; usuario: Usuario };

/** Gestión de usuarios: el administrador asigna roles y controla el estado de las cuentas. */
export function AdminUsuarios() {
  const { usuario: yo } = useAuth();
  const { usuarios, actualizar } = useUsuarios();
  const { todas } = usePublicaciones();
  const { registrar } = useAuditoria();
  const { aviso, mostrar } = useAviso();

  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState<'todos' | Rol>('todos');
  const [filtroEstado, setFiltroEstado] = useState<'todos' | 'Activo' | 'Suspendido'>('todos');
  const [accion, setAccion] = useState<Accion | null>(null);
  const [motivo, setMotivo] = useState('');
  const [errorAccion, setErrorAccion] = useState('');
  const [detalleId, setDetalleId] = useState<string | null>(null);

  const solicitudes = usuarios.filter((u) => u.rolSolicitado);
  const verificaciones = usuarios.filter((u) => u.verificacion === 'Pendiente');
  const etapasPorValidar = usuarios.filter((u) => u.rol === 'aprendiz' && !!u.etapaFormativa && u.etapaValidada === false);
  const totalAdmins = usuarios.filter((u) => u.rol === 'administrador' && u.estadoCuenta === 'Activo').length;

  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return usuarios.filter(
      (u) =>
        (!texto || u.nombre.toLowerCase().includes(texto) || u.correo.toLowerCase().includes(texto)) &&
        (filtroRol === 'todos' || u.rol === filtroRol) &&
        (filtroEstado === 'todos' || u.estadoCuenta === filtroEstado)
    );
  }, [usuarios, busqueda, filtroRol, filtroEstado]);

  const detalle = detalleId ? usuarios.find((u) => u.id === detalleId) : undefined;

  const abrirAccion = (nueva: Accion): void => {
    setAccion(nueva);
    setMotivo('');
    setErrorAccion('');
  };

  /** El último administrador activo no puede perder el rol ni ser suspendido. */
  const esUltimoAdmin = (u: Usuario): boolean => u.rol === 'administrador' && u.estadoCuenta === 'Activo' && totalAdmins <= 1;

  const cambiarRol = (u: Usuario, rol: Rol): void => {
    if (rol === u.rol) return;
    abrirAccion({ tipo: 'rol', usuario: u, rol });
  };

  const confirmar = (): void => {
    if (!accion) return;
    const u = accion.usuario;

    if (accion.tipo === 'rol') {
      actualizar(u.id, { rol: accion.rol, rolSolicitado: undefined, etapa: ETAPA_POR_ROL[accion.rol] });
      registrar({
        tipo: 'usuario',
        accion: 'Rol asignado',
        detalle: `${u.nombre}: ${ETIQUETA_ROL[u.rol]} → ${ETIQUETA_ROL[accion.rol]}.`
      });
      mostrar(`${u.nombre} ahora es ${ETIQUETA_ROL[accion.rol].toLowerCase()}.`);
    }

    if (accion.tipo === 'resolverRol') {
      const pedido = u.rolSolicitado ?? 'donante';
      if (accion.aprobar) {
        actualizar(u.id, { rol: pedido, rolSolicitado: undefined, etapa: ETAPA_POR_ROL[pedido] });
        registrar({ tipo: 'usuario', accion: 'Solicitud de rol aprobada', detalle: `${u.nombre} ahora es ${ETIQUETA_ROL[pedido].toLowerCase()}.` });
        mostrar(`Solicitud aprobada: ${u.nombre} ahora es ${ETIQUETA_ROL[pedido].toLowerCase()}.`);
      } else {
        actualizar(u.id, { rolSolicitado: undefined });
        registrar({ tipo: 'usuario', accion: 'Solicitud de rol rechazada', detalle: `${u.nombre} sigue como ${ETIQUETA_ROL[u.rol].toLowerCase()}.` });
        mostrar('Solicitud rechazada.');
      }
    }

    if (accion.tipo === 'verificar') {
      if (accion.aprobar) {
        actualizar(u.id, { verificacion: 'Verificado', motivoVerificacion: undefined });
        registrar({ tipo: 'usuario', accion: 'Identidad verificada', detalle: `${u.nombre} (${u.correo}) pertenece al SENA.` });
        mostrar(`Identidad de ${u.nombre} verificada: ya puede publicar y contactar.`);
      } else {
        if (motivo.trim().length < 10) {
          setErrorAccion('Escribe el motivo del rechazo (mínimo 10 caracteres). El aprendiz lo verá.');
          return;
        }
        actualizar(u.id, { verificacion: 'Rechazada', motivoVerificacion: motivo.trim() });
        registrar({ tipo: 'usuario', accion: 'Verificación de identidad rechazada', detalle: `${u.nombre}: ${motivo.trim()}` });
        mostrar('Verificación rechazada.');
      }
    }

    if (accion.tipo === 'etapa') {
      if (accion.aprobar) {
        actualizar(u.id, { etapaValidada: true });
        registrar({ tipo: 'usuario', accion: 'Etapa formativa validada', detalle: `${u.nombre}: ${u.etapa}.` });
        mostrar(`Etapa de ${u.nombre} validada.`);
      } else {
        if (motivo.trim().length < 10) {
          setErrorAccion('Explica qué debe corregir el aprendiz (mínimo 10 caracteres).');
          return;
        }
        actualizar(u.id, { etapaValidada: undefined, etapaFormativa: undefined, ficha: undefined, etapa: 'Etapa por actualizar' });
        registrar({ tipo: 'usuario', accion: 'Etapa formativa rechazada', detalle: `${u.nombre}: ${motivo.trim()}` });
        mostrar('Datos de etapa rechazados: el aprendiz deberá diligenciarlos de nuevo.');
      }
    }

    if (accion.tipo === 'suspender') {
      if (motivo.trim().length < 10) {
        setErrorAccion('Escribe el motivo de la suspensión (mínimo 10 caracteres). Queda registrado en la bitácora.');
        return;
      }
      actualizar(u.id, { estadoCuenta: 'Suspendido' });
      registrar({ tipo: 'usuario', accion: 'Cuenta suspendida', detalle: `${u.nombre} · ${motivo.trim()}` });
      mostrar(`Cuenta de ${u.nombre} suspendida.`);
    }

    if (accion.tipo === 'activar') {
      actualizar(u.id, { estadoCuenta: 'Activo' });
      registrar({ tipo: 'usuario', accion: 'Cuenta reactivada', detalle: u.nombre });
      mostrar(`Cuenta de ${u.nombre} reactivada.`);
    }

    setAccion(null);
  };

  const tituloAccion = (a: Accion): string => {
    switch (a.tipo) {
      case 'rol': return 'Cambiar rol';
      case 'resolverRol': return a.aprobar ? 'Aprobar solicitud de rol' : 'Rechazar solicitud de rol';
      case 'verificar': return a.aprobar ? 'Verificar identidad' : 'Rechazar verificación';
      case 'etapa': return a.aprobar ? 'Validar etapa formativa' : 'Rechazar etapa formativa';
      case 'suspender': return 'Suspender cuenta';
      case 'activar': return 'Reactivar cuenta';
    }
  };

  const textoAccion = (a: Accion): string => {
    switch (a.tipo) {
      case 'rol':
        return `${a.usuario.nombre} pasará de ${ETIQUETA_ROL[a.usuario.rol].toLowerCase()} a ${ETIQUETA_ROL[a.rol].toLowerCase()}. Su interfaz cambiará la próxima vez que cargue la plataforma.`;
      case 'resolverRol':
        return a.aprobar
          ? `${a.usuario.nombre} pasará a ser ${ETIQUETA_ROL[a.usuario.rolSolicitado ?? 'donante'].toLowerCase()} y podrá publicar donaciones.`
          : `${a.usuario.nombre} seguirá como ${ETIQUETA_ROL[a.usuario.rol].toLowerCase()}.`;
      case 'verificar':
        return a.aprobar
          ? `Confirmas que ${a.usuario.nombre} (${a.usuario.correo}) pertenece al SENA. Podrá publicar y contactar.`
          : `${a.usuario.nombre} seguirá sin poder publicar ni contactar hasta que se aclare su identidad.`;
      case 'etapa':
        return a.aprobar
          ? `Confirmas que ${a.usuario.nombre} está en ${a.usuario.etapa}.`
          : `${a.usuario.nombre} tendrá que diligenciar de nuevo su etapa y ficha.`;
      case 'suspender':
        return `${a.usuario.nombre} no podrá iniciar sesión mientras la cuenta esté suspendida.`;
      case 'activar':
        return `${a.usuario.nombre} podrá volver a iniciar sesión.`;
    }
  };

  const publicacionesDe = (id: string) => todas.filter((p) => p.autorId === id);
  const solicitudesDe = (id: string) => todas.flatMap((p) => p.solicitudes ?? []).filter((s) => s.aprendizId === id);

  return (
    <div className="container-page">
      <div className="rx-head">
        <div>
          <h1>Usuarios y roles</h1>
          <p className="text-muted">Asigna roles, atiende solicitudes y controla el estado de las cuentas</p>
        </div>
      </div>

      {solicitudes.length > 0 && (
        <section className="rx-seccion">
          <h2 className="rx-seccion-titulo">🔑 Solicitudes de rol pendientes ({solicitudes.length})</h2>
          <div className="rx-lista">
            {solicitudes.map((u) => (
              <div className="card rx-fila" key={u.id}>
                <Avatar iniciales={u.iniciales} color={u.colorAvatar} tamano={40} />
                <div className="rx-fila-main">
                  <h4>{u.nombre}</h4>
                  <div className="rx-fila-meta">
                    <span>{u.correo}</span>
                    <span>· Es {ETIQUETA_ROL[u.rol].toLowerCase()}</span>
                    <span>
                      · Pide ser <strong>{ETIQUETA_ROL[u.rolSolicitado ?? 'donante'].toLowerCase()}</strong>
                    </span>
                  </div>
                </div>
                <div className="rx-fila-acciones" style={{ marginTop: 0 }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => abrirAccion({ tipo: 'resolverRol', usuario: u, aprobar: true })}>
                    Aprobar
                  </button>
                  <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => abrirAccion({ tipo: 'resolverRol', usuario: u, aprobar: false })}>
                    Rechazar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {verificaciones.length > 0 && (
        <section className="rx-seccion">
          <h2 className="rx-seccion-titulo">🪪 Identidades por verificar ({verificaciones.length})</h2>
          <div className="rx-lista">
            {verificaciones.map((u) => (
              <div className="card rx-fila" key={u.id}>
                <Avatar iniciales={u.iniciales} color={u.colorAvatar} tamano={40} />
                <div className="rx-fila-main">
                  <h4>{u.nombre}</h4>
                  <div className="rx-fila-meta">
                    <span>{u.correo}</span>
                    <span>· {u.cedula}</span>
                    <span>· {u.programa}</span>
                    <span>· Registro {u.miembroDesde}</span>
                  </div>
                  <p className="text-muted" style={{ fontSize: 12.5, marginTop: 6 }}>
                    No usó correo institucional (@misena.edu.co), por eso necesita tu revisión.
                  </p>
                </div>
                <div className="rx-fila-acciones" style={{ marginTop: 0 }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => abrirAccion({ tipo: 'verificar', usuario: u, aprobar: true })}>
                    Verificar
                  </button>
                  <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => abrirAccion({ tipo: 'verificar', usuario: u, aprobar: false })}>
                    Rechazar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {etapasPorValidar.length > 0 && (
        <section className="rx-seccion">
          <h2 className="rx-seccion-titulo">🎓 Etapas formativas por validar ({etapasPorValidar.length})</h2>
          <div className="rx-lista">
            {etapasPorValidar.map((u) => (
              <div className="card rx-fila" key={u.id}>
                <Avatar iniciales={u.iniciales} color={u.colorAvatar} tamano={40} />
                <div className="rx-fila-main">
                  <h4>{u.nombre}</h4>
                  <div className="rx-fila-meta">
                    <span>{u.programa}</span>
                    <span>
                      · <strong>Etapa {u.etapaFormativa?.toLowerCase()}</strong>
                    </span>
                    <span>· Ficha {u.ficha ?? 'sin ficha'}</span>
                  </div>
                </div>
                <div className="rx-fila-acciones" style={{ marginTop: 0 }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => abrirAccion({ tipo: 'etapa', usuario: u, aprobar: true })}>
                    Validar
                  </button>
                  <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => abrirAccion({ tipo: 'etapa', usuario: u, aprobar: false })}>
                    Rechazar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="card rx-toolbar">
        <div className="form-field rx-buscar">
          <label htmlFor="busquedaUsu">Buscar usuario</label>
          <input id="busquedaUsu" type="text" placeholder="Nombre o correo..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="filtroRol">Rol</label>
          <select id="filtroRol" value={filtroRol} onChange={(e) => setFiltroRol(e.target.value as 'todos' | Rol)}>
            <option value="todos">Todos</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ETIQUETA_ROL[r]}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="filtroEstadoUsu">Estado</label>
          <select id="filtroEstadoUsu" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value as 'todos' | 'Activo' | 'Suspendido')}>
            <option value="todos">Todos</option>
            <option value="Activo">Activo</option>
            <option value="Suspendido">Suspendido</option>
          </select>
        </div>
      </div>

      <div className="card rx-tabla-wrap">
        <table className="rx-tabla">
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Rol</th>
              <th>Programa / organización</th>
              <th>Sede</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtrados.map((u) => {
              const soyYo = u.id === yo?.id;
              const bloqueado = soyYo || esUltimoAdmin(u);
              return (
                <tr key={u.id}>
                  <td>
                    <div className="rx-celda-usuario">
                      <Avatar iniciales={u.iniciales} color={u.colorAvatar} />
                      <div>
                        <strong>
                          {u.nombre} {soyYo && <span className="text-soft">(tú)</span>}
                        </strong>
                        <small>{u.correo}</small>
                        {u.verificacion && u.verificacion !== 'Verificado' && (
                          <div style={{ marginTop: 2 }}>
                            <Badge estado={u.verificacion === 'Pendiente' ? 'Pendiente' : 'Rechazada'} />
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td>
                    <select
                      value={u.rol}
                      disabled={bloqueado}
                      title={bloqueado ? 'No puedes cambiar tu propio rol ni quitárselo al único administrador.' : undefined}
                      onChange={(e) => cambiarRol(u, e.target.value as Rol)}
                      aria-label={`Rol de ${u.nombre}`}
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {ETIQUETA_ROL[r]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>{u.programa}</td>
                  <td>{u.sede}</td>
                  <td>
                    <Badge estado={u.estadoCuenta} conPunto />
                  </td>
                  <td>
                    <div className="rx-acciones-celda">
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setDetalleId(u.id)}>
                        Ver
                      </button>
                      {u.estadoCuenta === 'Activo' ? (
                        <button type="button" className="btn btn-outline-danger btn-sm" disabled={bloqueado} onClick={() => abrirAccion({ tipo: 'suspender', usuario: u })}>
                          Suspender
                        </button>
                      ) : (
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => abrirAccion({ tipo: 'activar', usuario: u })}>
                          Reactivar
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtrados.length === 0 && (
          <div className="rx-vacio">
            <strong>Sin resultados</strong>
            Ningún usuario coincide con los filtros.
          </div>
        )}
      </div>

      {accion && (
        <Modal titulo={tituloAccion(accion)} icono="🛡️" ancho={460} onCerrar={() => setAccion(null)}>
          <p style={{ fontSize: 14, lineHeight: 1.6, marginBottom: 14 }}>{textoAccion(accion)}</p>
          {(accion.tipo === 'suspender' ||
            ((accion.tipo === 'verificar' || accion.tipo === 'etapa') && !accion.aprobar)) && (
            <>
              {errorAccion && <div className="rx-alerta rx-alerta-danger">{errorAccion}</div>}
              <div className="form-field">
                <label htmlFor="motivoSusp">Motivo</label>
                <textarea
                  id="motivoSusp"
                  rows={3}
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  placeholder={accion.tipo === 'suspender' ? 'Ej: reportes repetidos de inasistencia a los puntos de encuentro.' : 'Ej: el correo no corresponde al SENA y el carné no es legible.'}
                />
              </div>
            </>
          )}
          <div className="rx-acciones">
            <button type="button" className="btn btn-outline" onClick={() => setAccion(null)}>
              Cancelar
            </button>
            <button
              type="button"
              className={accion.tipo === 'suspender' || ((accion.tipo === 'resolverRol' || accion.tipo === 'verificar' || accion.tipo === 'etapa') && !accion.aprobar) ? 'btn btn-outline-danger' : 'btn btn-primary'}
              onClick={confirmar}
            >
              Confirmar
            </button>
          </div>
        </Modal>
      )}

      {detalle && (
        <Modal titulo={detalle.nombre} icono="👤" ancho={520} onCerrar={() => setDetalleId(null)}>
          <div className="flex gap-2" style={{ marginBottom: 16, flexWrap: 'wrap' }}>
            <Badge estado={ETIQUETA_ROL[detalle.rol]} />
            <Badge estado={detalle.estadoCuenta} conPunto />
            {detalle.rolSolicitado && <Badge estado={`Pide: ${ETIQUETA_ROL[detalle.rolSolicitado]}`} />}
          </div>
          <dl className="rx-kv">
            <div><dt>Correo</dt><dd>{detalle.correo}</dd></div>
            <div><dt>Teléfono</dt><dd>{detalle.telefono}</dd></div>
            <div><dt>Programa / organización</dt><dd>{detalle.programa}</dd></div>
            <div><dt>Sede</dt><dd>{detalle.sede}</dd></div>
            <div><dt>Documento</dt><dd>{detalle.cedula}</dd></div>
            <div><dt>Miembro desde</dt><dd>{detalle.miembroDesde}</dd></div>
            <div><dt>Etapa</dt><dd>{detalle.etapa}</dd></div>
            {detalle.rol === 'aprendiz' && <div><dt>Identidad</dt><dd>{detalle.verificacion ?? 'Verificado'}</dd></div>}
            {detalle.rol === 'aprendiz' && <div><dt>Etapa / ficha</dt><dd>{detalle.etapaFormativa ? `${detalle.etapaFormativa} · ${detalle.ficha ?? 'sin ficha'} · ${detalle.etapaValidada ? 'validada' : 'sin validar'}` : 'Sin diligenciar'}</dd></div>}
            <div><dt>Última conexión</dt><dd>{detalle.ultimaConexion ?? 'Sin registro'}</dd></div>
            <div><dt>Términos aceptados</dt><dd>{detalle.terminosAceptados ?? 'Sin registro'}</dd></div>
            {detalle.rol === 'aprendiz' && <div><dt>Donaciones recibidas</dt><dd>{detalle.donacionesRecibidas ?? 0}</dd></div>}
          </dl>
          <div className="rx-modal-bloque">
            <h4>Actividad en la plataforma</h4>
            <p style={{ fontSize: 14, lineHeight: 1.7 }}>
              Publicaciones: <strong>{publicacionesDe(detalle.id).length}</strong>
              {' · '}Pendientes de revisión: <strong>{publicacionesDe(detalle.id).filter((p) => p.revision === 'Pendiente').length}</strong>
              {detalle.rol === 'aprendiz' && (
                <>
                  {' · '}Solicitudes de donación: <strong>{solicitudesDe(detalle.id).length}</strong>
                </>
              )}
            </p>
          </div>
          <div className="rx-acciones">
            <button type="button" className="btn btn-outline" onClick={() => setDetalleId(null)}>
              Cerrar
            </button>
          </div>
        </Modal>
      )}

      {aviso && <div className="rx-toast">{aviso}</div>}
    </div>
  );
}
