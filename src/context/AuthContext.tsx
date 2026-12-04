import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { esCorreoInstitucional, type Rol, type Usuario } from '../types/usuario';
import { useUsuarios } from './UsuariosContext';
import { ahora, calcularIniciales, hoy } from '../utils/fechas';

const SESION_KEY = 'ras_sesion_id';

export type ResultadoAuth = { ok: true; usuario: Usuario } | { ok: false; error: string };

interface DatosRegistro {
  nombre: string;
  correo: string;
  programa: string;
  contrasena: string;
  telefono: string;
  cedula: string;
  /** RF28 · Debe haber aceptado los términos y condiciones. */
  aceptoTerminos: boolean;
  /** El administrador decide si se concede: el usuario siempre entra como aprendiz. */
  quiereSerDonante?: boolean;
}

interface AuthContextValue {
  usuario: Usuario | null;
  rol: Rol | null;
  estaAutenticado: boolean;
  iniciarSesion: (correo: string, contrasena: string) => ResultadoAuth;
  registrar: (datos: DatosRegistro) => ResultadoAuth;
  cerrarSesion: () => void;
  actualizarPerfil: (cambios: Partial<Usuario>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function recuperarSesionId(): string | null {
  try {
    return localStorage.getItem(SESION_KEY);
  } catch {
    return null;
  }
}

function guardarSesionId(id: string | null): void {
  try {
    if (id) localStorage.setItem(SESION_KEY, id);
    else localStorage.removeItem(SESION_KEY);
  } catch {
    /* almacenamiento no disponible: se ignora en el prototipo */
  }
}

const COLORES_AVATAR = ['#1a6b3c', '#3b82f6', '#d9a441', '#8b5cf6', '#f472b6', '#2f9d5b'];

export function AuthProvider({ children }: { children: ReactNode }) {
  const { usuarios, porCorreo, crear, actualizar } = useUsuarios();
  const [usuarioId, setUsuarioId] = useState<string | null>(() => recuperarSesionId());

  // El usuario siempre se lee del directorio: si el administrador cambia su rol, se refleja de inmediato.
  const usuario = useMemo(() => usuarios.find((u) => u.id === usuarioId) ?? null, [usuarios, usuarioId]);

  const iniciarSesion = useCallback(
    (correo: string, contrasena: string): ResultadoAuth => {
      const encontrado = porCorreo(correo);
      if (!encontrado || encontrado.contrasena !== contrasena) {
        return { ok: false, error: 'Correo o contraseña incorrectos. Usa las credenciales de prueba.' };
      }
      if (encontrado.estadoCuenta === 'Suspendido') {
        return { ok: false, error: 'Tu cuenta está suspendida. Comunícate con el administrador de RAS.' };
      }
      actualizar(encontrado.id, { ultimaConexion: ahora() });
      setUsuarioId(encontrado.id);
      guardarSesionId(encontrado.id);
      return { ok: true, usuario: encontrado };
    },
    [porCorreo, actualizar]
  );

  const registrar = useCallback(
    (datos: DatosRegistro): ResultadoAuth => {
      if (!datos.aceptoTerminos) {
        return { ok: false, error: 'Debes aceptar los términos y condiciones para crear tu cuenta.' };
      }
      if (porCorreo(datos.correo)) {
        return { ok: false, error: 'Ya existe una cuenta con ese correo. Inicia sesión.' };
      }
      const nuevo: Usuario = {
        id: 'u-' + Date.now(),
        nombre: datos.nombre,
        correo: datos.correo,
        contrasena: datos.contrasena,
        programa: datos.programa || 'Programa por definir',
        telefono: datos.telefono,
        sede: 'Por definir',
        cedula: 'CC ' + datos.cedula,
        miembroDesde: hoy(),
        etapa: 'Etapa lectiva · Activo',
        iniciales: calcularIniciales(datos.nombre),
        colorAvatar: COLORES_AVATAR[Math.floor(Math.random() * COLORES_AVATAR.length)],
        rating: 0,
        totalResenas: 0,
        totalTrueques: 0,
        totalArticulos: 0,
        rol: 'aprendiz',
        estadoCuenta: 'Activo',
        donacionesRecibidas: 0,
        rolSolicitado: datos.quiereSerDonante ? 'donante' : undefined,
        // RF22: el correo institucional se verifica solo; otro correo queda pendiente de revisión del administrador.
        verificacion: esCorreoInstitucional(datos.correo) ? 'Verificado' : 'Pendiente',
        terminosAceptados: ahora(),
        ultimaConexion: ahora()
      };
      crear(nuevo);
      setUsuarioId(nuevo.id);
      guardarSesionId(nuevo.id);
      return { ok: true, usuario: nuevo };
    },
    [porCorreo, crear]
  );

  const cerrarSesion = useCallback((): void => {
    setUsuarioId(null);
    guardarSesionId(null);
  }, []);

  const actualizarPerfil = useCallback(
    (cambios: Partial<Usuario>): void => {
      if (usuarioId) actualizar(usuarioId, cambios);
    },
    [usuarioId, actualizar]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      usuario,
      rol: usuario?.rol ?? null,
      estaAutenticado: usuario !== null,
      iniciarSesion,
      registrar,
      cerrarSesion,
      actualizarPerfil
    }),
    [usuario, iniciarSesion, registrar, cerrarSesion, actualizarPerfil]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
