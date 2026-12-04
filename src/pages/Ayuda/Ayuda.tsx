import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface Pregunta {
  tema: string;
  p: string;
  r: string;
}

/** RF37 · Preguntas frecuentes. Disponibles dentro de la plataforma y también sin iniciar sesión. */
const PREGUNTAS: Pregunta[] = [
  { tema: 'Cuenta', p: '¿Cómo creo mi cuenta?', r: 'En la pantalla de ingreso elige "Registrarse" y completa tus datos (nombre, correo, teléfono, cédula y contraseña). Debes aceptar los términos y condiciones. Siempre entras como aprendiz.' },
  { tema: 'Cuenta', p: '¿Cómo puedo ser donante?', r: 'Al registrarte marca "Quiero donar a los aprendices". El administrador valida tu solicitud y, si la aprueba, tu cuenta pasa a tener el rol de donante.' },
  { tema: 'Cuenta', p: 'Olvidé mi contraseña, ¿qué hago?', r: 'En el ingreso pulsa "¿Olvidaste tu contraseña?", escribe tu correo y te enviaremos un enlace para crear una nueva.' },
  { tema: 'Cuenta', p: 'Mi cuenta está suspendida', r: 'El administrador puede suspender cuentas que incumplan las reglas. Radica una PQR o escribe a la coordinación de RAS para revisar tu caso.' },
  { tema: 'Trueques', p: '¿Cómo hago un trueque?', r: 'Publica lo que ya no uses, busca en Explorar lo que necesitas y envía una propuesta indicando qué ofreces a cambio. Si te aceptan, coordinan el punto de encuentro por chat.' },
  { tema: 'Trueques', p: '¿Por qué mi publicación no aparece?', r: 'Cada publicación la revisa el administrador antes de hacerse visible. Mientras tanto aparece como "Pendiente" en Mis publicaciones. Si la rechaza, verás el motivo.' },
  { tema: 'Trueques', p: '¿Dónde me encuentro con la otra persona?', r: 'Siempre en las sedes del SENA, en horario de formación. Acuerden el punto exacto por el chat.' },
  { tema: 'Trueques', p: '¿Cómo califico un intercambio?', r: 'Cuando el trueque termina, súbelo con evidencia fotográfica en Mis trueques y califica a la otra persona con estrellas y un comentario.' },
  { tema: 'Donaciones', p: '¿Cómo consigo una donación?', r: 'Entra a Donaciones o filtra por tipo en Explorar, elige la que necesites y pulsa "Contactar al donante". Se abre un chat para coordinar la entrega.' },
  { tema: 'Donaciones', p: '¿Quién tiene prioridad?', r: 'Las donaciones son para aprendices. Quien aún no ha recibido ninguna donación entra con prioridad alta y el donante ve primero su solicitud.' },
  { tema: 'Chat', p: '¿Cómo bloqueo a alguien?', r: 'En el chat, usa el botón "Bloquear". Esa persona no podrá escribirte y tú tampoco a ella hasta que la desbloquees. También puedes reportarla.' },
  { tema: 'Chat', p: '¿Qué pasa si recibo mensajes ofensivos?', r: 'Los mensajes con lenguaje ofensivo se enmascaran automáticamente. Puedes bloquear y reportar a la persona para que el administrador revise el caso.' },
  { tema: 'PQR', p: '¿Cuándo uso una PQR?', r: 'Una petición es una solicitud, una queja es una inconformidad con una persona o servicio, y un reclamo es un derecho que consideras vulnerado. Radícalas en el menú PQR; el administrador responde dentro de la plataforma.' },
  { tema: 'PQR', p: '¿Cómo reporto una publicación o a un usuario?', r: 'Usa el botón "Reportar" en el detalle de la publicación o dentro del chat. El administrador revisa el reporte y decide qué hacer.' }
];

const TEMAS = ['Todos', ...Array.from(new Set(PREGUNTAS.map((q) => q.tema)))];

export function AyudaContenido() {
  const [busqueda, setBusqueda] = useState('');
  const [tema, setTema] = useState('Todos');

  const lista = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return PREGUNTAS.filter((q) => (tema === 'Todos' || q.tema === tema) && (!texto || `${q.p} ${q.r}`.toLowerCase().includes(texto)));
  }, [busqueda, tema]);

  return (
    <>
      <div className="card rx-toolbar">
        <div className="form-field rx-buscar">
          <label htmlFor="busquedaFaq">Buscar en las preguntas</label>
          <input id="busquedaFaq" type="text" placeholder="Ej: contraseña, donación, bloquear..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </div>
      </div>
      <div className="rx-chips">
        {TEMAS.map((t) => (
          <button key={t} type="button" className={'rx-chip' + (tema === t ? ' activo' : '')} onClick={() => setTema(t)}>
            {t}
          </button>
        ))}
      </div>
      {lista.length === 0 ? (
        <div className="card rx-vacio">
          <strong>No encontramos esa pregunta</strong>
          Si no resolvimos tu duda, radica una PQR y el administrador te responderá.
        </div>
      ) : (
        <div className="rx-lista">
          {lista.map((q) => (
            <details className="card rx-faq" key={q.p}>
              <summary>
                <span>{q.p}</span>
                <small>{q.tema}</small>
              </summary>
              <p>{q.r}</p>
            </details>
          ))}
        </div>
      )}
    </>
  );
}

/** Versión dentro del menú (con la sesión iniciada). */
export function Ayuda() {
  const { rol } = useAuth();
  return (
    <div className="container-page">
      <div className="rx-head">
        <div>
          <h1>Ayuda y preguntas frecuentes</h1>
          <p className="text-muted">Resuelve tus dudas sobre trueques, donaciones, chat y cuenta</p>
        </div>
        {rol !== 'administrador' && (
          <Link to="/pqr" className="btn btn-outline">
            ¿No encontraste tu respuesta? Radica una PQR
          </Link>
        )}
      </div>
      <AyudaContenido />
    </div>
  );
}

/** Versión pública: se puede consultar sin iniciar sesión. */
export function PreguntasFrecuentes() {
  const { estaAutenticado } = useAuth();
  return (
    <div className="container-page" style={{ maxWidth: 820, margin: '0 auto', padding: '32px 16px' }}>
      <div className="rx-head">
        <div>
          <h1>Preguntas frecuentes</h1>
          <p className="text-muted">RAS · Red de Apoyo SENA</p>
        </div>
        <Link to={estaAutenticado ? '/inicio' : '/login'} className="btn btn-primary">
          {estaAutenticado ? 'Ir a mi inicio' : 'Iniciar sesión'}
        </Link>
      </div>
      <AyudaContenido />
    </div>
  );
}
