import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { urlSegura } from './ui';

const STORAGE = {
  perfil: 'cobot_lms_profesor_perfil_v1',
  asistencias: 'cobot_lms_profesor_asistencias_v1',
  evaluaciones: 'cobot_lms_profesor_evaluaciones_v1',
  grupos: 'cobot_lms_grupos_v2',
  horarios: 'cobot_lms_horarios_v2',
  reportes: 'cobot_lms_reportes_v2',
  insigniasCatalogo: 'cobot_lms_catalogo_insignias_v2',
  insigniasOtorgadas: 'cobot_lms_insignias_otorgadas_v2',
  clasesMuestra: 'cobot_lms_clases_muestra_v2',
  reconocimiento: 'cobot_lms_reconocimiento_v1',
  planeaciones: 'cobot_lms_profesor_planeaciones_v1',
};

const MESES = [
  { valor: '2026-01', etiqueta: 'Enero 2026' },
  { valor: '2026-02', etiqueta: 'Febrero 2026' },
  { valor: '2026-03', etiqueta: 'Marzo 2026' },
  { valor: '2026-04', etiqueta: 'Abril 2026' },
  { valor: '2026-05', etiqueta: 'Mayo 2026' },
  { valor: '2026-06', etiqueta: 'Junio 2026' },
  { valor: '2026-07', etiqueta: 'Julio 2026' },
  { valor: '2026-08', etiqueta: 'Agosto 2026' },
  { valor: '2026-09', etiqueta: 'Septiembre 2026' },
  { valor: '2026-10', etiqueta: 'Octubre 2026' },
  { valor: '2026-11', etiqueta: 'Noviembre 2026' },
  { valor: '2026-12', etiqueta: 'Diciembre 2026' },
];

const leer = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const guardar = (key, val) => {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Sin acción si localStorage no está disponible
  }
};

function Barra({ valor, color = '#0057FF' }) {
  const v = Math.max(0, Math.min(100, Number(valor) || 0));
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-20 rounded-full bg-[#E5E9F2]">
        <div className="h-2 rounded-full" style={{ width: `${v}%`, background: color }} />
      </div>
      <span className="text-xs font-semibold text-[#334155]">{v}%</span>
    </div>
  );
}

const iniciales = (nombre = '') =>
  nombre.split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || 'AL';

