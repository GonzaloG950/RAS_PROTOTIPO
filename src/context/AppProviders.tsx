import type { ReactNode } from 'react';
import { UsuariosProvider } from './UsuariosContext';
import { AuthProvider } from './AuthContext';
import { AuditoriaProvider } from './AuditoriaContext';
import { NotificacionesProvider } from './NotificacionesContext';
import { ResenasProvider } from './ResenasContext';
import { PublicacionesProvider } from './PublicacionesContext';
import { TruequesProvider } from './TruequesContext';
import { MensajesProvider } from './MensajesContext';
import { PqrProvider } from './PqrContext';
import { ReportesProvider } from './ReportesContext';
import { FavoritosProvider } from './FavoritosContext';

/**
 * El orden importa: cada proveedor solo puede usar los que tiene por encima.
 * Usuarios → Auth → Auditoría → Notificaciones → (Reseñas, Publicaciones, Trueques, Mensajes, PQR)
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <UsuariosProvider>
      <AuthProvider>
        <AuditoriaProvider>
          <NotificacionesProvider>
            <ResenasProvider>
              <PublicacionesProvider>
                <TruequesProvider>
                  <MensajesProvider>
                    <PqrProvider>
                      <ReportesProvider>
                        <FavoritosProvider>{children}</FavoritosProvider>
                      </ReportesProvider>
                    </PqrProvider>
                  </MensajesProvider>
                </TruequesProvider>
              </PublicacionesProvider>
            </ResenasProvider>
          </NotificacionesProvider>
        </AuditoriaProvider>
      </AuthProvider>
    </UsuariosProvider>
  );
}
