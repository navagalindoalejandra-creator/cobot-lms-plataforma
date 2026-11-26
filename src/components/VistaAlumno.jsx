import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

const FICHAS_ALUMNO_KEY = 'cobot_lms_fichas_extra_alumnos_v1';
const ENTREGAS_ALUMNO_KEY = 'cobot_lms_entregas_tareas_v1';
const ESTADO_CLASE_ALUMNO_KEY = 'cobot_lms_estado_proxima_clase_v1';

const leerLista = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const leerObjeto = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const guardarSeguro = (key, val) => {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Sin acción si localStorage no está disponible
  }
};

export default function VistaAlumno({ seccion = 'expediente-alumno' }) {
  const [alumnos, setAlumnos] = useState([]);
  const [alumnoSeleccionadoId, setAlumnoSeleccionadoId] = useState('');
  const [tareas, setTareas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [fichasExtra, setFichasExtra] = useState(() => leerObjeto(FICHAS_ALUMNO_KEY, {}));
  const [edadFechaInput, setEdadFechaInput] = useState('');
  const [guardadoFicha, setGuardadoFicha] = useState(false);

  const [entregasTareas, setEntregasTareas] = useState(() => leerLista(ENTREGAS_ALUMNO_KEY, []));
  const [formEntrega, setFormEntrega] = useState({
    tareaTitulo: '',
    enlaceArchivo: '',
    comentario: '',
  });
  const [avisoEntrega, setAvisoEntrega] = useState(null);

  const [estadoClaseAlumno, setEstadoClaseAlumno] = useState(() =>
    leerObjeto(ESTADO_CLASE_ALUMNO_KEY, {
      estado: 'Agendada',
      horasRestantes: 18,
      mensaje: '',
    })
  );

  const modulosGuardados = leerLista('cobot_lms_modulos_v2', [
    { id: 1, curso: 'Robótica ZMROBO', titulo: 'Módulo 1: Ensamble y motores', orden: 1 },
    { id: 2, curso: 'Robótica ZMROBO', titulo: 'Módulo 2: Sensores y lógica', orden: 2 },
  ]);
  const reportesGuardados = leerLista('cobot_lms_reportes_v2', []);
  const evaluacionesGuardadas = leerLista('cobot_lms_profesor_evaluaciones_v1', []);
  const asistenciasGuardadas = leerLista('cobot_lms_profesor_asistencias_v1', []);
  const insigniasGuardadas = leerLista('cobot_lms_insignias_otorgadas_v2', []);
  const materialesGuardados = leerLista('cobot_lms_materiales_v2', [
    {
      id: 1,
      titulo: 'Guía de sensores básicos',
      tipo: 'Documento',
      curso: 'Robótica ZMROBO',
      recurso: 'https://cobotacademy.mx/guias/sensores',
    },
  ]);
  const clasesMuestraGuardadas = leerLista('cobot_lms_clases_muestra_v2', []);
  const horariosGuardados = leerLista('cobot_lms_horarios_v2', [
    {
      id: 1,
      tipo: 'Grupo',
      referencia: 'Grupo Sabatino A',
      dias: 'Sábados',
      franja: '09:00 - 11:30',
    },
  ]);
  const periodoRanking = leerObjeto('cobot_lms_periodo_ranking_v2', 'Noviembre 2026');

  useEffect(() => {
    const cargarDatos = async () => {
      setCargando(true);
      const [{ data: alumData }, { data: tarData }] = await Promise.all([
        supabase
          .from('alumnos')
          .select('id, nombre, grupo, nivel, asistencia, puntos, progreso, estado')
          .order('puntos', { ascending: false }),
        supabase
          .from('tareas')
          .select('id, titulo, descripcion, puntos_max, fecha_entrega, alumno_nombre')
          .order('id', { ascending: false }),
      ]);

      const listaAlum = alumData || [];
      const listaTar = tarData || [];
      setAlumnos(listaAlum);
      setTareas(listaTar);

      if (listaTar.length > 0) {
        setFormEntrega((prev) => ({ ...prev, tareaTitulo: prev.tareaTitulo || listaTar[0].titulo }));
      }

      if (listaAlum.length > 0) {
        const principal =
          listaAlum.find((a) => (a.nombre || '').toLowerCase().includes('alejandra')) ||
          listaAlum[0];
        setAlumnoSeleccionadoId(String(principal.id));
      }
      setCargando(false);
    };

    cargarDatos();
  }, []);

  const alumno =
    alumnos.find((a) => String(a.id) === String(alumnoSeleccionadoId)) || alumnos[0] || null;

  useEffect(() => {
    if (!alumno) return;
    const actual = fichasExtra[String(alumno.id)] || {};
    setEdadFechaInput(actual.edadFecha || '');
  }, [alumno?.id, fichasExtra]);

  const guardarDatosBasicosExtra = (e) => {
    e.preventDefault();
    if (!alumno) return;
    const actualizada = {
      ...fichasExtra,
      [String(alumno.id)]: {
        edadFecha: edadFechaInput.trim(),
      },
    };
    setFichasExtra(actualizada);
    guardarSeguro(FICHAS_ALUMNO_KEY, actualizada);
    setGuardadoFicha(true);
    setTimeout(() => setGuardadoFicha(false), 2500);
  };

  const subirTareaAlumno = (e) => {
    e.preventDefault();
    if (!formEntrega.tareaTitulo.trim() && !formEntrega.comentario.trim()) return;
    const nuevaEntrega = {
      id: Date.now(),
      alumno: alumno?.nombre || 'Alumno',
      tareaTitulo: formEntrega.tareaTitulo.trim() || 'Práctica / Tarea',
      enlaceArchivo: formEntrega.enlaceArchivo.trim() || 'Entrega registrada en plataforma',
      comentario: formEntrega.comentario.trim(),
      fechaEnvio: new Date().toLocaleString('es-MX'),
    };
    const lista = [nuevaEntrega, ...entregasTareas];
    setEntregasTareas(lista);
    guardarSeguro(ENTREGAS_ALUMNO_KEY, lista);
    setFormEntrega((prev) => ({ ...prev, enlaceArchivo: '', comentario: '' }));
    setAvisoEntrega('Tarea subida correctamente.');
    setTimeout(() => setAvisoEntrega(null), 3000);
  };

  const agendarProximaClase = () => {
    const actualizado = {
      ...estadoClaseAlumno,
      estado: 'Agendada',
      mensaje: 'Clase confirmada en tu agenda.',
    };
    setEstadoClaseAlumno(actualizado);
    guardarSeguro(ESTADO_CLASE_ALUMNO_KEY, actualizado);
  };

  const cancelarProximaClase = () => {
    const horas = Number(estadoClaseAlumno.horasRestantes);
    const dentroDe24h = !Number.isNaN(horas) && horas <= 24;
    const actualizado = {
      ...estadoClaseAlumno,
      estado: dentroDe24h ? 'Cancelada (regla 24h · no reagendable)' : 'Cancelada',
      mensaje: dentroDe24h
        ? 'Cancelada dentro de las 24 horas previas: ya no permite reagendar en este ciclo.'
        : 'Clase cancelada correctamente.',
    };
    setEstadoClaseAlumno(actualizado);
    guardarSeguro(ESTADO_CLASE_ALUMNO_KEY, actualizado);
  };

  const posicionRanking = alumno
    ? alumnos.findIndex((a) => String(a.id) === String(alumno.id)) + 1
    : 1;

  const progresoGeneral = Number(alumno?.progreso) || 0;
  const modulosOrdenados = [...modulosGuardados].sort((a, b) => (a.orden || 0) - (b.orden || 0));
  const totalModulos = Math.max(1, modulosOrdenados.length);

  const modulosConDetalle = modulosOrdenados.map((mod, idx) => {
    const inicioTramo = (idx / totalModulos) * 100;
    const finTramo = ((idx + 1) / totalModulos) * 100;
    const pct = Math.min(
      100,
      Math.max(0, Math.round(((progresoGeneral - inicioTramo) / (finTramo - inicioTramo)) * 100))
    );
    const estatus = pct >= 100 ? 'Completado' : pct > 0 ? 'En curso' : 'Pendiente';
    return { ...mod, pct, estatus };
  });

  const moduloActual =
    modulosConDetalle.find((m) => m.estatus === 'En curso') ||
    modulosConDetalle.find((m) => m.estatus === 'Pendiente') ||
    modulosConDetalle[modulosConDetalle.length - 1] || {
      titulo: 'Módulo 1: Fundamentos',
      curso: 'Robótica',
      pct: progresoGeneral,
      estatus: 'En curso',
    };

  const modulosCompletados = modulosConDetalle.filter((m) => m.estatus === 'Completado');

  const reportesAlumno = alumno
    ? reportesGuardados.filter(
        (r) => (r.alumno || '').toLowerCase() === (alumno.nombre || '').toLowerCase()
      )
    : [];

  const evaluacionesAlumno = alumno
    ? evaluacionesGuardadas.filter(
        (ev) => (ev.alumno || '').toLowerCase() === (alumno.nombre || '').toLowerCase()
      )
    : [];

  const asistenciasAlumno = alumno
    ? asistenciasGuardadas.filter(
        (as) => (as.alumno || '').toLowerCase() === (alumno.nombre || '').toLowerCase()
      )
    : [];

  const insigniasAlumno = alumno
    ? insigniasGuardadas.filter(
        (ins) => (ins.alumno || '').toLowerCase() === (alumno.nombre || '').toLowerCase()
      )
    : [];

  const tareasAlumno = alumno
    ? tareas.filter(
        (t) =>
          !t.alumno_nombre ||
          t.alumno_nombre === 'Sin asignar / General' ||
          (t.alumno_nombre || '').toLowerCase() === (alumno.nombre || '').toLowerCase()
      )
    : tareas;

  const detallePuntos = [
    ...insigniasAlumno.map((ins) => ({
      id: `ins-${ins.id}`,
      motivo: `Insignia: ${ins.insignia}`,
      puntos: Number(ins.puntos) || 0,
    })),
    ...evaluacionesAlumno.map((ev) => ({
      id: `ev-${ev.id}`,
      motivo: `Evaluación (${ev.rubro}): ${ev.calificacion}`,
      puntos: Number(ev.calificacion) || 0,
    })),
  ];

  const matriculaInterna = alumno
    ? `CB-${String(alumno.id).slice(0, 6).toUpperCase()}`
    : 'CB-000001';

  const usuarioCuenta = alumno
    ? `${(alumno.nombre || 'alumno').toLowerCase().replace(/\s+/g, '.')}@cobotacademy.mx`
    : 'alumno@cobotacademy.mx';

  const fichaActual = alumno ? fichasExtra[String(alumno.id)] || {} : {};
  const inicialesAlumno = (alumno?.nombre || 'AL')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const bloqueadoPor24h =
    String(estadoClaseAlumno.estado || '').toLowerCase().includes('24h') ||
    Number(estadoClaseAlumno.horasRestantes) <= 24 &&
      String(estadoClaseAlumno.estado || '').toLowerCase().includes('cancelada');

  if (cargando) {
    return (
      <div className="rounded-2xl border border-[#CBD5E1] bg-white p-6 text-sm text-[#334155] shadow-sm">
        Cargando expediente del alumno...
      </div>
    );
  }

  return (
    <div style={{ color: '#0F172A' }} className="space-y-6 text-[#0F172A]">
      {seccion === 'expediente-alumno' && (
        <>
          <div className="rounded-3xl border border-[#BAE6FD] bg-white p-6 shadow-md shadow-[#0057FF]/5 space-y-5">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-5 md:flex-row md:items-center">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-[#0057FF]/30 bg-gradient-to-br from-[#0057FF] to-[#0284C7] text-xl font-black text-white shadow-sm">
                  {inicialesAlumno}
                </div>
                <div>
                  <span className="inline-block rounded-full bg-[#E0F2FE] px-3 py-1 text-xs font-extrabold text-[#0057FF]">
                    Perfil Alumno / Tutor · Expediente Académico
                  </span>
                  <h2
                    style={{ color: '#0F172A' }}
                    className="mt-1 text-2xl font-black text-[#0F172A]"
                  >
                    {alumno?.nombre || 'Alumno Cobot'}
                  </h2>
                  <p className="text-xs font-medium text-[#334155]">
                    Matrícula / ID:{' '}
                    <span className="font-bold text-[#0F172A]">{matriculaInterna}</span> · Fecha
                    nac. / Edad:{' '}
                    <span className="font-bold text-[#0F172A]">
                      {fichaActual.edadFecha || 'No especificada'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="w-full md:w-64">
                <label className="mb-1 block text-xs font-bold text-[#334155]">
                  Consultar expediente de alumno
                </label>
                <select
                  value={alumno?.id || ''}
                  onChange={(e) => setAlumnoSeleccionadoId(e.target.value)}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A]"
                >
                  {alumnos.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <form
              onSubmit={guardarDatosBasicosExtra}
              className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-end"
            >
              <div className="flex-1">
                <label className="mb-1 block text-xs font-bold text-[#334155]">
                  Fecha de nacimiento o edad
                </label>
                <input
                  type="text"
                  value={edadFechaInput}
                  onChange={(e) => setEdadFechaInput(e.target.value)}
                  placeholder="Ej. 11 años o 14/05/2015"
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0F172A]"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-[#0057FF] px-4 py-2 text-xs font-bold text-white hover:bg-[#0041C4]"
                >
                  Guardar dato
                </button>
                {guardadoFicha && (
                  <span className="text-xs font-bold text-[#166534]">Guardado</span>
                )}
              </div>
            </form>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1.5">
                <p className="text-xs font-bold uppercase text-[#475569]">
                  Cuenta (Creada y gestionada por Administración)
                </p>
                <p className="text-sm font-semibold text-[#0F172A]">Usuario: {usuarioCuenta}</p>
                <p className="text-xs text-[#334155]">
                  Contraseña: •••••••• (Asignada por Cobot Academy)
                </p>
                <p className="text-xs font-bold text-[#166534]">
                  Estado de cuenta: {(alumno?.estado || 'Activo').toUpperCase()}
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1.5">
                <p className="text-xs font-bold uppercase text-[#475569]">
                  Curso Inscrito y Módulo Actual
                </p>
                <p className="text-sm font-semibold text-[#0F172A]">
                  Rama: Robótica / Tecnología · Curso: {alumno?.grupo || 'Robótica ZMROBO'} · Nivel:{' '}
                  {alumno?.nivel || 'Básico'} · Grupo: {alumno?.grupo || 'General'}
                </p>
                <p className="text-xs font-bold text-[#0057FF]">
                  Módulo en curso: {moduloActual.titulo}
                </p>
                <p className="text-xs text-[#334155]">
                  Módulos completados: {modulosCompletados.length} de {modulosConDetalle.length}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-center">
                <span className="block text-xs font-bold uppercase text-[#475569]">Asistencia</span>
                <span className="mt-1 block text-2xl font-black text-[#0057FF]">
                  {alumno?.asistencia ?? 0}%
                </span>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-center">
                <span className="block text-xs font-bold uppercase text-[#475569]">Puntos</span>
                <span className="mt-1 block text-2xl font-black text-[#0057FF]">
                  {alumno?.puntos ?? 0} pts
                </span>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-center">
                <span className="block text-xs font-bold uppercase text-[#475569]">
                  Progreso general
                </span>
                <span className="mt-1 block text-2xl font-black text-[#0057FF]">
                  {progresoGeneral}%
                </span>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-center">
                <span className="block text-xs font-bold uppercase text-[#475569]">Ranking</span>
                <span className="mt-1 block text-2xl font-black text-[#0F172A]">
                  #{posicionRanking}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-sm space-y-4">
              <h3 style={{ color: '#0F172A' }} className="text-lg font-bold text-[#0F172A]">
                Progreso por Módulo e Historial Académico
              </h3>
              <div className="space-y-3">
                {modulosConDetalle.map((mod) => (
                  <div
                    key={mod.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[#0F172A]">{mod.titulo}</span>
                      <span className="text-[#0057FF]">
                        {mod.estatus} · {mod.pct}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                      <div
                        className="h-full rounded-full bg-[#0057FF]"
                        style={{ width: `${mod.pct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-[#475569]">
                      Curso: {mod.curso} · Resultado: {mod.pct}% de avance registrado
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-sm space-y-4">
              <h3 style={{ color: '#0F172A' }} className="text-lg font-bold text-[#0F172A]">
                Asistencia y Próximas Clases
              </h3>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase text-[#475569]">
                  Registro de asistencias ({alumno?.asistencia ?? 0}%)
                </p>
                {asistenciasAlumno.length > 0 ? (
                  asistenciasAlumno.map((as) => (
                    <div
                      key={as.id}
                      className="flex justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs"
                    >
                      <span className="font-semibold text-[#0F172A]">{as.fecha}</span>
                      <span className="font-bold text-[#0057FF]">{as.estado}</span>
                    </div>
                  ))
                ) : (
                  <p className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#334155]">
                    Porcentaje de asistencia: {alumno?.asistencia ?? 0}%.
                  </p>
                )}
              </div>

              <div className="space-y-2 pt-2">
                <p className="text-xs font-bold uppercase text-[#475569]">Próximas clases</p>
                {horariosGuardados.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs space-y-2"
                  >
                    <p className="font-bold text-[#0F172A]">
                      {h.referencia} · {h.dias}
                    </p>
                    <p className="text-[#334155]">Horario: {h.franja}</p>
                    <p className="font-semibold text-[#0057FF]">
                      Estado actual: {estadoClaseAlumno.estado}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        disabled={bloqueadoPor24h}
                        onClick={agendarProximaClase}
                        className="rounded-lg bg-[#0057FF] px-3 py-1.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Agendar
                      </button>
                      <button
                        type="button"
                        onClick={cancelarProximaClase}
                        className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-bold text-[#991B1B]"
                      >
                        Cancelar
                      </button>
                    </div>
                    {estadoClaseAlumno.mensaje && (
                      <p className="text-[11px] font-semibold text-[#334155]">
                        {estadoClaseAlumno.mensaje}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-sm space-y-4">
            <h3 style={{ color: '#0F172A' }} className="text-lg font-bold text-[#0F172A]">
              Reportes, Evaluaciones, Fortalezas, Áreas de Oportunidad y Recomendaciones
            </h3>

            {reportesAlumno.length > 0 ? (
              <div className="space-y-3">
                {reportesAlumno.map((rep) => (
                  <div
                    key={rep.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs space-y-1.5"
                  >
                    <p className="text-sm font-bold text-[#0F172A]">
                      {rep.periodo || 'Reporte mensual / módulo'} · Evaluación:{' '}
                      {rep.calificacion || '—'}
                    </p>
                    <p className="text-[#334155]">
                      <span className="font-bold text-[#0F172A]">Fortalezas:</span>{' '}
                      {rep.fortalezas || 'Participación constante y buen enfoque práctico.'}
                    </p>
                    <p className="text-[#334155]">
                      <span className="font-bold text-[#0F172A]">Áreas de oportunidad:</span>{' '}
                      {rep.areasOportunidad || 'Reforzar práctica en los temas del módulo actual.'}
                    </p>
                    <p className="text-[#334155]">
                      <span className="font-bold text-[#0F172A]">Recomendaciones:</span>{' '}
                      {rep.recomendaciones ||
                        rep.observaciones ||
                        'Continuar con los ejercicios y materiales del curso.'}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs space-y-1.5">
                <p className="text-sm font-bold text-[#0F172A]">
                  Seguimiento del Periodo · Nivel {alumno?.nivel || 'Básico'}
                </p>
                <p className="text-[#334155]">
                  <span className="font-bold text-[#0F172A]">Evaluaciones:</span> Avance del{' '}
                  {progresoGeneral}% y {alumno?.puntos ?? 0} puntos acumulados.
                </p>
                <p className="text-[#334155]">
                  <span className="font-bold text-[#0F172A]">Fortalezas:</span> Asistencia del{' '}
                  {alumno?.asistencia ?? 0}% y participación en actividades guiadas.
                </p>
                <p className="text-[#334155]">
                  <span className="font-bold text-[#0F172A]">Áreas de oportunidad:</span> Completar el{' '}
                  {moduloActual.titulo} para subir el porcentaje general.
                </p>
                <p className="text-[#334155]">
                  <span className="font-bold text-[#0F172A]">Recomendaciones:</span> Consultar las
                  guías y materiales publicados en la sección Materiales.
                </p>
              </div>
            )}

            {evaluacionesAlumno.length > 0 && (
              <div className="space-y-2 pt-2">
                <p className="text-xs font-bold uppercase text-[#475569]">
                  Evaluaciones registradas por el profesor
                </p>
                {evaluacionesAlumno.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs"
                  >
                    <p className="font-bold text-[#0F172A]">
                      {ev.rubro} · Valoración: {ev.calificacion}
                    </p>
                    <p className="text-[#475569]">{ev.comentario || 'Sin observación adicional'}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tareas asignadas + Subir tareas del alumno */}
          <div className="rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-sm space-y-5">
            <h3 style={{ color: '#0F172A' }} className="text-lg font-bold text-[#0F172A]">
              Prácticas y Tareas ({tareasAlumno.length}) · Subir Tarea
            </h3>

            {avisoEntrega && (
              <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5 text-xs font-bold text-[#166534]">
                {avisoEntrega}
              </div>
            )}

            <form
              onSubmit={subirTareaAlumno}
              className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 md:grid-cols-3"
            >
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F172A]">Tarea o práctica</label>
                <input
                  type="text"
                  required
                  value={formEntrega.tareaTitulo}
                  onChange={(e) => setFormEntrega({ ...formEntrega, tareaTitulo: e.target.value })}
                  placeholder="Nombre de la tarea"
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F172A]">
                  Enlace de entrega / archivo
                </label>
                <input
                  type="text"
                  value={formEntrega.enlaceArchivo}
                  onChange={(e) => setFormEntrega({ ...formEntrega, enlaceArchivo: e.target.value })}
                  placeholder="Enlace a Drive, código o descripción"
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A]"
                />
              </div>
              <div className="flex flex-col justify-end">
                <button
                  type="submit"
                  className="rounded-lg bg-[#0057FF] px-4 py-2 text-xs font-bold text-white hover:bg-[#0041C4]"
                >
                  Subir tarea
                </button>
              </div>
              <div className="md:col-span-3">
                <input
                  type="text"
                  value={formEntrega.comentario}
                  onChange={(e) => setFormEntrega({ ...formEntrega, comentario: e.target.value })}
                  placeholder="Comentario o nota de entrega (opcional)"
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A]"
                />
              </div>
            </form>

            {entregasTareas.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase text-[#475569]">Tareas subidas</p>
                {entregasTareas.map((ent) => (
                  <div
                    key={ent.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs"
                  >
                    <p className="font-bold text-[#0F172A]">
                      {ent.tareaTitulo} · <span className="text-[#0057FF]">{ent.alumno}</span>
                    </p>
                    <p className="text-[#334155]">
                      {ent.enlaceArchivo} {ent.comentario ? `· ${ent.comentario}` : ''}
                    </p>
                    <p className="text-[11px] text-[#64748B]">{ent.fechaEnvio}</p>
                  </div>
                ))}
              </div>
            )}

            {tareasAlumno.length === 0 ? (
              <p className="text-sm text-[#475569]">No hay tareas registradas aún.</p>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {tareasAlumno.map((t) => (
                  <div
                    key={t.id}
                    className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0F172A]">{t.titulo}</p>
                      <p className="text-xs text-[#334155]">{t.descripcion || 'Sin descripción'}</p>
                    </div>
                    <div className="text-right text-xs">
                      <span className="inline-block rounded-lg bg-[#E0F2FE] px-2.5 py-1 font-bold text-[#0057FF]">
                        {t.puntos_max ?? 100} pts máx.
                      </span>
                      <p className="mt-1 text-[#475569]">
                        Entrega: {t.fecha_entrega || 'Sin fecha'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {seccion === 'ranking' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-sm space-y-4">
            <div>
              <h2 style={{ color: '#0F172A' }} className="text-2xl font-bold text-[#0F172A]">
                Puntos, Insignias y Ranking
              </h2>
              <p className="text-xs text-[#334155]">
                Periodo activo: <span className="font-bold text-[#0057FF]">{periodoRanking}</span> ·
                Posición de {alumno?.nombre}:{' '}
                <span className="font-bold text-[#0F172A]">#{posicionRanking}</span> (Total acumulado:{' '}
                <span className="font-bold text-[#0057FF]">{alumno?.puntos ?? 0} pts</span>)
              </p>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2">
              <p className="text-xs font-bold uppercase text-[#475569]">
                Detalle de puntos obtenidos
              </p>
              {detallePuntos.length > 0 ? (
                detallePuntos.map((dp) => (
                  <div key={dp.id} className="flex justify-between text-xs">
                    <span className="font-medium text-[#0F172A]">{dp.motivo}</span>
                    <span className="font-bold text-[#0057FF]">+{dp.puntos} pts</span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-[#334155]">
                  Total acumulado actual: {alumno?.puntos ?? 0} pts.
                </p>
              )}
            </div>

            <div className="divide-y divide-[#F1F5F9]">
              {alumnos.map((alum, idx) => (
                <div key={alum.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <span className="font-bold text-[#0F172A]">
                      #{idx + 1} · {alum.nombre}
                    </span>
                    <span className="ml-2 text-xs text-[#475569]">{alum.grupo || 'Sin grupo'}</span>
                  </div>
                  <span className="font-bold text-[#0057FF]">{alum.puntos ?? 0} pts</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-sm space-y-3">
            <h3 style={{ color: '#0F172A' }} className="text-base font-bold text-[#0F172A]">
              Insignias Obtenidas ({insigniasAlumno.length})
            </h3>
            {insigniasAlumno.length === 0 ? (
              <p className="text-xs text-[#475569]">
                Aún no hay insignias otorgadas para este alumno; aparecerán aquí cuando el profesor o administración las asigne.
              </p>
            ) : (
              insigniasAlumno.map((ins) => (
                <div
                  key={ins.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs"
                >
                  <p className="font-bold text-[#0F172A]">
                    {ins.insignia} (+{ins.puntos || 0} pts)
                  </p>
                  <p className="text-[#334155]">
                    {ins.criterio || 'Logro alcanzado en actividades de Cobot Academy'}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {seccion === 'materiales' && (
        <div className="rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-sm space-y-4">
          <h2 style={{ color: '#0F172A' }} className="text-2xl font-bold text-[#0F172A]">
            Materiales Disponibles para el Alumno
          </h2>
          <p className="text-xs text-[#334155]">
            Documentos, videos y recursos publicados por Cobot Academy.
          </p>
          <div className="space-y-3">
            {materialesGuardados.map((m) => (
              <div
                key={m.id}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm space-y-1"
              >
                <p className="font-bold text-[#0F172A]">
                  {m.titulo}{' '}
                  <span className="ml-2 rounded-full bg-[#E0F2FE] px-2.5 py-0.5 text-xs font-bold text-[#0057FF]">
                    {m.tipo}
                  </span>
                </p>
                <p className="text-xs text-[#334155]">Curso: {m.curso}</p>
                {m.recurso && (
                  <p className="text-xs font-semibold text-[#0057FF]">{m.recurso}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {seccion === 'clases-muestra' && (
        <div className="rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-sm space-y-4">
          <h2 style={{ color: '#0F172A' }} className="text-2xl font-bold text-[#0F172A]">
            Próximas Clases del Alumno
          </h2>
          <p className="text-xs text-[#334155]">
            Consulta tus próximas clases programadas, agenda o cancela (con regla de 24 horas).
          </p>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {horariosGuardados.map((h) => (
              <div
                key={h.id}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm space-y-2"
              >
                <p className="text-xs font-bold uppercase text-[#0057FF]">Clase · {h.dias}</p>
                <p className="font-bold text-[#0F172A]">{h.referencia}</p>
                <p className="text-xs text-[#334155]">Horario: {h.franja}</p>
                <p className="text-xs font-bold text-[#0057FF]">
                  Estado: {estadoClaseAlumno.estado}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={bloqueadoPor24h}
                    onClick={agendarProximaClase}
                    className="rounded-lg bg-[#0057FF] px-3 py-1.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Agendar
                  </button>
                  <button
                    type="button"
                    onClick={cancelarProximaClase}
                    className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-bold text-[#991B1B]"
                  >
                    Cancelar
                  </button>
                </div>
                {estadoClaseAlumno.mensaje && (
                  <p className="text-xs font-semibold text-[#334155]">
                    {estadoClaseAlumno.mensaje}
                  </p>
                )}
              </div>
            ))}

            {clasesMuestraGuardadas
              .filter(
                (c) =>
                  !alumno ||
                  (c.alumno || '').toLowerCase() === (alumno.nombre || '').toLowerCase()
              )
              .map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm space-y-1"
                >
                  <p className="text-xs font-bold uppercase text-[#0057FF]">Sesión · {c.estado}</p>
                  <p className="font-bold text-[#0F172A]">
                    {c.alumno} ({c.programa})
                  </p>
                  <p className="text-xs text-[#334155]">
                    Fecha: {c.fecha || 'Por definir'} · Hora: {c.hora || 'Por definir'}
                  </p>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}