export default function VistaProfesor({ seccion = 'panel' }) {
  const [alumnos, setAlumnos] = useState([]);
  const [profesores, setProfesores] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [aviso, setAviso] = useState(null);
  const [mesSeleccionado, setMesSeleccionado] = useState('2026-11');

  const [perfilDocente, setPerfilDocente] = useState(() =>
    leer(STORAGE.perfil, {
      nombre: '',
      especialidad: '',
      correo: 'docente@cobotacademy.mx',
      telefono: '',
      observaciones: '',
    })
  );

  const [asistencias, setAsistencias] = useState([]);
  const [formAsistencia, setFormAsistencia] = useState({
    alumno: '',
    fecha: new Date().toISOString().slice(0, 10),
    estado: 'Asistió',
    progreso: 50,
  });

  const [formPuntos, setFormPuntos] = useState({
    alumno: '',
    puntos: 20,
    motivo: 'Participación y reto en clase',
  });

  const [formInsignia, setFormInsignia] = useState({
    alumno: '',
    insignia: 'Primer Robot',
  });

  const [evaluaciones, setEvaluaciones] = useState([]);
  const [formEvaluacion, setFormEvaluacion] = useState({
    alumno: '',
    rubro: 'Práctica de laboratorio',
    calificacion: '95/100',
    comentario: '',
  });

  const [reportes, setReportes] = useState([]);
  const [formReporte, setFormReporte] = useState({
    alumno: '',
    periodo: 'Noviembre 2026',
    calificacion: '95/100',
    fortalezas: '',
    areasOportunidad: '',
    recomendaciones: '',
  });

  const [planeaciones, setPlaneaciones] = useState([]);
  const [formPlaneacion, setFormPlaneacion] = useState({
    titulo: '',
    mes: '2026-11',
    grupo: 'Grupo Sabatino A',
    driveUrl: '',
  });

  const [gruposAdmin, setGruposAdmin] = useState([]);
  const [horariosAdmin, setHorariosAdmin] = useState([]);
  const [clasesMuestraAdmin, setClasesMuestraAdmin] = useState([]);
  const [reconocimientoAdmin, setReconocimientoAdmin] = useState({
    titulo: 'Reconocimiento Anual al Mayor Puntaje Cobot',
    criterio: 'Otorgado al alumno con mayor puntuación acumulada según las reglas de Cobot.',
  });
  const [catalogoInsignias, setCatalogoInsignias] = useState([]);

  const notificar = (texto) => {
    setAviso(texto);
    setTimeout(() => setAviso(null), 3200);
  };

  useEffect(() => {
    const cargar = async () => {
      setCargando(true);
      const [{ data: alumData }, { data: profData }] = await Promise.all([
        supabase
          .from('alumnos')
          .select('id, nombre, grupo, nivel, asistencia, puntos, progreso, estado')
          .order('nombre', { ascending: true }),
        supabase
          .from('profesores')
          .select('id, nombre, especialidad, correo, telefono')
          .order('nombre', { ascending: true }),
      ]);

      const listaAlum = alumData || [];
      const listaProf = profData || [];
      setAlumnos(listaAlum);
      setProfesores(listaProf);

      const { data: cmData } = await supabase
        .from('clases_muestra')
        .select('*')
        .order('fecha', { ascending: true });
      setClasesMuestraAdmin(cmData || []);

      const { data: repData } = await supabase
        .from('reportes_alumno')
        .select('*')
        .order('id', { ascending: false });
      setReportes(repData || []);

      const { data: plData } = await supabase
        .from('planeaciones')
        .select('*')
        .order('id', { ascending: false });
      setPlaneaciones(plData || []);

      const { data: catData } = await supabase.from('catalogo_insignias').select('*').order('id');
      setCatalogoInsignias(catData || []);
      const { data: cfgRec } = await supabase
        .from('config_app')
        .select('valor')
        .eq('clave', 'reconocimiento')
        .maybeSingle();
      if (cfgRec?.valor) setReconocimientoAdmin((prev) => ({ ...prev, ...cfgRec.valor }));

      const { data: asData } = await supabase
        .from('asistencias_alumno')
        .select('*')
        .order('id', { ascending: false });
      setAsistencias(asData || []);

      const { data: evData } = await supabase
        .from('evaluaciones_alumno')
        .select('*')
        .order('id', { ascending: false });
      setEvaluaciones(evData || []);

      const { data: gData } = await supabase.from('grupos_clase').select('*').order('id');
      setGruposAdmin(gData || []);
      const { data: hData } = await supabase.from('horarios_clase').select('*').order('id');
      setHorariosAdmin(hData || []);

      if (listaAlum.length > 0) {
        const primero = listaAlum[0];
        setFormAsistencia((p) => ({ ...p, alumno: primero.nombre, progreso: primero.progreso ?? 50 }));
        setFormPuntos((p) => ({ ...p, alumno: primero.nombre }));
        setFormInsignia((p) => ({ ...p, alumno: primero.nombre }));
        setFormEvaluacion((p) => ({ ...p, alumno: primero.nombre }));
        setFormReporte((p) => ({ ...p, alumno: primero.nombre }));
      }

      if (listaProf.length > 0) {
        setPerfilDocente((prev) =>
          prev.nombre
            ? prev
            : {
                nombre: listaProf[0].nombre || '',
                especialidad: listaProf[0].especialidad || '',
                correo: listaProf[0].correo || 'docente@cobotacademy.mx',
                telefono: listaProf[0].telefono || '',
                observaciones: '',
              }
        );
      }

      setCargando(false);
    };

    cargar();
  }, []);

  const guardarDatosProfesor = (e) => {
    e.preventDefault();
    guardar(STORAGE.perfil, perfilDocente);
    notificar('Datos del profesor actualizados.');
  };

  const registrarAsistenciaYAvance = async (e) => {
    e.preventDefault();
    const objetivo = alumnos.find((a) => a.nombre === formAsistencia.alumno);
    if (!objetivo) return;

    const { data: nuevoRegistro, error: errAsist } = await supabase
      .from('asistencias_alumno')
      .insert([
        {
          alumno_id: String(objetivo.id),
          alumno: objetivo.nombre,
          fecha: formAsistencia.fecha,
          estado: formAsistencia.estado,
          progreso: Number(formAsistencia.progreso) || 0,
        },
      ])
      .select()
      .single();
    if (errAsist) {
      notificar(`No se pudo guardar la asistencia: ${errAsist.message}`);
      return;
    }
    setAsistencias((prev) => [nuevoRegistro, ...prev]);

    const ajusteAsistencia =
      formAsistencia.estado === 'Asistió'
        ? Math.min(100, (Number(objetivo.asistencia) || 0) + 2)
        : Math.max(0, (Number(objetivo.asistencia) || 0) - 5);
    const nuevoProgreso = Math.min(100, Math.max(0, Number(formAsistencia.progreso) || 0));

    await supabase
      .from('alumnos')
      .update({ asistencia: ajusteAsistencia, progreso: nuevoProgreso })
      .eq('id', objetivo.id);

    setAlumnos((prev) =>
      prev.map((a) =>
        a.id === objetivo.id ? { ...a, asistencia: ajusteAsistencia, progreso: nuevoProgreso } : a
      )
    );
    notificar(`Asistencia y avance guardados para ${objetivo.nombre}.`);
  };

  const otorgarPuntos = async (e) => {
    e.preventDefault();
    const objetivo = alumnos.find((a) => a.nombre === formPuntos.alumno);
    if (!objetivo) return;
    const pts = Number(formPuntos.puntos) || 0;

    const { error } = await supabase.from('puntos_historial').insert([
      {
        alumno_id: String(objetivo.id),
        alumno: objetivo.nombre,
        motivo: formPuntos.motivo,
        puntos: pts,
      },
    ]);
    if (error) {
      notificar(`No se pudieron asignar los puntos: ${error.message}`);
      return;
    }
    const suma = (Number(objetivo.puntos) || 0) + pts;
    await supabase.from('alumnos').update({ puntos: suma }).eq('id', objetivo.id);
    setAlumnos((prev) => prev.map((a) => (a.id === objetivo.id ? { ...a, puntos: suma } : a)));
    notificar(`+${pts} pts asignados a ${objetivo.nombre}.`);
  };

  const asignarInsigniaDocente = async (e) => {
    e.preventDefault();
    const objetivo = alumnos.find((a) => a.nombre === formInsignia.alumno);
    if (!objetivo) return;

    const itemCat = catalogoInsignias.find((c) => c.nombre === formInsignia.insignia);
    const bono = itemCat?.puntos || 25;
    const { error } = await supabase.from('insignias_otorgadas').insert([
      {
        alumno_id: String(objetivo.id),
        alumno: objetivo.nombre,
        insignia: formInsignia.insignia,
        criterio: itemCat?.criterio || 'Logro alcanzado en clase',
        puntos: bono,
      },
    ]);
    if (error) {
      notificar(`No se pudo otorgar la insignia: ${error.message}`);
      return;
    }

    const suma = (Number(objetivo.puntos) || 0) + bono;
    await supabase.from('alumnos').update({ puntos: suma }).eq('id', objetivo.id);
    setAlumnos((prev) => prev.map((a) => (a.id === objetivo.id ? { ...a, puntos: suma } : a)));
    notificar(`Insignia "${formInsignia.insignia}" otorgada a ${objetivo.nombre}.`);
  };

  const registrarEvaluacion = async (e) => {
    e.preventDefault();
    if (!formEvaluacion.alumno) return;
    const alum = alumnos.find((a) => a.nombre === formEvaluacion.alumno);
    const { data, error } = await supabase
      .from('evaluaciones_alumno')
      .insert([
        {
          alumno_id: alum ? String(alum.id) : null,
          alumno: formEvaluacion.alumno,
          rubro: formEvaluacion.rubro,
          calificacion: formEvaluacion.calificacion,
          comentario: formEvaluacion.comentario,
        },
      ])
      .select()
      .single();
    if (error) {
      notificar(`No se pudo guardar la evaluación: ${error.message}`);
      return;
    }
    setEvaluaciones((prev) => [data, ...prev]);
    setFormEvaluacion({ ...formEvaluacion, comentario: '' });
    notificar(`Evaluación registrada para ${formEvaluacion.alumno}.`);
  };

  const crearReporteAlumno = async (e) => {
    e.preventDefault();
    if (!formReporte.alumno) return;
    const resumenTexto = [
      formReporte.fortalezas ? `Fortalezas: ${formReporte.fortalezas}` : '',
      formReporte.areasOportunidad ? `Áreas de oportunidad: ${formReporte.areasOportunidad}` : '',
      formReporte.recomendaciones ? `Recomendaciones: ${formReporte.recomendaciones}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    const alum = alumnos.find((a) => a.nombre === formReporte.alumno);
    const { data, error } = await supabase
      .from('reportes_alumno')
      .insert([
        {
          alumno_id: alum ? String(alum.id) : null,
          alumno: formReporte.alumno,
          periodo: formReporte.periodo,
          calificacion: formReporte.calificacion,
          estado: 'Entregado',
          fortalezas: formReporte.fortalezas,
          areasOportunidad: formReporte.areasOportunidad,
          recomendaciones: formReporte.recomendaciones,
          observaciones: resumenTexto || 'Reporte registrado por el docente.',
        },
      ])
      .select()
      .single();
    if (error) {
      notificar(`No se pudo guardar el reporte: ${error.message}`);
      return;
    }
    setReportes((prev) => [data, ...prev]);
    setFormReporte({
      ...formReporte,
      fortalezas: '',
      areasOportunidad: '',
      recomendaciones: '',
    });
    notificar(`Reporte elaborado para ${formReporte.alumno}.`);
  };

  const agregarPlaneacion = async (e) => {
    e.preventDefault();
    if (!formPlaneacion.titulo.trim()) return;
    if (!/^https?:\/\//i.test(formPlaneacion.driveUrl.trim())) {
      notificar('Pega el enlace completo de Google Drive (empieza con https://).');
      return;
    }
    const { data: usr } = await supabase.auth.getUser();
    const { data: pf } = await supabase
      .from('perfiles')
      .select('nombre')
      .eq('id', usr?.user?.id)
      .maybeSingle();
    const nombreProf = pf?.nombre || perfilDocente.nombre || usr?.user?.email || '';
    const { data, error } = await supabase
      .from('planeaciones')
      .insert([
        {
          titulo: formPlaneacion.titulo.trim(),
          mes: formPlaneacion.mes,
          grupo: formPlaneacion.grupo,
          drive_url: urlSegura(formPlaneacion.driveUrl),
          profesor: nombreProf,
        },
      ])
      .select()
      .single();
    if (error) {
      notificar(`No se pudo guardar la planeación: ${error.message}`);
      return;
    }
    setPlaneaciones((prev) => [data, ...prev]);
    setFormPlaneacion({ ...formPlaneacion, titulo: '', driveUrl: '' });
    notificar('Planeación guardada con enlace a Google Drive.');
  };

  const asistenciasDelMes = asistencias.filter((a) => (a.fecha || '').startsWith(mesSeleccionado));
  const clasesMuestraDelMes = clasesMuestraAdmin.filter((c) =>
    (c.fecha || '').startsWith(mesSeleccionado)
  );
  const totalClasesMes = asistenciasDelMes.length + clasesMuestraDelMes.length;
  const etiquetaMesActual =
    MESES.find((m) => m.valor === mesSeleccionado)?.etiqueta || mesSeleccionado;

  const encabezados = {
    panel: {
      titulo: 'Panel de Seguimiento Docente',
      subtitulo: 'Resumen de grupos, clases por mes, asistencias, planeaciones y reportes.',
    },
    'perfil-profesor': {
      titulo: 'Datos Básicos del Profesor',
      subtitulo: 'Consulta y actualización básica del perfil docente.',
    },
    'grupos-horarios': {
      titulo: 'Mis Grupos, Clases por Mes y Planeaciones',
      subtitulo:
        'Consulta de grupos, conteo de clases por mes, clases muestra y planeaciones en Google Drive.',
    },
    asistencia: {
      titulo: 'Asistencia y Avance por Alumno',
      subtitulo: 'Registro de asistencias y actualización de avance por alumno o módulo.',
    },
    'premios-evaluaciones': {
      titulo: 'Puntos, Insignias, Evaluaciones y Ranking',
      subtitulo: 'Asignación de puntos e insignias, registro de valoraciones y consulta de ranking.',
    },
    'reportes-historial': {
      titulo: 'Reportes e Historial Académico',
      subtitulo:
        'Elaboración de reportes con fortalezas, áreas de oportunidad, recomendaciones y consulta de historial.',
    },
  };

  const meta = encabezados[seccion] || encabezados.panel;

  return (
    <div style={{ color: '#0F172A' }} className="space-y-6 text-[#0F172A]">
      <div>
        <h2 className="text-xl font-semibold text-[#0F172A]">{meta.titulo}</h2>
        <p className="mt-1 text-sm text-[#64748B]">{meta.subtitulo}</p>
      </div>

      {aviso && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-sm font-bold text-[#166534] shadow-lg">
          {aviso}
        </div>
      )}

      {seccion === 'panel' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-[#E5E9F2] border-l-4 bg-white p-5 shadow-sm" style={{ borderLeftColor: '#0057FF' }}>
              <p className="text-xs font-medium text-[#64748B]">Grupos asignados</p>
              <p className="mt-2 text-3xl font-bold text-[#0F172A]">
                {cargando ? '...' : new Set(alumnos.map((a) => a.grupo).filter(Boolean)).size}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5E9F2] border-l-4 bg-white p-5 shadow-sm" style={{ borderLeftColor: '#0284C7' }}>
              <p className="text-xs font-medium text-[#64748B]">Clases en {etiquetaMesActual}</p>
              <p className="mt-2 text-3xl font-bold text-[#0F172A]">{totalClasesMes}</p>
            </div>
            <div className="rounded-xl border border-[#E5E9F2] border-l-4 bg-white p-5 shadow-sm" style={{ borderLeftColor: '#16A34A' }}>
              <p className="text-xs font-medium text-[#64748B]">Alumnos en mis grupos</p>
              <p className="mt-2 text-3xl font-bold text-[#0F172A]">
                {cargando ? '...' : alumnos.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5E9F2] border-l-4 bg-white p-5 shadow-sm" style={{ borderLeftColor: '#D97706' }}>
              <p className="text-xs font-medium text-[#64748B]">Planeaciones Drive</p>
              <p className="mt-2 text-3xl font-bold text-[#0F172A]">{planeaciones.length}</p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 overflow-x-auto">
            <h3 style={{ color: '#0F172A' }} className="mb-4 text-base font-semibold text-[#0F172A]">
              Seguimiento General de Alumnos
            </h3>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#475569]">
                  <th className="px-3 py-2">Alumno</th>
                  <th className="px-3 py-2">Grupo</th>
                  <th className="px-3 py-2">Nivel</th>
                  <th className="px-3 py-2">Asistencia</th>
                  <th className="px-3 py-2">Puntos</th>
                  <th className="px-3 py-2">Progreso</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {alumnos.map((al) => (
                  <tr key={al.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EAF1FF] text-xs font-bold text-[#0057FF]">
                          {iniciales(al.nombre)}
                        </span>
                        <span className="font-semibold text-[#0F172A]">{al.nombre}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs font-medium text-[#334155]">
                        {al.grupo || 'Sin grupo'}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          al.nivel === 'Avanzado'
                            ? 'bg-[#EDE9FE] text-[#6D28D9]'
                            : al.nivel === 'Intermedio'
                              ? 'bg-[#E0F7FA] text-[#0369A1]'
                              : 'bg-[#DCFCE7] text-[#166534]'
                        }`}
                      >
                        {al.nivel || 'Básico'}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <Barra valor={al.asistencia} color={(al.asistencia ?? 0) >= 80 ? '#16A34A' : '#DC2626'} />
                    </td>
                    <td className="px-3 py-3">
                      <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-bold text-[#92400E]">
                        {al.puntos ?? 0} pts
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <Barra valor={al.progreso} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {seccion === 'perfil-profesor' && (
        <form
          onSubmit={guardarDatosProfesor}
          className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Ficha del Docente
            </h3>
            {profesores.length > 0 && (
              <select
                value={perfilDocente.nombre}
                onChange={(e) => {
                  const sel = profesores.find((p) => p.nombre === e.target.value);
                  if (sel) {
                    setPerfilDocente({
                      ...perfilDocente,
                      nombre: sel.nombre,
                      especialidad: sel.especialidad || '',
                      correo: sel.correo || '',
                      telefono: sel.telefono || '',
                    });
                  }
                }}
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A]"
              >
                {profesores.map((p) => (
                  <option key={p.id} value={p.nombre}>{p.nombre}</option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Nombre completo</label>
              <input
                type="text"
                value={perfilDocente.nombre}
                onChange={(e) => setPerfilDocente({ ...perfilDocente, nombre: e.target.value })}
                className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Especialidad / Área</label>
              <input
                type="text"
                value={perfilDocente.especialidad}
                onChange={(e) => setPerfilDocente({ ...perfilDocente, especialidad: e.target.value })}
                className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Correo institucional</label>
              <input
                type="email"
                value={perfilDocente.correo}
                onChange={(e) => setPerfilDocente({ ...perfilDocente, correo: e.target.value })}
                className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Teléfono</label>
              <input
                type="text"
                value={perfilDocente.telefono}
                onChange={(e) => setPerfilDocente({ ...perfilDocente, telefono: e.target.value })}
                className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="rounded-xl bg-[#0057FF] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0041C4]"
          >
            Guardar datos básicos
          </button>
        </form>
      )}

      {seccion === 'grupos-horarios' && (
        <div className="space-y-6">
          {/* Clases por mes según el mes elegido */}
          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
                  Clases por Mes
                </h3>
                <p className="text-xs text-[#334155]">
                  Selecciona un mes para revisar cuántas clases y sesiones registradas corresponden a ese mes.
                </p>
              </div>
              <select
                value={mesSeleccionado}
                onChange={(e) => setMesSeleccionado(e.target.value)}
                className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0F172A]"
              >
                {MESES.map((m) => (
                  <option key={m.valor} value={m.valor}>
                    {m.etiqueta}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-xs font-medium text-[#64748B]">Total clases en el mes</p>
                <p className="mt-1 text-2xl font-bold text-[#0057FF]">{totalClasesMes}</p>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-xs font-medium text-[#64748B]">Registros de asistencia</p>
                <p className="mt-1 text-xl font-semibold text-[#0F172A]">{asistenciasDelMes.length}</p>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-xs font-medium text-[#64748B]">Clases muestra del mes</p>
                <p className="mt-1 text-xl font-semibold text-[#0F172A]">{clasesMuestraDelMes.length}</p>
              </div>
            </div>
          </div>

          {/* Apartado para subir/enlazar planeaciones con Google Drive */}
          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
                  Planeaciones · Enlace a Google Drive
                </h3>
                <p className="text-xs text-[#334155]">
                  Guarda tus planeaciones y abre o enlaza directamente con Google Drive.
                </p>
              </div>
              <a
                href="https://drive.google.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0057FF] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0041C4]"
              >
                <span>Abrir Google Drive</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>

            <form onSubmit={agregarPlaneacion} className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <input
                type="text"
                required
                value={formPlaneacion.titulo}
                onChange={(e) => setFormPlaneacion({ ...formPlaneacion, titulo: e.target.value })}
                placeholder="Nombre de la planeación *"
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A]"
              />
              <select
                value={formPlaneacion.mes}
                onChange={(e) => setFormPlaneacion({ ...formPlaneacion, mes: e.target.value })}
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A]"
              >
                {MESES.map((m) => (
                  <option key={m.valor} value={m.valor}>{m.etiqueta}</option>
                ))}
              </select>
              <input
                type="url"
                value={formPlaneacion.driveUrl}
                onChange={(e) => setFormPlaneacion({ ...formPlaneacion, driveUrl: e.target.value })}
                placeholder="Enlace de Google Drive (https://drive.google.com/...)"
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A]"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-bold text-white hover:bg-[#1E293B]"
              >
                Guardar planeación
              </button>
            </form>

            <div className="space-y-2 pt-1">
              {planeaciones.map((pl) => (
                <div
                  key={pl.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#0F172A]">{pl.titulo}</p>
                    <p className="text-[#475569]">
                      Mes: {pl.mes} · Grupo: {pl.grupo || 'General'}
                    </p>
                  </div>
                  <a
                    href={urlSegura(pl.drive_url) || 'https://drive.google.com'}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-[#0057FF]/30 bg-[#E0F2FE] px-3 py-1.5 font-bold text-[#0057FF] hover:bg-[#BAE6FD]"
                  >
                    Ir a Google Drive ↗
                  </a>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-3">
              <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
                Mis Grupos Asignados
              </h3>
              {gruposAdmin.length === 0 ? (
                <p className="text-xs text-[#475569]">Sin grupos personalizados registrados aún.</p>
              ) : (
                gruposAdmin.map((g) => (
                  <div
                    key={g.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm"
                  >
                    <p className="font-bold text-[#0F172A]">
                      {g.nombre} · <span className="text-[#0057FF]">{g.curso}</span>
                    </p>
                    <p className="text-xs text-[#334155]">Profesor: {g.profesor || 'Asignado'}</p>
                    <p className="text-xs text-[#475569]">Alumnos: {Array.isArray(g.alumnos) && g.alumnos.length ? g.alumnos.join(', ') : 'Grupo activo'}</p>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-3">
              <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
                Horarios de Clases
              </h3>
              {horariosAdmin.length === 0 ? (
                <p className="text-xs text-[#475569]">Sin horarios configurados aún.</p>
              ) : (
                horariosAdmin.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm"
                  >
                    <p className="font-bold text-[#0F172A]">
                      {h.referencia} ({h.tipo})
                    </p>
                    <p className="text-xs text-[#334155]">
                      {h.dias} · {h.franja}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-3">
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Clases Muestra en Calendario Docente
            </h3>
            {clasesMuestraAdmin.length === 0 ? (
              <p className="text-xs text-[#475569]">No hay clases muestra registradas aún.</p>
            ) : (
              clasesMuestraAdmin.map((cm) => (
                <div
                  key={cm.id}
                  className="flex flex-wrap justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#0F172A]">
                      {cm.alumno} · {cm.programa}
                    </p>
                    <p className="text-[#334155]">
                      Profesor: {cm.profesor || 'Por asignar'} · Fecha:{' '}
                      {cm.fecha || 'Por definir'} ({cm.hora || ''})
                    </p>
                  </div>
                  <span className="font-bold text-[#0057FF]">{cm.estado || 'Pendiente'}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {seccion === 'asistencia' && (
        <div className="space-y-6">
          <form
            onSubmit={registrarAsistenciaYAvance}
            className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4"
          >
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Registrar Asistencia y Actualizar Avance
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Alumno</label>
                <select
                  value={formAsistencia.alumno}
                  onChange={(e) => {
                    const sel = alumnos.find((a) => a.nombre === e.target.value);
                    setFormAsistencia({
                      ...formAsistencia,
                      alumno: e.target.value,
                      progreso: sel?.progreso ?? 50,
                    });
                  }}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                >
                  {alumnos.map((a) => (
                    <option key={a.id} value={a.nombre}>{a.nombre}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Fecha</label>
                <input
                  type="date"
                  value={formAsistencia.fecha}
                  onChange={(e) => setFormAsistencia({ ...formAsistencia, fecha: e.target.value })}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Estado</label>
                <select
                  value={formAsistencia.estado}
                  onChange={(e) => setFormAsistencia({ ...formAsistencia, estado: e.target.value })}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                >
                  <option value="Asistió">Asistió</option>
                  <option value="Retardo">Retardo</option>
                  <option value="Falta">Falta</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Avance del curso (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={formAsistencia.progreso}
                  onChange={(e) => setFormAsistencia({ ...formAsistencia, progreso: e.target.value })}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#0057FF] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0041C4]"
            >
              Guardar asistencia y avance
            </button>
          </form>

          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-2">
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Últimos Pases de Lista ({asistencias.length})
            </h3>
            {asistencias.map((as) => (
              <div
                key={as.id}
                className="flex flex-wrap justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs"
              >
                <span className="font-bold text-[#0F172A]">{as.alumno}</span>
                <span className="text-[#334155]">
                  {as.fecha} · {as.estado} · Avance: {as.progreso}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {seccion === 'premios-evaluaciones' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form
            onSubmit={otorgarPuntos}
            className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-3"
          >
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Otorgar Puntos a Alumno
            </h3>
            <select
              value={formPuntos.alumno}
              onChange={(e) => setFormPuntos({ ...formPuntos, alumno: e.target.value })}
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
            >
              {alumnos.map((a) => (
                <option key={a.id} value={a.nombre}>{a.nombre} ({a.puntos ?? 0} pts)</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min="1"
                value={formPuntos.puntos}
                onChange={(e) => setFormPuntos({ ...formPuntos, puntos: e.target.value })}
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              />
              <input
                type="text"
                value={formPuntos.motivo}
                onChange={(e) => setFormPuntos({ ...formPuntos, motivo: e.target.value })}
                placeholder="Motivo (participación, reto, ayuda...)"
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#0057FF] px-4 py-2 text-xs font-bold text-white"
            >
              Sumar puntos
            </button>
          </form>

          <form
            onSubmit={asignarInsigniaDocente}
            className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-3"
          >
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Asignar Insignia
            </h3>
            <select
              value={formInsignia.alumno}
              onChange={(e) => setFormInsignia({ ...formInsignia, alumno: e.target.value })}
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
            >
              {alumnos.map((a) => (
                <option key={a.id} value={a.nombre}>{a.nombre}</option>
              ))}
            </select>
            <select
              value={formInsignia.insignia}
              onChange={(e) => setFormInsignia({ ...formInsignia, insignia: e.target.value })}
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
            >
              {catalogoInsignias.map((c) => (
                <option key={c.id} value={c.nombre}>{c.nombre} (+{c.puntos} pts)</option>
              ))}
            </select>
            <button
              type="submit"
              className="rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-bold text-white"
            >
              Otorgar insignia
            </button>
          </form>

          <form
            onSubmit={registrarEvaluacion}
            className="lg:col-span-2 rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4"
          >
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Registrar Evaluación o Valoración
            </h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <select
                value={formEvaluacion.alumno}
                onChange={(e) => setFormEvaluacion({ ...formEvaluacion, alumno: e.target.value })}
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                {alumnos.map((a) => (
                  <option key={a.id} value={a.nombre}>{a.nombre}</option>
                ))}
              </select>
              <input
                type="text"
                value={formEvaluacion.rubro}
                onChange={(e) => setFormEvaluacion({ ...formEvaluacion, rubro: e.target.value })}
                placeholder="Rubro o práctica"
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              />
              <input
                type="text"
                value={formEvaluacion.calificacion}
                onChange={(e) => setFormEvaluacion({ ...formEvaluacion, calificacion: e.target.value })}
                placeholder="Calificación"
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              />
              <input
                type="text"
                value={formEvaluacion.comentario}
                onChange={(e) => setFormEvaluacion({ ...formEvaluacion, comentario: e.target.value })}
                placeholder="Valoración breve"
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#0057FF] px-5 py-2 text-xs font-bold text-white"
            >
              Guardar evaluación
            </button>
          </form>

          <div className="lg:col-span-2 rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-3">
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Ranking por Puntos y Reconocimiento
            </h3>
            <p className="text-xs text-[#334155]">
              {reconocimientoAdmin.titulo}: {reconocimientoAdmin.criterio}
            </p>
            <div className="divide-y divide-[#F1F5F9]">
              {[...alumnos]
                .sort((a, b) => (b.puntos || 0) - (a.puntos || 0))
                .slice(0, 5)
                .map((al, i) => (
                  <div key={al.id} className="flex justify-between py-2 text-xs">
                    <span className="font-bold text-[#0F172A]">
                      #{i + 1} · {al.nombre} ({al.grupo || 'Sin grupo'})
                    </span>
                    <span className="font-bold text-[#0057FF]">{al.puntos ?? 0} pts</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {seccion === 'reportes-historial' && (
        <div className="space-y-6">
          <form
            onSubmit={crearReporteAlumno}
            className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4"
          >
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Elaborar Reporte Académico del Alumno
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <select
                value={formReporte.alumno}
                onChange={(e) => setFormReporte({ ...formReporte, alumno: e.target.value })}
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                {alumnos.map((a) => (
                  <option key={a.id} value={a.nombre}>{a.nombre}</option>
                ))}
              </select>
              <input
                type="text"
                value={formReporte.periodo}
                onChange={(e) => setFormReporte({ ...formReporte, periodo: e.target.value })}
                placeholder="Periodo o módulo"
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              />
              <input
                type="text"
                value={formReporte.calificacion}
                onChange={(e) => setFormReporte({ ...formReporte, calificacion: e.target.value })}
                placeholder="Evaluación (ej. 95/100)"
                className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Fortalezas</label>
                <textarea
                  rows="2"
                  value={formReporte.fortalezas}
                  onChange={(e) => setFormReporte({ ...formReporte, fortalezas: e.target.value })}
                  placeholder="Logros y habilidades destacadas"
                  className="w-full rounded-xl border border-[#E5E9F2] bg-white p-2.5 text-xs text-[#0F172A]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Áreas de oportunidad</label>
                <textarea
                  rows="2"
                  value={formReporte.areasOportunidad}
                  onChange={(e) =>
                    setFormReporte({ ...formReporte, areasOportunidad: e.target.value })
                  }
                  placeholder="Aspectos por reforzar"
                  className="w-full rounded-xl border border-[#E5E9F2] bg-white p-2.5 text-xs text-[#0F172A]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Recomendaciones</label>
                <textarea
                  rows="2"
                  value={formReporte.recomendaciones}
                  onChange={(e) =>
                    setFormReporte({ ...formReporte, recomendaciones: e.target.value })
                  }
                  placeholder="Sugerencias para alumno o tutor"
                  className="w-full rounded-xl border border-[#E5E9F2] bg-white p-2.5 text-xs text-[#0F172A]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="rounded-xl bg-[#0057FF] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0041C4]"
            >
              Guardar reporte
            </button>
          </form>

          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-3">
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
              Historial de Reportes Elaborados ({reportes.length})
            </h3>
            {reportes.map((rep) => (
              <div
                key={rep.id}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs space-y-1"
              >
                <p className="text-sm font-bold text-[#0F172A]">
                  {rep.alumno} · {rep.periodo} · Evaluación: {rep.calificacion}
                </p>
                <p className="text-[#334155]">{rep.observaciones}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}