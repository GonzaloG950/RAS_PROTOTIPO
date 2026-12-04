import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useMensajes } from '../../context/MensajesContext';
import './BottomNav.css';

interface ItemNav {
  ruta: string;
  icono: string;
  etiqueta: string;
  alerta?: boolean;
}

const claseItem = ({ isActive }: { isActive: boolean }): string => 'item' + (isActive ? ' activo' : '');

export function BottomNav() {
  const { rol } = useAuth();
  const { totalNoLeidos } = useMensajes();
  const navigate = useNavigate();

  // Administrador: navegación completa, sin botón de publicar.
  if (rol === 'administrador') {
    const items: ItemNav[] = [
      { ruta: '/inicio', icono: '📊', etiqueta: 'Panel' },
      { ruta: '/admin/usuarios', icono: '🛡️', etiqueta: 'Usuarios' },
      { ruta: '/admin/publicaciones', icono: '🕵️', etiqueta: 'Revisión' },
      { ruta: '/admin/seguimiento', icono: '📈', etiqueta: 'Seguimiento' },
      { ruta: '/admin/pqr', icono: '📮', etiqueta: 'PQR' }
    ];
    return (
      <nav className="bottom-nav">
        {items.map((i) => (
          <NavLink key={i.ruta} to={i.ruta} className={claseItem}>
            <span className="icono">{i.icono}</span>
            <span className="etiqueta">{i.etiqueta}</span>
          </NavLink>
        ))}
      </nav>
    );
  }

  const esDonante = rol === 'donante';
  const izquierda: ItemNav[] = esDonante
    ? [
        { ruta: '/inicio', icono: '🏠', etiqueta: 'Inicio' },
        { ruta: '/mis-donaciones', icono: '🎁', etiqueta: 'Donaciones' }
      ]
    : [
        { ruta: '/inicio', icono: '🏠', etiqueta: 'Inicio' },
        { ruta: '/donaciones', icono: '🎁', etiqueta: 'Donaciones' }
      ];
  const derecha: ItemNav[] = esDonante
    ? [
        { ruta: '/mensajes', icono: '💬', etiqueta: 'Mensajes', alerta: totalNoLeidos > 0 },
        { ruta: '/mi-perfil', icono: '👤', etiqueta: 'Perfil' }
      ]
    : [
        { ruta: '/mensajes', icono: '💬', etiqueta: 'Mensajes', alerta: totalNoLeidos > 0 },
        { ruta: '/mi-perfil', icono: '👤', etiqueta: 'Perfil' }
      ];

  const irAPublicar = (): void => {
    navigate(esDonante ? '/mis-donaciones?nueva=1' : '/mis-publicaciones?nueva=1');
  };

  const renderItem = (i: ItemNav) => (
    <NavLink key={i.ruta} to={i.ruta} className={claseItem}>
      <span className="icono">{i.icono}</span>
      {i.alerta && <span className="punto-alerta" />}
      <span className="etiqueta">{i.etiqueta}</span>
    </NavLink>
  );

  return (
    <nav className="bottom-nav">
      {izquierda.map(renderItem)}
      <button type="button" className="item item-publicar" onClick={irAPublicar}>
        <span className="icono-publicar">+</span>
      </button>
      {derecha.map(renderItem)}
    </nav>
  );
}
