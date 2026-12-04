import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { estaVerificado } from '../../types/usuario';

/** RF22 · Avisa al aprendiz que su identidad todavía no ha sido verificada por el administrador. */
export function BannerVerificacion() {
  const { usuario } = useAuth();
  if (!usuario || usuario.rol !== 'aprendiz' || estaVerificado(usuario)) return null;

  const rechazada = usuario.verificacion === 'Rechazada';
  return (
    <div className={'rx-alerta ' + (rechazada ? 'rx-alerta-danger' : 'rx-alerta-warn')} style={{ margin: '16px 16px 0' }}>
      <span>{rechazada ? '⛔' : '🪪'}</span>
      <span>
        {rechazada ? (
          <>
            <strong>No pudimos verificar tu identidad.</strong> {usuario.motivoVerificacion ?? ''} Radica una{' '}
            <Link to="/pqr" style={{ fontWeight: 700, textDecoration: 'underline' }}>PQR</Link> con tu carné para revisarlo.
          </>
        ) : (
          <>
            <strong>Tu cuenta está pendiente de verificación.</strong> Mientras el administrador confirma que perteneces al SENA
            puedes explorar, pero no publicar ni contactar. Registrarte con tu correo institucional (@misena.edu.co) acelera el proceso.
          </>
        )}
      </span>
    </div>
  );
}
