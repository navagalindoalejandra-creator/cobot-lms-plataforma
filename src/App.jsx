import { useEffect, useRef, useState } from 'react';
import { supabase } from './supabaseClient';
import Alumnos from './components/Alumnos';
import Profesores from './components/Profesores';
import Planeaciones from './components/Planeaciones';
import VistaProfesor from './components/VistaProfesor';
import VistaAlumno from './components/VistaAlumno';
import ModulosExtendidos from './components/ModulosExtendidos';
import Calendario from './components/Calendario';
import { ConfirmHost } from './components/ui';
import ReservaClaseMuestraPublica from './components/ReservaClaseMuestraPublica';
import PagosModulo from './components/PagosModulo';
import Sugerencias from './components/Sugerencias';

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

function LogoCobotAcademy({ compact = false, claro = false }) {
  // Logo oficial de Cobot Academy (archivo frontend/public/logo-cobot.png, fondo blanco)
  // claro = fondo azul (menú): usa la versión sin fondo con letras blancas
  const img = (
    <img
      src={claro ? '/logo-cobot-blanco.png' : '/logo-cobot.png'}
      alt="Cobot Academy"
      draggable="false"
      className={`${compact ? 'h-20' : 'h-28'} w-auto select-none`}
    />
  );
  if (claro) return <div className="inline-flex select-none">{img}</div>;
  return <div className="inline-flex select-none">{img}</div>;
}

const SECCIONES_ADMIN = [
  { t: 'Principal', ids: ['dashboard'] },
  { t: 'Personas', ids: ['alumnos', 'profesores'] },
  { t: 'Académico', ids: ['cursos', 'modulos', 'grupos', 'horarios', 'planeaciones', 'materiales'] },
  { t: 'Seguimiento', ids: ['reportes', 'puntos', 'insignias', 'ranking'] },
  { t: 'Administración', ids: ['pagos', 'sugerencias', 'configuracion'] },
  { t: 'Clases muestra', ids: ['clases-muestra', 'calendario'] },
];

const COLOR_ICONO = {
  dashboard: 'text-[#7DD3FC]', alumnos: 'text-[#93C5FD]', profesores: 'text-[#A5B4FC]',
  cursos: 'text-[#C4B5FD]', modulos: 'text-[#D8B4FE]', grupos: 'text-[#5EEAD4]', horarios: 'text-[#67E8F9]',
  planeaciones: 'text-[#FDE68A]', materiales: 'text-[#FDBA74]',
  reportes: 'text-[#FCA5A5]', puntos: 'text-[#FCD34D]', insignias: 'text-[#F9A8D4]', ranking: 'text-[#FDBA74]',
  pagos: 'text-[#86EFAC]', sugerencias: 'text-[#7DD3FC]', configuracion: 'text-[#CBD5E1]',
  'clases-muestra': 'text-[#F0ABFC]', calendario: 'text-[#67E8F9]',
};

function IconoMenu({ id, activo, tono = 'menu' }) {
  const cls =
    tono === 'card'
      ? 'h-5 w-5 shrink-0'
      : `h-4 w-4 shrink-0 ${activo ? 'text-white' : COLOR_ICONO[id] || 'text-[#9DB7F5]'}`;

  switch (id) {
    case 'configuracion':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
        </svg>
      );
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
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 12 12 17 22 12" />
          <polyline points="2 17 12 22 22 17" />
        </svg>
      );
    case 'modulos':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="9" y1="6" x2="20" y2="6" /><line x1="9" y1="12" x2="20" y2="12" /><line x1="9" y1="18" x2="20" y2="18" />
          <circle cx="4.5" cy="6" r="1.2" fill="currentColor" /><circle cx="4.5" cy="12" r="1.2" fill="currentColor" /><circle cx="4.5" cy="18" r="1.2" fill="currentColor" />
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
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3" />
          <rect x="9" y="2" width="6" height="4" rx="1" />
          <line x1="9" y1="17" x2="9" y2="13" /><line x1="12" y1="17" x2="12" y2="10" /><line x1="15" y1="17" x2="15" y2="14" />
        </svg>
      );
    case 'planeaciones':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="8" y1="13" x2="16" y2="13" />
        </svg>
      );
    case 'sugerencias':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          <line x1="8" y1="9" x2="16" y2="9" /><line x1="8" y1="13" x2="13" y2="13" />
        </svg>
      );
    case 'puntos':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      );
    case 'insignias':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="6" />
          <path d="M15.5 13.5 17 22l-5-3-5 3 1.5-8.5" />
        </svg>
      );
    case 'ranking':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 21h8M12 17v4" />
          <path d="M7 4h10v5a5 5 0 0 1-10 0V4z" />
          <path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />
        </svg>
      );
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

