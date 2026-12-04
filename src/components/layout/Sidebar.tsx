import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useMensajes } from '../../context/MensajesContext';
import { useNotificaciones } from '../../context/NotificacionesContext';
import { usePublicaciones } from '../../context/PublicacionesContext';
import { usePqr } from '../../context/PqrContext';
import { useReportes } from '../../context/ReportesContext';
import { useUsuarios } from '../../context/UsuariosContext';
import './Sidebar.css';

interface ItemMenu {
  ruta: string;
  etiqueta: string;
  icono: string;
  contador?: number;
}

interface SidebarProps {
  onItemClick: () => void;
}

export function Sidebar({ onItemClick }: SidebarProps) {
  const { rol } = useAuth();
  const { totalNoLeidos } = useMensajes();
  const { noLeidas } = useNotificaciones();
  const { todas, solicitudesRecibidas } = usePublicaciones();
  const { todas: todasPqr } = usePqr();
  const { usuarios } = useUsuarios();
  const { pendientes: reportesPendientes } = useReportes();

  const solicitudesPorAtender = solicitudesRecibidas.filter((s) => s.solicitud.estado === 'Pendiente').length;
  const pendientesRevision = todas.filter((p) => p.revision === 'Pendiente').length;
  const rolesPorResolver = usuarios.filter(
    (u) => u.rolSolicitado || u.verificacion === 'Pendiente' || (u.rol === 'aprendiz' && !!u.etapaFormativa && u.etapaValidada === false)
  ).length;
  const pqrPorResolver = todasPqr.filter((p) => p.estado !== 'Resuelta').length + reportesPendientes;

  let titulo = 'MENÚ';
  let items: ItemMenu[];

  if (rol === 'administrador') {
    titulo = 'ADMINISTRACIÓN';
    items = [
      { ruta: '/inicio', etiqueta: 'Panel general', icono: '📊' },
      { ruta: '/admin/usuarios', etiqueta: 'Usuarios y roles', icono: '🛡️', contador: rolesPorResolver },
      { ruta: '/admin/publicaciones', etiqueta: 'Publicaciones', icono: '🕵️', contador: pendientesRevision },
      { ruta: '/admin/seguimiento', etiqueta: 'Seguimiento', icono: '📈' },
      { ruta: '/admin/pqr', etiqueta: 'PQR y reportes', icono: '📮', contador: pqrPorResolver },
      { ruta: '/notificaciones', etiqueta: 'Notificaciones', icono: '🔔', contador: noLeidas },
      { ruta: '/mi-perfil', etiqueta: 'Mi perfil', icono: '👤' },
      { ruta: '/ayuda', etiqueta: 'Ayuda', icono: '❓' }
    ];
  } else if (rol === 'donante') {
    titulo = 'DONANTE';
    items = [
      { ruta: '/inicio', etiqueta: 'Inicio', icono: '🏠' },
      { ruta: '/mis-donaciones', etiqueta: 'Mis donaciones', icono: '🎁', contador: solicitudesPorAtender },
      { ruta: '/mensajes', etiqueta: 'Mensajes', icono: '💬', contador: totalNoLeidos },
      { ruta: '/notificaciones', etiqueta: 'Notificaciones', icono: '🔔', contador: noLeidas },
      { ruta: '/mi-perfil', etiqueta: 'Mi perfil', icono: '👤' },
      { ruta: '/pqr', etiqueta: 'PQR', icono: '📝' },
      { ruta: '/ayuda', etiqueta: 'Ayuda', icono: '❓' }
    ];
  } else {
    items = [
      { ruta: '/inicio', etiqueta: 'Inicio', icono: '🏠' },
      { ruta: '/donaciones', etiqueta: 'Donaciones', icono: '🎁' },
      { ruta: '/explorar', etiqueta: 'Explorar', icono: '🔎' },
      { ruta: '/mi-perfil', etiqueta: 'Mi perfil', icono: '👤' },
      { ruta: '/mis-trueques', etiqueta: 'Mis trueques', icono: '🔄' },
      { ruta: '/mis-publicaciones', etiqueta: 'Mis publicaciones', icono: '📋' },
      { ruta: '/mensajes', etiqueta: 'Mensajes', icono: '💬', contador: totalNoLeidos },
      { ruta: '/notificaciones', etiqueta: 'Notificaciones', icono: '🔔', contador: noLeidas },
      { ruta: '/pqr', etiqueta: 'PQR', icono: '📝' },
      { ruta: '/ayuda', etiqueta: 'Ayuda', icono: '❓' }
    ];
  }

  return (
    <aside className="sidebar">
      <p className="sidebar-titulo">{titulo}</p>
      <nav>
        {items.map((item) => (
          <NavLink
            key={item.ruta}
            to={item.ruta}
            onClick={onItemClick}
            className={({ isActive }) => 'sidebar-item' + (isActive ? ' activo' : '')}
          >
            <span className="icono">{item.icono}</span>
            <span className="etiqueta">{item.etiqueta}</span>
            {!!item.contador && item.contador > 0 && <span className="contador">{item.contador}</span>}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
