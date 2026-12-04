import { Navigate, Route, Routes } from 'react-router-dom';
import { PrivateLayout } from './components/layout/PrivateLayout';
import { RutaRol } from './components/layout/RutaRol';
import { Landing } from './pages/Landing/Landing';
import { Auth } from './pages/Auth/Auth';
import { InicioPorRol } from './pages/Inicio/InicioPorRol';
import { Explorar } from './pages/Explorar/Explorar';
import { MiPerfil } from './pages/MiPerfil/MiPerfil';
import { MisPublicaciones } from './pages/MisPublicaciones/MisPublicaciones';
import { MisTrueques } from './pages/MisTrueques/MisTrueques';
import { Mensajes } from './pages/Mensajes/Mensajes';
import { Notificaciones } from './pages/Notificaciones/Notificaciones';
import { Pqr } from './pages/Pqr/Pqr';
import { Ayuda, PreguntasFrecuentes } from './pages/Ayuda/Ayuda';
import { Donaciones } from './pages/Aprendiz/Donaciones';
import { MisDonaciones } from './pages/Donante/MisDonaciones';
import { AdminUsuarios } from './pages/Admin/AdminUsuarios';
import { AdminPublicaciones } from './pages/Admin/AdminPublicaciones';
import { AdminSeguimiento } from './pages/Admin/AdminSeguimiento';
import { AdminPqr } from './pages/Admin/AdminPqr';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Auth />} />
      <Route path="/preguntas-frecuentes" element={<PreguntasFrecuentes />} />

      <Route element={<PrivateLayout />}>
        {/* Comunes a los tres roles */}
        <Route path="/inicio" element={<InicioPorRol />} />
        <Route path="/mi-perfil" element={<MiPerfil />} />
        <Route path="/notificaciones" element={<Notificaciones />} />
        <Route path="/ayuda" element={<Ayuda />} />

        {/* Aprendiz */}
        <Route element={<RutaRol roles={['aprendiz']} />}>
          <Route path="/explorar" element={<Explorar />} />
          <Route path="/donaciones" element={<Donaciones />} />
          <Route path="/mis-publicaciones" element={<MisPublicaciones />} />
          <Route path="/mis-trueques" element={<MisTrueques />} />
        </Route>

        {/* Chat: aprendiz y donante (así el aprendiz coordina la donación con quien dona) */}
        <Route element={<RutaRol roles={['aprendiz', 'donante']} />}>
          <Route path="/mensajes" element={<Mensajes />} />
        </Route>

        {/* Donante */}
        <Route element={<RutaRol roles={['donante']} />}>
          <Route path="/mis-donaciones" element={<MisDonaciones />} />
        </Route>

        {/* Aprendiz y donante radican PQR; el administrador las atiende */}
        <Route element={<RutaRol roles={['aprendiz', 'donante']} />}>
          <Route path="/pqr" element={<Pqr />} />
        </Route>

        {/* Administrador */}
        <Route element={<RutaRol roles={['administrador']} />}>
          <Route path="/admin/usuarios" element={<AdminUsuarios />} />
          <Route path="/admin/publicaciones" element={<AdminPublicaciones />} />
          <Route path="/admin/seguimiento" element={<AdminSeguimiento />} />
          <Route path="/admin/pqr" element={<AdminPqr />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
