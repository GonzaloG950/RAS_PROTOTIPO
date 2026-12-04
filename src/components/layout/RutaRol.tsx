import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import type { Rol } from '../../types/usuario';

interface RutaRolProps {
  roles: Rol[];
}

/** Protege un grupo de rutas: si el rol no tiene permiso, vuelve al inicio de su propia interfaz. */
export function RutaRol({ roles }: RutaRolProps) {
  const { rol } = useAuth();
  if (!rol || !roles.includes(rol)) return <Navigate to="/inicio" replace />;
  return <Outlet />;
}
