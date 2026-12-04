import { useAuth } from '../../context/AuthContext';
import { Inicio } from './Inicio';
import { PanelDonante } from '../Donante/PanelDonante';
import { PanelAdmin } from '../Admin/PanelAdmin';

/** /inicio muestra la interfaz que corresponde al rol de la sesión. */
export function InicioPorRol() {
  const { rol } = useAuth();
  if (rol === 'administrador') return <PanelAdmin />;
  if (rol === 'donante') return <PanelDonante />;
  return <Inicio />;
}
