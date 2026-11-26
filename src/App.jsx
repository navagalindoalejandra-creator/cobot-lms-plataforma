import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import Alumnos from './components/Alumnos';
import Profesores from './components/Profesores';
import Tareas from './components/Tareas';
import VistaProfesor from './components/VistaProfesor';
import VistaAlumno from './components/VistaAlumno';
import ModulosExtendidos from './components/ModulosExtendidos';
import ReservaClaseMuestraPublica from './components/ReservaClaseMuestraPublica';
import PagosModulo from './components/PagosModulo';

const leerListaLocal = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

function LogoCobotAcademy({ compact = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0066FF] to-[#0041C4] shadow-md shadow-[#0057FF]/25">
        <svg viewBox="0 0 36 36" className="h-6 w-6 text-white" fill="none" aria-hidden="true">
          <line x1="18" y1="4" x2="18" y2="9" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="18" cy="3.5" r="2" fill="#7DD3FC" />
          <rect x="7" y="9" width="22" height="18" rx="5" stroke="currentColor" strokeWidth="2.4" />
          <circle cx="14" cy="17.5" r="2.2" fill="#7DD3FC" />
          <circle cx="22" cy="17.5" r="2.2" fill="#7DD3FC" />
          <path d="M13.5 22.5C15 23.8 21 23.8 22.5 22.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M11 31H25" stroke="#7DD3FC" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </div>
      <div className="text-left leading-none">
        <div className="flex items-center gap-1">
          <span className={`${compact ? 'text-base' : 'text-xl'} font-black tracking-tight text-[#0F172A]`}>
            COB
          </span>
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-sm border-2 border-[#0057FF] bg-[#E0F2FE]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0057FF]" />
          </span>
          <span className={`${compact ? 'text-base' : 'text-xl'} font-black tracking-tight text-[#0F172A]`}>
            T
          </span>
        </div>
        <span className="mt-1 block text-[10px] font-extrabold tracking-[0.22em] text-[#0057FF]">
          ACADEMY
        </span>
      </div>
    </div>
  );
}

function IconoMenu({ id, activo }) {
  const cls = `h-4 w-4 shrink-0 transition-transform duration-150 ${
    activo ? 'text-white scale-105' : 'text-[#0057FF]'
  }`;

  switch (id) {
    case 'dashboard':
    case 'panel':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case 'alumnos':
    case 'expediente-alumno':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M22 10L12 5 2 10l10 5 10-5z" />
          <path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
        </svg>
      );
    case 'profesores':
    case 'perfil-profesor':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-3.3 3.6-6 8-6s8 2.7 8 6" />
        </svg>
      );
    case 'cursos':
    case 'modulos':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <circle cx="9" cy="11" r="1.5" fill="currentColor" />
          <circle cx="15" cy="11" r="1.5" fill="currentColor" />
          <path d="M9 16h6" strokeLinecap="round" />
        </svg>
      );
    case 'grupos':
    case 'grupos-horarios':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="9" cy="9" r="3" />
          <circle cx="16" cy="10" r="2.5" />
          <path d="M3 19c0-2.8 2.7-5 6-5s6 2.2 6 5" />
        </svg>
      );
    case 'horarios':
    case 'calendario':
    case 'asistencia':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="18" height="17" rx="2.5" />
          <line x1="3" y1="9" x2="21" y2="9" />
          <line x1="8" y1="2" x2="8" y2="6" strokeLinecap="round" />
          <line x1="16" y1="2" x2="16" y2="6" strokeLinecap="round" />
        </svg>
      );
    case 'reportes':
    case 'reportes-historial':
    case 'tareas':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="8" y1="13" x2="16" y2="13" />
        </svg>
      );
    case 'puntos':
    case 'insignias':
    case 'ranking':
    case 'premios-evaluaciones':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2">
          <polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.7 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2" />
        </svg>
      );
    case 'pagos':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <line x1="2" y1="10" x2="22" y2="10" />
        </svg>
      );
    case 'materiales':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      );
    case 'clases-muestra':
    default:
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <polygon points="10 8.5 16 12 10 15.5 10 8.5" fill="currentColor" />
        </svg>
      );
  }
}

