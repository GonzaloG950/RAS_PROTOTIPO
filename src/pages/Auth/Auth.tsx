import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../components/shared/Modal';
import { CREDENCIALES_DEMO } from '../../data/mockRoles';
import './Auth.css';

type Pestana = 'login' | 'registro';

export function Auth() {
  const auth = useAuth();
  const navigate = useNavigate();

  const [pestana, setPestana] = useState<Pestana>('login');
  const [error, setError] = useState('');

  // Login
  const [correoLogin, setCorreoLogin] = useState('jgarcia@misena.edu.co');
  const [passwordLogin, setPasswordLogin] = useState('Sena2025*');

  // Registro
  const [nombreRegistro, setNombreRegistro] = useState('');
  const [correoRegistro, setCorreoRegistro] = useState('');
  const [programaRegistro, setProgramaRegistro] = useState('');
  const [passwordRegistro, setPasswordRegistro] = useState('');
  const [telefonoRegistro, setTelefonoRegistro] = useState('');
  const [cedulaRegistro, setCedulaRegistro] = useState('');
  const [aceptoTerminos, setAceptoTerminos] = useState(false);
  const [modalTerminos, setModalTerminos] = useState(false);
  const [quiereSerDonante, setQuiereSerDonante] = useState(false);

  // ---- Recuperar contraseña (RF03) ----
  const [modalRecuperarAbierto, setModalRecuperarAbierto] = useState(false);
  const [vistaRecuperar, setVistaRecuperar] = useState<'form' | 'enviado'>('form');
  const [correoRecuperar, setCorreoRecuperar] = useState('');
  const [errorRecuperar, setErrorRecuperar] = useState('');

  const cambiarPestana = (p: Pestana): void => {
    setPestana(p);
    setError('');
  };

  const abrirRecuperar = (): void => {
    setCorreoRecuperar(correoLogin || '');
    setErrorRecuperar('');
    setVistaRecuperar('form');
    setModalRecuperarAbierto(true);
  };

  const enviarEnlaceRecuperacion = (): void => {
    if (!correoRecuperar.trim() || !correoRecuperar.includes('@')) {
      setErrorRecuperar('Ingresa un correo electrónico válido.');
      return;
    }
    setErrorRecuperar('');
    setVistaRecuperar('enviado');
  };

  const enviarLogin = (e: FormEvent): void => {
    e.preventDefault();
    const resultado = auth.iniciarSesion(correoLogin, passwordLogin);
    if (resultado.ok) {
      navigate('/inicio');
    } else {
      setError(resultado.error);
    }
  };

  const usarCredenciales = (correo: string, contrasena: string): void => {
    setCorreoLogin(correo);
    setPasswordLogin(contrasena);
    setError('');
  };

  const enviarRegistro = (e: FormEvent): void => {
    e.preventDefault();
    if (!nombreRegistro || !correoRegistro || !passwordRegistro || !telefonoRegistro || !cedulaRegistro) {
      setError('Completa todos los campos obligatorios.');
      return;
    }
    if (!/^\d{10}$/.test(telefonoRegistro.replace(/\s/g, ''))) {
      setError('El teléfono debe tener 10 dígitos (ej: 3001234567).');
      return;
    }
    if (!/^\d{6,10}$/.test(cedulaRegistro)) {
      setError('La cédula debe tener entre 6 y 10 dígitos, sin puntos.');
      return;
    }
    if (passwordRegistro.length < 8) {
      setError('La contraseña debe tener mínimo 8 caracteres.');
      return;
    }
    const resultado = auth.registrar({
      nombre: nombreRegistro,
      correo: correoRegistro,
      programa: programaRegistro,
      contrasena: passwordRegistro,
      telefono: telefonoRegistro.replace(/\s/g, ''),
      cedula: cedulaRegistro,
      aceptoTerminos,
      quiereSerDonante
    });
    if (resultado.ok) {
      navigate('/inicio');
    } else {
      setError(resultado.error);
    }
  };

  return (
    <>
      <div className="auth-layout">
        <div className="auth-panel-izq">
          <span className="marca">RAS Red de Apoyo SENA</span>
          <span className="hero-tag">Plataforma solidaria SENA</span>
          <h1>
            Intercambia y dona
            <br />
            con tu comunidad
          </h1>
          <p>Conecta con otros aprendices del SENA para intercambiar uniformes, libros y materiales académicos.</p>
          <div className="stats-mini">
            <div className="stat-mini">
              <strong>+1.2K</strong>
              <span>Aprendices</span>
            </div>
            <div className="stat-mini">
              <strong>340</strong>
              <span>Trueques</span>
            </div>
            <div className="stat-mini">
              <strong>12</strong>
              <span>Sedes</span>
            </div>
          </div>
        </div>

        <div className="auth-panel-der">
          <div className="auth-form-wrap">
            <h2>Bienvenido</h2>
            <p className="text-muted">Accede con tu cuenta institucional</p>

            <div className="tabs">
              <button
                type="button"
                className={'tab' + (pestana === 'login' ? ' activo' : '')}
                onClick={() => cambiarPestana('login')}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                className={'tab' + (pestana === 'registro' ? ' activo' : '')}
                onClick={() => cambiarPestana('registro')}
              >
                Registrarse
              </button>
            </div>

            {error && <div className="alerta-error">{error}</div>}

            {pestana === 'login' ? (
              <>
                <div className="credenciales-prueba">
                  <strong>🔑 Entrar como (cuentas de prueba)</strong>
                  <div className="demo-roles">
                    {CREDENCIALES_DEMO.map((c) => (
                      <button
                        key={c.rol}
                        type="button"
                        className={'demo-rol' + (correoLogin === c.correo ? ' activo' : '')}
                        onClick={() => usarCredenciales(c.correo, c.contrasena)}
                      >
                        <span className="demo-rol-icono">{c.icono}</span>
                        <span>{c.etiqueta}</span>
                      </button>
                    ))}
                  </div>
                  <p>
                    Usuario: <strong>{correoLogin}</strong>
                  </p>
                  <p>
                    Contraseña: <strong>{passwordLogin}</strong>
                  </p>
                </div>
                <p style={{ fontSize: 13, textAlign: 'center', margin: '12px 0 0' }}>
                  <Link to="/preguntas-frecuentes" className="link-terminos">
                    ❓ Preguntas frecuentes
                  </Link>
                </p>

                <form onSubmit={enviarLogin}>
                  <div className="form-field">
                    <label htmlFor="correoLogin">Correo Mi SENA o personal</label>
                    <input
                      id="correoLogin"
                      type="email"
                      name="correoLogin"
                      value={correoLogin}
                      onChange={(e) => setCorreoLogin(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="passwordLogin">Contraseña</label>
                    <input
                      id="passwordLogin"
                      type="password"
                      name="passwordLogin"
                      value={passwordLogin}
                      onChange={(e) => setPasswordLogin(e.target.value)}
                      required
                    />
                  </div>
                  <a href="javascript:void(0)" className="olvido" onClick={abrirRecuperar}>
                    ¿Olvidaste tu contraseña?
                  </a>
                  <button type="submit" className="btn btn-primary btn-block">
                    Iniciar sesión
                  </button>
                </form>
              </>
            ) : (
              <form onSubmit={enviarRegistro}>
                <div className="form-field">
                  <label htmlFor="nombreRegistro">Nombre completo</label>
                  <input
                    id="nombreRegistro"
                    type="text"
                    name="nombreRegistro"
                    value={nombreRegistro}
                    onChange={(e) => setNombreRegistro(e.target.value)}
                    placeholder="Johan Gonzalo García W."
                    required
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="correoRegistro">Correo Mi SENA o personal</label>
                  <input
                    id="correoRegistro"
                    type="email"
                    name="correoRegistro"
                    value={correoRegistro}
                    onChange={(e) => setCorreoRegistro(e.target.value)}
                    placeholder="usuario@misena.edu.co"
                    required
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="programaRegistro">Programa de formación</label>
                  <input
                    id="programaRegistro"
                    type="text"
                    name="programaRegistro"
                    value={programaRegistro}
                    onChange={(e) => setProgramaRegistro(e.target.value)}
                    placeholder="Análisis y Desarrollo de Software"
                  />
                </div>
                <div className="flex gap-3" style={{ flexWrap: 'wrap' }}>
                  <div className="form-field" style={{ flex: 1, minWidth: 140 }}>
                    <label htmlFor="telefonoRegistro">Teléfono</label>
                    <input
                      id="telefonoRegistro"
                      type="tel"
                      inputMode="numeric"
                      value={telefonoRegistro}
                      onChange={(e) => setTelefonoRegistro(e.target.value)}
                      placeholder="3001234567"
                      required
                    />
                  </div>
                  <div className="form-field" style={{ flex: 1, minWidth: 140 }}>
                    <label htmlFor="cedulaRegistro">Cédula</label>
                    <input
                      id="cedulaRegistro"
                      type="text"
                      inputMode="numeric"
                      value={cedulaRegistro}
                      onChange={(e) => setCedulaRegistro(e.target.value)}
                      placeholder="1012345678"
                      required
                    />
                  </div>
                </div>
                <div className="form-field">
                  <label htmlFor="passwordRegistro">Contraseña</label>
                  <input
                    id="passwordRegistro"
                    type="password"
                    name="passwordRegistro"
                    value={passwordRegistro}
                    onChange={(e) => setPasswordRegistro(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    required
                  />
                </div>
                <label className="check-donante">
                  <input type="checkbox" checked={quiereSerDonante} onChange={(e) => setQuiereSerDonante(e.target.checked)} />
                  <span>
                    <strong>Quiero donar a los aprendices</strong>
                    <small>Entrarás como aprendiz y el administrador validará tu solicitud para asignarte el rol de donante.</small>
                  </span>
                </label>
                <label className="check-donante">
                  <input type="checkbox" checked={aceptoTerminos} onChange={(e) => setAceptoTerminos(e.target.checked)} />
                  <span>
                    <strong>
                      Acepto los{' '}
                      <button type="button" className="link-terminos" onClick={() => setModalTerminos(true)}>
                        términos y condiciones
                      </button>{' '}
                      y el tratamiento de mis datos personales
                    </strong>
                  </span>
                </label>
                <button type="submit" className="btn btn-primary btn-block">
                  Crear cuenta
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {modalRecuperarAbierto && (
        <Modal titulo="Recuperar contraseña" icono="🔑" ancho={420} onCerrar={() => setModalRecuperarAbierto(false)}>
          {vistaRecuperar === 'form' ? (
            <>
              <p className="text-muted recuperar-intro">
                Ingresa tu correo electrónico y te enviaremos un enlace para restablecer tu contraseña.
              </p>
              {errorRecuperar && <div className="alerta-error">{errorRecuperar}</div>}
              <div className="form-field">
                <label htmlFor="correoRecuperar">Correo electrónico</label>
                <input
                  id="correoRecuperar"
                  type="email"
                  name="correoRecuperar"
                  value={correoRecuperar}
                  onChange={(e) => setCorreoRecuperar(e.target.value)}
                  placeholder="usuario@sena.edu.co"
                />
              </div>
              <div className="modal-acciones">
                <button type="button" className="btn btn-outline" onClick={() => setModalRecuperarAbierto(false)}>
                  Cancelar
                </button>
                <button type="button" className="btn btn-primary" onClick={enviarEnlaceRecuperacion}>
                  Enviar enlace
                </button>
              </div>
            </>
          ) : (
            <div className="confirmacion-exito">
              <span className="icono-exito">✉️</span>
              <h3>¡Enlace enviado!</h3>
              <p className="text-muted">
                Hemos enviado un enlace a <strong>{correoRecuperar}</strong> para que puedas restablecer tu contraseña.
              </p>
              <p className="text-soft">Revisa tu bandeja de entrada y carpeta de spam.</p>
              <button type="button" className="btn btn-primary" onClick={() => setModalRecuperarAbierto(false)}>
                Volver a inicio de sesión
              </button>
            </div>
          )}
        </Modal>
      )}

      {modalTerminos && (
        <Modal titulo="Términos y condiciones" icono="📄" ancho={520} onCerrar={() => setModalTerminos(false)}>
          <div style={{ fontSize: 13.5, lineHeight: 1.65, maxHeight: '55vh', overflowY: 'auto' }}>
            <p><strong>1. Qué es RAS.</strong> Red de Apoyo SENA es una plataforma solidaria para que aprendices intercambien (trueque) y reciban donaciones de útiles, uniformes y materiales. No se permite pedir ni ofrecer dinero.</p>
            <p><strong>2. Tu cuenta.</strong> La información que registras debe ser verdadera. El administrador puede suspender cuentas que incumplan estas reglas.</p>
            <p><strong>3. Publicaciones.</strong> Cada publicación es revisada por el administrador. Debe describir el artículo con honestidad y no contener contenido inapropiado.</p>
            <p><strong>4. Trato respetuoso.</strong> Los mensajes ofensivos se filtran y pueden generar reportes y sanciones.</p>
            <p><strong>5. Datos personales.</strong> Tratamos tus datos únicamente para operar la plataforma y no los compartimos con terceros, conforme a la normativa colombiana de protección de datos personales. Puedes pedir su actualización o eliminación por medio de una PQR.</p>
            <p><strong>6. Responsabilidad.</strong> Los encuentros se realizan en las sedes del SENA; cada persona es responsable del estado del artículo que entrega.</p>
          </div>
          <div className="modal-acciones" style={{ marginTop: 14 }}>
            <button type="button" className="btn btn-outline" onClick={() => setModalTerminos(false)}>
              Cerrar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setAceptoTerminos(true);
                setModalTerminos(false);
              }}
            >
              Aceptar
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