function Donut({ valor, color = '#0057FF', etiqueta }) {
  const v = Math.max(0, Math.min(100, Number(valor) || 0));
  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="relative h-28 w-28 rounded-full"
        style={{ background: `conic-gradient(${color} ${v * 3.6}deg, #E5E9F2 0deg)` }}
      >
        <div className="absolute inset-3 flex items-center justify-center rounded-full bg-white">
          <span className="text-xl font-bold text-[#0F172A]">{v}%</span>
        </div>
      </div>
      <p className="text-xs font-medium text-[#64748B]">{etiqueta}</p>
    </div>
  );
}

function Barras({ datos, color = '#0057FF', sufijo = '' }) {
  if (!datos.length) return <p className="text-sm text-[#64748B]">Sin datos todavía.</p>;
  const max = Math.max(1, ...datos.map((d) => d.valor));
  return (
    <div className="space-y-3">
      {datos.map((d) => (
        <div key={d.etiqueta}>
          <div className="mb-1 flex justify-between gap-2 text-xs">
            <span className="truncate font-medium text-[#334155]">{d.etiqueta}</span>
            <span className="shrink-0 font-semibold text-[#0F172A]">
              {d.valor}
              {sufijo}
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#E5E9F2]">
            <div
              className="h-2 rounded-full"
              style={{ width: `${(d.valor / max) * 100}%`, background: color }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Panel({ titulo, children }) {
  return (
    <div className="rounded-xl border border-[#E5E9F2] bg-white p-5 shadow-sm">
      <h3 className="mb-4 text-sm font-semibold text-[#0F172A]">{titulo}</h3>
      {children}
    </div>
  );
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
  const [alumnosLista, setAlumnosLista] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const cargarResumen = async () => {
      setCargando(true);
      const [profRes, alumRes, tarRes] = await Promise.all([
        supabase.from('profesores').select('id, nombre', { count: 'exact' }),
        supabase
          .from('alumnos')
          .select('id, nombre, grupo, nivel, asistencia, puntos, progreso', { count: 'exact' }),
        supabase
          .from('planeaciones')
          .select('id, titulo', { count: 'exact' })
          .order('id', { ascending: false })
          .limit(3),
      ]);

      const { count: totalCursos } = await supabase
        .from('cursos')
        .select('id', { count: 'exact', head: true });

      const listaCursos = leerListaLocal('cobot_lms_cursos_v2', [
        { rama: 'Robótica', nombre: 'Robótica ZMROBO', nivel: 'Básico' },
      ]);
      const { data: gruposData } = await supabase
        .from('grupos_clase')
        .select('nombre, curso')
        .order('id', { ascending: false });
      const listaGrupos = gruposData || [];
      const { count: pendientes } = await supabase
        .from('reportes_alumno')
        .select('id', { count: 'exact', head: true })
        .eq('estado', 'Pendiente');

      const actividad = [];
      (tarRes.data || []).forEach((t) => {
        actividad.push(`Planeación registrada: ${t.titulo}`);
      });
      if (listaGrupos[0]) {
        actividad.push(`Grupo activo: ${listaGrupos[0].nombre} (${listaGrupos[0].curso})`);
      }

      setAlumnosLista(alumRes.data || []);
      setConteos({
        alumnos: alumRes.count ?? 0,
        profesores: profRes.count ?? 0,
        grupos: listaGrupos.length,
        cursos: totalCursos ?? listaCursos.length,
        reportesPendientes: pendientes ?? 0,
        actividadReciente: actividad.slice(0, 4),
      });
      setCargando(false);
    };

    cargarResumen();
  }, []);

  const tarjetas = [
    { titulo: 'Alumnos', total: conteos.alumnos, destino: 'alumnos', icono: 'alumnos', chip: 'bg-[#EAF1FF] text-[#0057FF]' },
    { titulo: 'Profesores', total: conteos.profesores, destino: 'profesores', icono: 'profesores', chip: 'bg-[#E0F7FA] text-[#0284C7]' },
    { titulo: 'Grupos', total: conteos.grupos, destino: 'grupos', icono: 'grupos', chip: 'bg-[#DCFCE7] text-[#16A34A]' },
    { titulo: 'Cursos', total: conteos.cursos, destino: 'cursos', icono: 'cursos', chip: 'bg-[#EDE9FE] text-[#7C3AED]' },
    { titulo: 'Reportes pendientes', total: conteos.reportesPendientes, destino: 'reportes', icono: 'reportes', chip: 'bg-[#FEF3C7] text-[#D97706]' },
  ];

  const porGrupo = Object.entries(
    alumnosLista.reduce((acc, a) => {
      const g = a.grupo || 'Sin grupo';
      acc[g] = (acc[g] || 0) + 1;
      return acc;
    }, {})
  )
    .map(([etiqueta, valor]) => ({ etiqueta, valor }))
    .sort((x, y) => y.valor - x.valor)
    .slice(0, 6);

  const promedio = (campo) =>
    alumnosLista.length
      ? Math.round(
          alumnosLista.reduce((suma, a) => suma + (Number(a[campo]) || 0), 0) / alumnosLista.length
        )
      : 0;

  const top = [...alumnosLista]
    .sort((x, y) => (Number(y.puntos) || 0) - (Number(x.puntos) || 0))
    .slice(0, 5)
    .map((a) => ({ etiqueta: a.nombre, valor: Number(a.puntos) || 0 }));

  return (
    <div className="space-y-6 text-[#0F172A]">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0057FF] via-[#0A47C9] to-[#0A2A6B] p-6 text-white">
        <div className="absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/10" />
        <div className="absolute -bottom-16 right-28 h-40 w-40 rounded-full bg-white/10" />
        <p className="relative text-xs font-semibold uppercase tracking-wider text-[#BFD4FF]">
          Panel de administración
        </p>
        <h2 className="relative mt-1 text-2xl font-bold">Resumen general de Cobot Academy</h2>
        <p className="relative mt-1 max-w-xl text-sm text-[#DCE7FF]">
          Alumnos, profesores, grupos, cursos y reportes pendientes en un solo lugar.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {tarjetas.map((item) => (
          <button
            key={item.titulo}
            type="button"
            onClick={() => onIrA(item.destino)}
            className="flex items-center gap-3 rounded-xl border border-[#E5E9F2] bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[#0057FF]/40 hover:shadow-md"
          >
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.chip}`}>
              <IconoMenu id={item.icono} tono="card" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-medium text-[#64748B]">{item.titulo}</span>
              <span className="block text-2xl font-bold leading-tight">{cargando ? '…' : item.total}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel titulo="Alumnos por grupo">
          <Barras datos={porGrupo} />
        </Panel>
        <Panel titulo="Asistencia y progreso promedio">
          <div className="flex items-center justify-around">
            <Donut valor={promedio('asistencia')} etiqueta="Asistencia" color="#16A34A" />
            <Donut valor={promedio('progreso')} etiqueta="Progreso" color="#0057FF" />
          </div>
        </Panel>
        <Panel titulo="Top 5 por puntos">
          <Barras datos={top} color="#D97706" sufijo=" pts" />
        </Panel>
      </div>

      <div className="rounded-xl border border-[#E5E9F2] bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-[#E5E9F2] px-5 py-3">
          <h3 className="text-sm font-semibold">Actividad reciente</h3>
          <button
            type="button"
            onClick={() => onIrA('reportes')}
            className="text-xs font-medium text-[#0057FF] hover:underline"
          >
            Ver reportes →
          </button>
        </div>
        <div className="px-5 py-3">
          {cargando ? (
            <p className="text-sm text-[#64748B]">Cargando...</p>
          ) : conteos.actividadReciente.length === 0 ? (
            <p className="text-sm text-[#64748B]">Sin actividad reciente registrada.</p>
          ) : (
            <ul className="divide-y divide-[#F1F5F9] text-sm">
              {conteos.actividadReciente.map((act, i) => (
                <li key={i} className="flex items-center gap-2 py-2">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#0057FF]" />
                  <span>{act}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

const SECCIONES_MODULOS = [
  'configuracion',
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
];

export default function App() {
  const [sesion, setSesion] = useState(null);
  const [vistaPublicaReserva, setVistaPublicaReserva] = useState(() =>
    typeof window !== 'undefined' &&
    window.location.search.includes('reserva-clase-muestra=1')
  );
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [verPassword, setVerPassword] = useState(false);
  const [errorLogin, setErrorLogin] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [cargandoSesion, setCargandoSesion] = useState(true);
  const [intentosFallidos, setIntentosFallidos] = useState(0);
  const [bloqueadoHasta, setBloqueadoHasta] = useState(0);
  const usuarioActual = useRef(null);
  const [menuId, setMenuId] = useState('dashboard');
  // Menú lateral interactivo
  const [menuColapsado, setMenuColapsado] = useState(() => {
    try { return localStorage.getItem('cobot_menu_colapsado') === '1'; } catch { return false; }
  });
  const [seccionesCerradas, setSeccionesCerradas] = useState([]);
  const [busquedaMenu, setBusquedaMenu] = useState('');
  const [menuMovil, setMenuMovil] = useState(false);
  const alternarColapso = () =>
    setMenuColapsado((v) => {
      try { localStorage.setItem('cobot_menu_colapsado', v ? '0' : '1'); } catch { /* sin almacenamiento */ }
      return !v;
    });
  const alternarSeccion = (t) =>
    setSeccionesCerradas((arr) => (arr.includes(t) ? arr.filter((x) => x !== t) : [...arr, t]));

  const menusPorRol = {
    Administración: [
      { id: 'dashboard', label: 'Dashboard' },
      { id: 'alumnos', label: 'Alumnos' },
      { id: 'profesores', label: 'Profesores' },
      { id: 'cursos', label: 'Cursos' },
      { id: 'modulos', label: 'Módulos' },
      { id: 'grupos', label: 'Grupos' },
      { id: 'horarios', label: 'Horarios' },
      { id: 'planeaciones', label: 'Planeaciones' },
      { id: 'reportes', label: 'Reportes' },
      { id: 'puntos', label: 'Puntos' },
      { id: 'insignias', label: 'Insignias' },
      { id: 'ranking', label: 'Ranking' },
      { id: 'pagos', label: 'Pagos' },
      { id: 'sugerencias', label: 'Sugerencias' },
      { id: 'materiales', label: 'Materiales' },
      { id: 'clases-muestra', label: 'Clases muestra' },
      { id: 'calendario', label: 'Calendario' },
      { id: 'configuracion', label: 'Configuración' },
    ],
    Profesor: [
      { id: 'panel', label: 'Panel de seguimiento' },
      { id: 'perfil-profesor', label: 'Datos del profesor' },
      { id: 'grupos-horarios', label: 'Mis grupos y horarios' },
      { id: 'asistencia', label: 'Asistencia y avance' },
      { id: 'premios-evaluaciones', label: 'Puntos, insignias y eval.' },
      { id: 'reportes-historial', label: 'Reportes e historial' },
      { id: 'planeaciones', label: 'Planeaciones' },
      { id: 'calendario', label: 'Calendario' },
    ],
    Alumno: [
      { id: 'expediente-alumno', label: 'Mi Expediente' },
      { id: 'ranking', label: 'Ranking e Insignias' },
      { id: 'pagos', label: 'Pagos' },
      { id: 'materiales', label: 'Materiales' },
      { id: 'sugerencias', label: 'Sugerencias y quejas' },
    ],
  };

  const MENU_INICIAL = { Administración: 'dashboard', Profesor: 'panel', Alumno: 'expediente-alumno' };
  const ROLES_DB = { admin: 'Administración', profesor: 'Profesor', alumno: 'Alumno' };

  useEffect(() => {
    let vivo = true;

    const cargarPerfil = async (user) => {
      if (!user) {
        usuarioActual.current = null;
        if (vivo) {
          setSesion(null);
          setCargandoSesion(false);
        }
        return;
      }
      if (usuarioActual.current === user.id) return; // evita recargar al refrescar el token
      usuarioActual.current = user.id;

      const { data, error } = await supabase
        .from('perfiles')
        .select('rol, nombre, activo, alumno_id')
        .eq('id', user.id)
        .maybeSingle();
      if (!vivo) return;

      const rol = data ? ROLES_DB[data.rol] : null;
      if (error || !data || data.activo === false || !rol) {
        usuarioActual.current = null;
        await supabase.auth.signOut();
        setSesion(null);
        setErrorLogin('Tu cuenta no tiene acceso a la plataforma. Contacta a Administración.');
      } else {
        setSesion({ rol, correo: user.email, nombre: data.nombre, alumnoId: data.alumno_id });
        setMenuId(MENU_INICIAL[rol]);
        setErrorLogin('');
      }
      setCargandoSesion(false);
    };

    // setTimeout evita bloquear el callback de auth de Supabase
    const { data: sub } = supabase.auth.onAuthStateChange((_evento, session) => {
      setTimeout(() => cargarPerfil(session?.user ?? null), 0);
    });

    return () => {
      vivo = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const iniciarSesion = async (e) => {
    e.preventDefault();
    setErrorLogin('');

    if (bloqueadoHasta && Date.now() < bloqueadoHasta) {
      const seg = Math.ceil((bloqueadoHasta - Date.now()) / 1000);
      setErrorLogin(`Demasiados intentos. Espera ${seg} segundos e inténtalo de nuevo.`);
      return;
    }
    if (!correo.trim() || !password) {
      setErrorLogin('Ingresa tu correo y tu contraseña.');
      return;
    }

    setEnviando(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: correo.trim(),
      password,
    });
    setEnviando(false);

    if (error) {
      const total = intentosFallidos + 1;
      setIntentosFallidos(total);
      if (total >= 5) {
        setBloqueadoHasta(Date.now() + 30000);
        setIntentosFallidos(0);
        setErrorLogin('Demasiados intentos fallidos. Espera 30 segundos.');
      } else {
        setErrorLogin('Correo o contraseña incorrectos.');
      }
      return;
    }
    setIntentosFallidos(0);
    setPassword('');
  };

  const recuperarPassword = async () => {
    if (!correo.trim()) {
      setErrorLogin('Escribe tu correo y vuelve a pulsar "Olvidé mi contraseña".');
      return;
    }
    await supabase.auth.resetPasswordForEmail(correo.trim(), {
      redirectTo: window.location.origin,
    });
    setErrorLogin('Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.');
  };

  const cerrarSesion = async () => {
    usuarioActual.current = null;
    await supabase.auth.signOut();
    setSesion(null);
    setPassword('');
    setErrorLogin('');
  };

  if (!sesion && vistaPublicaReserva) {
    return (
      <ReservaClaseMuestraPublica onVolverLogin={() => setVistaPublicaReserva(false)} />
    );
  }

  if (cargandoSesion) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F6FA] text-sm text-[#64748B]">
        Cargando…
      </div>
    );
  }

  if (!sesion) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#E0F2FE] via-[#F8FAFC] to-[#DBEAFE] p-4 text-[#0F172A]">
        <div className="w-full max-w-md space-y-6 rounded-2xl border border-[#E5E9F2] bg-white p-8 shadow-xl shadow-[#0057FF]/10">
          <div className="flex flex-col items-center space-y-2 text-center">
            <LogoCobotAcademy />
            <h1 className="pt-3 text-2xl font-bold tracking-tight">Plataforma LMS</h1>
            <p className="text-sm text-[#64748B]">
              Inicia sesión con tu cuenta institucional. Si aún no tienes una, solicítala a Administración.
            </p>
          </div>

          <form onSubmit={iniciarSesion} className="space-y-4" autoComplete="on">
            <div>
              <label htmlFor="correo" className="mb-1.5 block text-xs font-semibold text-[#0F172A]">
                Correo institucional
              </label>
              <input
                id="correo"
                type="email"
                required
                autoComplete="username"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="usuario@cobotacademy.mx"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-[#0F172A]">
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={verPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tu contraseña"
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 pr-16 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setVerPassword((v) => !v)}
                  className="absolute inset-y-0 right-3 text-xs font-semibold text-[#0057FF]"
                >
                  {verPassword ? 'Ocultar' : 'Ver'}
                </button>
              </div>
            </div>

            {errorLogin && (
              <p role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#991B1B]">
                {errorLogin}
              </p>
            )}

            <button
              type="submit"
              disabled={enviando}
              className="flex w-full items-center justify-center rounded-lg bg-[#0057FF] py-2.5 text-sm font-semibold text-white transition hover:bg-[#0041C4] disabled:opacity-60"
            >
              {enviando ? 'Verificando…' : 'Iniciar sesión'}
            </button>

            <button
              type="button"
              onClick={recuperarPassword}
              className="block w-full text-center text-xs font-medium text-[#64748B] hover:text-[#0057FF]"
            >
              Olvidé mi contraseña
            </button>

            <div className="border-t border-[#E5E9F2] pt-4">
              <button
                type="button"
                onClick={() => setVistaPublicaReserva(true)}
                className="flex w-full items-center justify-center rounded-lg border border-[#0057FF]/30 bg-[#F0F9FF] py-2.5 text-xs font-semibold text-[#0057FF] transition hover:bg-[#E0F2FE]"
              >
                Reservar clase muestra (enlace para prospectos)
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }


  const opcionesMenu = menusPorRol[sesion.rol] || [];
  const itemActual = opcionesMenu.find((i) => i.id === menuId);
  const iniciales = (sesion.nombre || sesion.correo || 'U').slice(0, 2).toUpperCase();

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F6FA] text-[#0F172A] md:flex-row">
      <aside
        className={`flex w-full shrink-0 flex-col bg-gradient-to-b from-[#0A1B45] to-[#0D2C73] transition-all duration-300 md:sticky md:top-0 md:h-screen ${
          menuColapsado ? 'md:w-[76px]' : 'md:w-64'
        }`}
      >
        <div className="shrink-0 border-b border-white/10 px-4 py-4">
          <div className="relative flex items-center justify-center">
            {menuColapsado ? (
              <span className="hidden h-10 w-10 items-center justify-center rounded-xl bg-[#0057FF] text-sm font-extrabold text-white md:flex">C</span>
            ) : null}
            <div className={menuColapsado ? 'md:hidden' : ''}>
              <LogoCobotAcademy compact claro />
            </div>
            <button
              type="button"
              onClick={alternarColapso}
              title={menuColapsado ? 'Expandir menú' : 'Contraer menú'}
              className="absolute -right-1 top-0 hidden h-8 w-8 items-center justify-center rounded-lg text-[#9DB7F5] transition hover:bg-white/10 hover:text-white md:flex"
            >
              <svg viewBox="0 0 24 24" className={`h-4 w-4 transition-transform duration-300 ${menuColapsado ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2.4">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setMenuMovil((v) => !v)}
              aria-label="Abrir menú"
              className="absolute right-0 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg border border-white/20 text-white md:hidden"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
                <line x1="4" y1="7" x2="20" y2="7" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="17" x2="20" y2="17" />
              </svg>
            </button>
          </div>

          <div className={`mt-4 flex items-center gap-3 rounded-xl bg-white/5 p-2 ${menuColapsado ? 'md:justify-center' : ''}`}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#38BDF8] to-[#0057FF] text-xs font-bold text-white ring-2 ring-white/20">
              {iniciales}
            </span>
            <div className={`min-w-0 ${menuColapsado ? 'md:hidden' : ''}`}>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7DD3FC]">{sesion.rol}</p>
              <p className="truncate text-xs text-[#9DB7F5]">{sesion.correo}</p>
            </div>
          </div>
        </div>

        <nav className={`${menuMovil ? 'flex' : 'hidden'} min-h-0 flex-1 flex-col overflow-y-auto px-3 py-3 md:flex`}>
          {sesion.rol === 'Administración' && !menuColapsado && (
            <div className="relative mb-3">
              <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#9DB7F5]" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                value={busquedaMenu}
                onChange={(e) => setBusquedaMenu(e.target.value)}
                placeholder="Buscar sección…"
                className="w-full rounded-lg border border-white/10 bg-white/10 py-2 pl-9 pr-3 text-xs text-white placeholder-[#9DB7F5] outline-none transition focus:border-[#38BDF8] focus:bg-white/15"
              />
            </div>
          )}

          {(() => {
            const q = busquedaMenu.trim().toLowerCase();
            const grupos =
              sesion.rol === 'Administración'
                ? SECCIONES_ADMIN.map((g) => ({ t: g.t, items: g.ids.map((id) => opcionesMenu.find((o) => o.id === id)).filter(Boolean) }))
                : [{ t: null, items: opcionesMenu }];
            const visibles = grupos
              .map((g) => ({ ...g, items: g.items.filter((it) => !q || it.label.toLowerCase().includes(q)) }))
              .filter((g) => g.items.length);
            if (!visibles.length) return <p className="px-2 py-4 text-center text-xs text-[#9DB7F5]">No hay secciones con ese nombre.</p>;
            return visibles.map((g, gi) => {
              const cerrada = g.t && !q && seccionesCerradas.includes(g.t) && !g.items.some((it) => it.id === menuId);
              return (
                <div key={g.t || gi} className="mb-1.5">
                  {g.t && !menuColapsado && (
                    <button
                      type="button"
                      onClick={() => alternarSeccion(g.t)}
                      className="mb-1 flex w-full items-center justify-between px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-[#7DD3FC]/80 transition hover:text-white"
                    >
                      <span>{g.t}</span>
                      <svg viewBox="0 0 24 24" className={`h-3 w-3 transition-transform duration-200 ${cerrada ? '-rotate-90' : ''}`} fill="none" stroke="currentColor" strokeWidth="3">
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </button>
                  )}
                  {g.t && menuColapsado && gi > 0 && <div className="mx-3 mb-2 hidden border-t border-white/10 md:block" />}
                  {!cerrada && (
                    <div className="space-y-0.5">
                      {g.items.map((item) => {
                        const activo = menuId === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            title={item.label}
                            onClick={() => { setMenuId(item.id); setMenuMovil(false); }}
                            className={`group relative flex w-full items-center gap-3 rounded-lg px-3 py-1.5 text-left text-sm font-medium transition-all duration-200 ${
                              menuColapsado ? 'md:justify-center md:px-0' : ''
                            } ${
                              activo
                                ? 'bg-[#0057FF] text-white shadow-lg shadow-black/25'
                                : `text-[#C7D6F7] hover:bg-white/10 hover:text-white ${menuColapsado ? '' : 'hover:translate-x-1'}`
                            }`}
                          >
                            {activo && <span className="absolute -left-3 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-[#38BDF8]" />}
                            <span className="transition-transform duration-200 group-hover:scale-110">
                              <IconoMenu id={item.id} activo={activo} />
                            </span>
                            <span className={`truncate ${menuColapsado ? 'md:hidden' : ''}`}>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            });
          })()}
        </nav>

        <div className={`${menuMovil ? 'block' : 'hidden'} shrink-0 border-t border-white/10 p-4 md:block`}>
          <button
            type="button"
            onClick={cerrarSesion}
            title="Cerrar sesión"
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 py-2 text-xs font-semibold text-white transition hover:border-[#FCA5A5] hover:bg-[#EF4444]/20"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#7DD3FC]" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span className={menuColapsado ? 'md:hidden' : ''}>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E5E9F2] bg-white/90 px-6 py-3 backdrop-blur">
          <div>
            <h1 className="text-base font-semibold leading-tight">{itemActual?.label || ''}</h1>
            <p className="text-xs text-[#64748B]">Cobot Academy · Plataforma LMS</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-[#64748B] sm:block">{sesion.correo}</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0057FF] text-xs font-bold text-white">
              {iniciales}
            </span>
          </div>
        </header>

        <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          {menuId === 'dashboard' && sesion.rol === 'Administración' && (
            <ResumenAdmin onIrA={setMenuId} />
          )}
          {menuId === 'profesores' && sesion.rol === 'Administración' && <Profesores />}
          {menuId === 'alumnos' && sesion.rol === 'Administración' && <Alumnos />}
          {menuId === 'planeaciones' &&
            (sesion.rol === 'Profesor' || sesion.rol === 'Administración') && <Planeaciones rol={sesion.rol} />}
          {menuId === 'sugerencias' &&
            (sesion.rol === 'Administración' || sesion.rol === 'Alumno') && (
              <Sugerencias rol={sesion.rol} alumnoId={sesion.alumnoId} />
            )}
          {menuId === 'pagos' &&
            (sesion.rol === 'Administración' || sesion.rol === 'Alumno') && (
              <PagosModulo rol={sesion.rol} alumnoId={sesion.alumnoId} />
            )}
          {sesion.rol === 'Profesor' && menuId === 'calendario' && <Calendario modo="profesor" />}
          {sesion.rol === 'Profesor' && SECCIONES_PROFESOR.includes(menuId) && (
            <VistaProfesor seccion={menuId} />
          )}
          {sesion.rol === 'Alumno' && SECCIONES_ALUMNO.includes(menuId) && (
            <VistaAlumno seccion={menuId} alumnoId={sesion.alumnoId} correo={sesion.correo} />
          )}
          {sesion.rol === 'Administración' && SECCIONES_MODULOS.includes(menuId) && (
            <ModulosExtendidos seccion={menuId} rol={sesion.rol} />
          )}
        </div>
      </main>
      <ConfirmHost />
    </div>
  );
}