function ResumenAdmin({ onIrA }) {
  const [conteos, setConteos] = useState({
    alumnos: 0,
    profesores: 0,
    grupos: 1,
    cursos: 2,
    reportesPendientes: 0,
    actividadReciente: [],
  });
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const cargarResumen = async () => {
      setCargando(true);
      const [profRes, alumRes, tarRes] = await Promise.all([
        supabase.from('profesores').select('id, nombre', { count: 'exact' }),
        supabase.from('alumnos').select('id, nombre, grupo', { count: 'exact' }),
        supabase
          .from('tareas')
          .select('id, titulo', { count: 'exact' })
          .order('id', { ascending: false })
          .limit(3),
      ]);

      const listaCursos = leerListaLocal('cobot_lms_cursos_v2', [
        { rama: 'Robótica', nombre: 'Robótica ZMROBO', nivel: 'Básico' },
      ]);
      const listaGrupos = leerListaLocal('cobot_lms_grupos_v2', [
        { nombre: 'Grupo Sabatino A', curso: 'Robótica ZMROBO' },
      ]);
      const listaReportes = leerListaLocal('cobot_lms_reportes_v2', []);
      const pendientes = listaReportes.filter(
        (r) => (r.estado || '').toLowerCase() === 'pendiente'
      ).length;

      const actividad = [];
      (tarRes.data || []).forEach((t) => {
        actividad.push(`Práctica registrada: ${t.titulo}`);
      });
      if (listaGrupos[0]) {
        actividad.push(`Grupo activo: ${listaGrupos[0].nombre} (${listaGrupos[0].curso})`);
      }

      setConteos({
        alumnos: alumRes.count ?? 0,
        profesores: profRes.count ?? 0,
        grupos: listaGrupos.length,
        cursos: listaCursos.length,
        reportesPendientes: pendientes,
        actividadReciente: actividad.slice(0, 4),
      });
      setCargando(false);
    };

    cargarResumen();
  }, []);

  const tarjetas = [
    {
      titulo: 'Alumnos',
      total: conteos.alumnos,
      desc: 'Cuentas, estados y consulta de expediente.',
      destino: 'alumnos',
      btn: 'Ver Alumnos',
      badgeBg: 'bg-[#E0F2FE] text-[#0369A1]',
    },
    {
      titulo: 'Profesores',
      total: conteos.profesores,
      desc: 'Cuentas docentes y permisos.',
      destino: 'profesores',
      btn: 'Ver Profesores',
      badgeBg: 'bg-[#DBEAFE] text-[#0041C4]',
    },
    {
      titulo: 'Grupos',
      total: conteos.grupos,
      desc: 'Grupos creados y asignaciones.',
      destino: 'grupos',
      btn: 'Ver Grupos',
      badgeBg: 'bg-[#E0F2FE] text-[#0284C7]',
    },
    {
      titulo: 'Cursos',
      total: conteos.cursos,
      desc: 'Ramas, cursos y niveles.',
      destino: 'cursos',
      btn: 'Ver Cursos',
      badgeBg: 'bg-[#DBEAFE] text-[#0057FF]',
    },
    {
      titulo: 'Reportes pendientes',
      total: conteos.reportesPendientes,
      desc: 'Reportes por revisar o completar.',
      destino: 'reportes',
      btn: 'Ver Reportes',
      badgeBg: 'bg-[#FEF3C7] text-[#92400E]',
    },
  ];

  return (
    <div style={{ color: '#0F172A' }} className="space-y-6 text-[#0F172A]">
      <div className="rounded-3xl border border-[#BAE6FD] bg-white p-6 shadow-md shadow-[#0057FF]/5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#E0F2FE] px-3.5 py-1 text-xs font-extrabold text-[#0057FF]">
            <span className="h-2 w-2 rounded-full bg-[#0057FF]" />
            Perfil Administración · Cobot Academy 360
          </span>
          <span className="rounded-full border border-[#BAE6FD] bg-[#F0F9FF] px-3 py-1 text-xs font-semibold text-[#0F172A]">
            Gestión activa
          </span>
        </div>

        <h2 style={{ color: '#0F172A' }} className="mt-3 text-2xl font-black tracking-tight text-[#0F172A]">
          Dashboard · Cobot Academy
        </h2>
        <p className="mt-1 text-sm font-medium text-[#334155]">
          Resumen general de alumnos, profesores, grupos, cursos, reportes pendientes y actividad relevante.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tarjetas.map((item) => (
            <div
              key={item.titulo}
              className="group flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-gradient-to-b from-[#F8FAFC] to-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-[#0057FF]/40 hover:shadow-md hover:shadow-[#0057FF]/10"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#334155]">
                    {item.titulo}
                  </p>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${item.badgeBg}`}>
                    Cobot
                  </span>
                </div>
                <p
                  style={{ color: '#0057FF' }}
                  className="mt-3 text-3xl font-black text-[#0057FF]"
                >
                  {cargando ? '...' : item.total}
                </p>
                <p className="mt-1 text-sm text-[#334155]">{item.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => onIrA(item.destino)}
                className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-[#0057FF] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#0041C4]"
              >
                <span>{item.btn}</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          ))}

          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#BAE6FD] bg-gradient-to-b from-[#F0F9FF] to-white p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-[#0057FF]/10">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0369A1]">
                Actividad relevante
              </p>
              {cargando ? (
                <p className="mt-2 text-sm text-[#475569]">Cargando...</p>
              ) : conteos.actividadReciente.length === 0 ? (
                <p className="mt-2 text-sm text-[#334155]">Sin actividad reciente registrada.</p>
              ) : (
                <ul className="mt-2.5 space-y-2 text-xs font-medium text-[#0F172A]">
                  {conteos.actividadReciente.map((act, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0057FF]" />
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <button
              type="button"
              onClick={() => onIrA('reportes')}
              className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-[#0057FF]/30 bg-white px-4 py-2 text-xs font-bold text-[#0057FF] transition hover:bg-[#E0F2FE]"
            >
              <span>Ver seguimiento</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const SECCIONES_MODULOS = [
  'cursos',
  'modulos',
  'grupos',
  'horarios',
  'reportes',
  'puntos',
  'insignias',
  'ranking',
  'materiales',
  'clases-muestra',
  'calendario',
];

const SECCIONES_PROFESOR = [
  'panel',
  'perfil-profesor',
  'grupos-horarios',
  'asistencia',
  'premios-evaluaciones',
  'reportes-historial',
];

const SECCIONES_ALUMNO = [
  'expediente-alumno',
  'ranking',
  'materiales',
  'clases-muestra',
];

export default function App() {
  const [sesion, setSesion] = useState(null);
  const [vistaPublicaReserva, setVistaPublicaReserva] = useState(() =>
    typeof window !== 'undefined' &&
    window.location.search.includes('reserva-clase-muestra=1')
  );
  const [rolSeleccionado, setRolSeleccionado] = useState('Administración');
  const [correo, setCorreo] = useState('admin@cobotacademy.mx');
  const [password, setPassword] = useState('');
  const [errorLogin, setErrorLogin] = useState('');
  const [menuId, setMenuId] = useState('dashboard');

  const menusPorRol = {
    Administración: [
      { id: 'dashboard', label: 'Dashboard' },
      { id: 'alumnos', label: 'Alumnos' },
      { id: 'profesores', label: 'Profesores' },
      { id: 'cursos', label: 'Cursos' },
      { id: 'modulos', label: 'Módulos' },
      { id: 'grupos', label: 'Grupos' },
      { id: 'horarios', label: 'Horarios' },
      { id: 'tareas', label: 'Tareas' },
      { id: 'reportes', label: 'Reportes' },
      { id: 'puntos', label: 'Puntos' },
      { id: 'insignias', label: 'Insignias' },
      { id: 'ranking', label: 'Ranking' },
      { id: 'pagos', label: 'Pagos' },
      { id: 'materiales', label: 'Materiales' },
      { id: 'clases-muestra', label: 'Clases muestra' },
      { id: 'calendario', label: 'Calendario' },
    ],
    Profesor: [
      { id: 'panel', label: 'Panel de seguimiento' },
      { id: 'perfil-profesor', label: 'Datos del profesor' },
      { id: 'grupos-horarios', label: 'Mis grupos y horarios' },
      { id: 'asistencia', label: 'Asistencia y avance' },
      { id: 'premios-evaluaciones', label: 'Puntos, insignias y eval.' },
      { id: 'reportes-historial', label: 'Reportes e historial' },
      { id: 'tareas', label: 'Tareas y prácticas' },
    ],
    Alumno: [
      { id: 'expediente-alumno', label: 'Mi Expediente' },
      { id: 'ranking', label: 'Ranking e Insignias' },
      { id: 'pagos', label: 'Pagos' },
      { id: 'materiales', label: 'Materiales' },
      { id: 'clases-muestra', label: 'Clases muestra' },
    ],
  };

  const cambiarRolLogin = (nuevoRol) => {
    setRolSeleccionado(nuevoRol);
    setErrorLogin('');
    if (nuevoRol === 'Administración') setCorreo('admin@cobotacademy.mx');
    if (nuevoRol === 'Profesor') setCorreo('docente@cobotacademy.mx');
    if (nuevoRol === 'Alumno') setCorreo('alumno@cobotacademy.mx');
  };

  const iniciarSesion = (e) => {
    e.preventDefault();
    if (!correo.trim()) {
      setErrorLogin('Ingresa un correo institucional para continuar.');
      return;
    }

    setSesion({ rol: rolSeleccionado, correo: correo.trim() });
    setErrorLogin('');

    if (rolSeleccionado === 'Administración') setMenuId('dashboard');
    if (rolSeleccionado === 'Profesor') setMenuId('panel');
    if (rolSeleccionado === 'Alumno') setMenuId('expediente-alumno');
  };

  const cerrarSesion = () => {
    setSesion(null);
    setPassword('');
    setErrorLogin('');
  };

  if (!sesion && vistaPublicaReserva) {
    return (
      <ReservaClaseMuestraPublica onVolverLogin={() => setVistaPublicaReserva(false)} />
    );
  }

  if (!sesion) {
    return (
      <div
        style={{ color: '#0F172A' }}
        className="min-h-screen bg-gradient-to-br from-[#E0F2FE] via-[#F8FAFC] to-[#DBEAFE] flex items-center justify-center p-4 text-[#0F172A]"
      >
        <div className="w-full max-w-md rounded-3xl border border-[#BAE6FD] bg-white p-8 shadow-xl shadow-[#0057FF]/10 space-y-6">
          <div className="flex flex-col items-center text-center space-y-2">
            <LogoCobotAcademy />
            <span className="mt-2 inline-block rounded-full bg-[#E0F2FE] px-3 py-1 text-[11px] font-bold text-[#0057FF]">
              Forjando futuros brillantes · LMS
            </span>
            <h1
              style={{ color: '#0F172A' }}
              className="pt-1 text-2xl font-black tracking-tight text-[#0F172A]"
            >
              Plataforma LMS Inteligente
            </h1>
            <p className="text-xs font-medium text-[#334155]">
              Selecciona tu perfil de acceso para continuar
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F0F9FF] p-1.5 border border-[#E0F2FE]">
            {['Administración', 'Profesor', 'Alumno'].map((rol) => {
              const activo = rolSeleccionado === rol;
              return (
                <button
                  key={rol}
                  type="button"
                  onClick={() => cambiarRolLogin(rol)}
                  className={`rounded-xl py-2 text-xs font-bold transition ${
                    activo
                      ? 'bg-[#0057FF] text-white shadow-sm shadow-[#0057FF]/30'
                      : 'text-[#0F172A] hover:bg-white'
                  }`}
                >
                  {rol}
                </button>
              );
            })}
          </div>

          <form onSubmit={iniciarSesion} className="space-y-4">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-[#0057FF]" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <polyline points="3 7 12 13 21 7" />
                </svg>
                <span>Correo institucional</span>
              </label>
              <input
                type="email"
                required
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="usuario@cobotacademy.mx"
                className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-[#0F172A] transition focus:border-[#0057FF] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-[#0057FF]" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
                <span>Contraseña</span>
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-[#0F172A] transition focus:border-[#0057FF] focus:bg-white focus:outline-none"
              />
            </div>

            {errorLogin && (
              <p className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-bold text-[#991B1B]">
                {errorLogin}
              </p>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0057FF] py-2.5 text-sm font-bold text-white shadow-md shadow-[#0057FF]/25 transition hover:bg-[#0041C4]"
            >
              <span>Entrar como {rolSeleccionado}</span>
              <span aria-hidden="true">→</span>
            </button>

            <button
              type="button"
              onClick={() => setVistaPublicaReserva(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#0057FF]/30 bg-[#F0F9FF] py-2.5 text-xs font-bold text-[#0057FF] transition hover:bg-[#E0F2FE]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2">
                <rect x="3" y="4" width="18" height="17" rx="2.5" />
                <line x1="3" y1="9" x2="21" y2="9" />
                <line x1="12" y1="13" x2="12" y2="17" strokeLinecap="round" />
                <line x1="10" y1="15" x2="14" y2="15" strokeLinecap="round" />
              </svg>
              <span>Reservar clase muestra (Enlace para prospectos)</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  const opcionesMenu = menusPorRol[sesion.rol] || [];

  return (
    <div
      style={{ color: '#0F172A' }}
      className="min-h-screen bg-gradient-to-br from-[#F0F9FF] via-[#F8FAFC] to-[#E0F2FE]/60 flex flex-col md:flex-row text-[#0F172A]"
    >
      <aside className="w-full md:w-68 shrink-0 border-b md:border-b-0 md:border-r border-[#BAE6FD] bg-white flex flex-col justify-between shadow-sm">
        <div className="p-4 space-y-5">
          <div className="rounded-2xl border border-[#E0F2FE] bg-gradient-to-br from-[#F0F9FF] to-white p-3.5 text-center">
            <div className="flex justify-center">
              <LogoCobotAcademy compact />
            </div>
            <p className="mt-2.5 inline-block rounded-full bg-[#0057FF] px-3 py-0.5 text-xs font-bold text-white">
              {sesion.rol}
            </p>
            <p className="mt-1.5 truncate text-xs font-medium text-[#334155]">{sesion.correo}</p>
          </div>

          <nav className="space-y-1">
            {opcionesMenu.map((item) => {
              const activo = menuId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMenuId(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-bold transition ${
                    activo
                      ? 'bg-[#0057FF] text-white shadow-sm shadow-[#0057FF]/25'
                      : 'text-[#0F172A] hover:bg-[#F0F9FF] hover:text-[#0057FF]'
                  }`}
                >
                  <IconoMenu id={item.id} activo={activo} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-[#E2E8F0] p-4">
          <button
            type="button"
            onClick={cerrarSesion}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white py-2 text-xs font-bold text-[#0F172A] transition hover:border-[#0057FF] hover:bg-[#F0F9FF] hover:text-[#0057FF]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#0057FF]" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
        <div className="mx-auto max-w-6xl">
          {menuId === 'dashboard' && sesion.rol === 'Administración' && (
            <ResumenAdmin onIrA={setMenuId} />
          )}
          {menuId === 'profesores' && sesion.rol === 'Administración' && <Profesores />}
          {menuId === 'alumnos' && sesion.rol === 'Administración' && <Alumnos />}
          {menuId === 'tareas' &&
            (sesion.rol === 'Profesor' || sesion.rol === 'Administración') && <Tareas />}
          {menuId === 'pagos' &&
            (sesion.rol === 'Administración' || sesion.rol === 'Alumno') && (
              <PagosModulo rol={sesion.rol} />
            )}
          {sesion.rol === 'Profesor' && SECCIONES_PROFESOR.includes(menuId) && (
            <VistaProfesor seccion={menuId} />
          )}
          {sesion.rol === 'Alumno' && SECCIONES_ALUMNO.includes(menuId) && (
            <VistaAlumno seccion={menuId} />
          )}
          {sesion.rol === 'Administración' && SECCIONES_MODULOS.includes(menuId) && (
            <ModulosExtendidos seccion={menuId} rol={sesion.rol} />
          )}
        </div>
      </main>
    </div>
  );
}