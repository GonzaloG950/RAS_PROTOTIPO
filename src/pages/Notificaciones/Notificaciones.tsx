import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Modal } from '../../components/shared/Modal';
import { useNotificaciones } from '../../context/NotificacionesContext';
import { useMensajes } from '../../context/MensajesContext';
import type { Notificacion, TipoNotificacion } from '../../types/notificacion';
import './Notificaciones.css';

const TIPOS: [TipoNotificacion, string][] = [
  ['propuesta', 'Propuestas y solicitudes'],
  ['mensaje', 'Mensajes nuevos'],
  ['trueque', 'Cambios en mis trueques'],
  ['pqr', 'Respuestas a PQR'],
  ['sistema', 'Avisos del sistema y de la plataforma']
];

export function Notificaciones() {
  const { notificaciones, noLeidas, marcarLeida, marcarTodasLeidas, preferencias, cambiarPreferencias } = useNotificaciones();
  const [verPreferencias, setVerPreferencias] = useState(false);
  const { marcarLeida: marcarConversacionLeida } = useMensajes();
  const navigate = useNavigate();

  const abrir = (n: Notificacion): void => {
    marcarLeida(n.id);
    if (n.conversacionId) {
      marcarConversacionLeida(n.conversacionId);
      navigate('/mensajes');
    } else if (n.truequeId) {
      navigate('/mis-trueques');
    } else if (n.publicacionId) {
      navigate('/mis-publicaciones');
    } else if (n.ruta) {
      navigate(n.ruta);
    }
  };

  return (
    <div className="container-page">
      <div className="header-flex">
        <div>
          <h1>Notificaciones</h1>
          <p className="text-muted">Mantente al tanto de tu actividad en RAS</p>
        </div>
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline" onClick={() => setVerPreferencias(true)}>
            ⚙️ Preferencias
          </button>
          {noLeidas > 0 && (
            <button type="button" className="btn btn-outline" onClick={marcarTodasLeidas}>
              Marcar todas como leídas
            </button>
          )}
        </div>
      </div>

      <div className="lista-notificaciones">
        {notificaciones.map((n) => (
          <button
            key={n.id}
            type="button"
            className={'card notificacion-item' + (!n.leida ? ' no-leida' : '')}
            onClick={() => abrir(n)}
          >
            <span className="notif-icono">{n.icono}</span>
            <div className="notif-info">
              <strong>{n.titulo}</strong>
              <p className="text-muted">{n.descripcion}</p>
              <span className="text-soft">{n.fecha}</span>
            </div>
            {!n.leida && <span className="punto-nueva" />}
          </button>
        ))}

        {notificaciones.length === 0 && <div className="card vacio">No tienes notificaciones por ahora.</div>}
      </div>

      <Link to="/inicio" className="btn btn-outline volver-btn">
        ← Volver
      </Link>

      {verPreferencias && (
        <Modal titulo="Preferencias de notificación" icono="⚙️" ancho={440} onCerrar={() => setVerPreferencias(false)}>
          <p className="text-muted" style={{ fontSize: 13.5, marginBottom: 12 }}>
            Elige qué avisos quieres ver. Los que desactives dejarán de aparecer en tu lista.
          </p>
          <div className="rx-checklist">
            {TIPOS.map(([tipo, etiqueta]) => (
              <label key={tipo}>
                <input
                  type="checkbox"
                  checked={preferencias.tipos[tipo]}
                  onChange={(e) => cambiarPreferencias({ tipo: [tipo, e.target.checked] })}
                />
                <span>{etiqueta}</span>
              </label>
            ))}
            <label>
              <input type="checkbox" checked={preferencias.porCorreo} onChange={(e) => cambiarPreferencias({ porCorreo: e.target.checked })} />
              <span>Recibir también una copia por correo (se activará cuando el servidor de correo esté conectado)</span>
            </label>
          </div>
          <div className="modal-acciones" style={{ marginTop: 14 }}>
            <button type="button" className="btn btn-primary" onClick={() => setVerPreferencias(false)}>
              Listo
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
