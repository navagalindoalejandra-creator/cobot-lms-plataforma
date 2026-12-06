import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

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

export default function VistaAlumno({ seccion = 'expediente-alumno', alumnoId = null, correo = '' }) {
  const [alumnos, setAlumnos] = useState([]);
  const [ranking, setRanking] = useState([]);
  const [cargando, setCargando] = useState(true);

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
  const [reportesGuardados, setReportesGuardados] = useState([]);
  useEffect(() => {
    supabase
      .from('reportes_alumno')
      .select('*')
      .order('id', { ascending: false })
      .then(({ data }) => setReportesGuardados(data || []));
  }, []);
  const [evaluacionesGuardadas, setEvaluacionesGuardadas] = useState([]);
  const [asistenciasGuardadas, setAsistenciasGuardadas] = useState([]);
  useEffect(() => {
    supabase
      .from('evaluaciones_alumno')
      .select('*')
      .order('id', { ascending: false })
      .then(({ data }) => setEvaluacionesGuardadas(data || []));
    supabase
      .from('asistencias_alumno')
      .select('*')
      .order('id', { ascending: false })
      .then(({ data }) => setAsistenciasGuardadas(data || []));
  }, []);
  const [insigniasGuardadas, setInsigniasGuardadas] = useState([]);
  const [puntosHistorial, setPuntosHistorial] = useState([]);
  const [periodoRanking, setPeriodoRanking] = useState('Noviembre 2026');
  useEffect(() => {
    supabase
      .from('insignias_otorgadas')
      .select('*')
      .order('id', { ascending: false })
      .then(({ data }) => setInsigniasGuardadas(data || []));
    supabase
      .from('puntos_historial')
      .select('*')
      .order('id', { ascending: false })
      .then(({ data }) => setPuntosHistorial(data || []));
    supabase
      .from('config_app')
      .select('valor')
      .eq('clave', 'periodo_ranking')
      .maybeSingle()
      .then(({ data }) => {
        if (typeof data?.valor === 'string') setPeriodoRanking(data.valor);
      });
  }, []);
  const [materialesGuardados, setMaterialesGuardados] = useState([]);
  useEffect(() => {
    supabase
      .from('materiales')
      .select('*')
      .order('id', { ascending: false })
      .then(({ data }) => setMaterialesGuardados(data || []));
  }, []);
  const clasesMuestraGuardadas = leerLista('cobot_lms_clases_muestra_v2', []);
  const [horariosGuardados, setHorariosGuardados] = useState([]);
  useEffect(() => {
    supabase
      .from('horarios_clase')
      .select('*')
      .order('id')
      .then(({ data }) => setHorariosGuardados(data || []));
  }, []);

  useEffect(() => {
    const cargarDatos = async () => {
      setCargando(true);
      if (alumnoId) {
        const { data } = await supabase.from('alumnos').select('*').eq('id', alumnoId);
        setAlumnos(data || []);
      } else {
        setAlumnos([]);
      }
      const { data: rk } = await supabase.rpc('ranking_alumnos');
      setRanking(rk || []);
      setCargando(false);
    };
    cargarDatos();
  }, [alumnoId]);

  const alumno = alumnos[0] || null;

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

  const posicionRanking = Math.max(1, ranking.findIndex((r) => r.es_mio) + 1);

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

  // La base de datos ya entrega solo los reportes de este alumno
  const reportesAlumno = alumno ? reportesGuardados : [];

  // La base de datos ya entrega solo lo de este alumno
  const evaluacionesAlumno = alumno ? evaluacionesGuardadas : [];
  const asistenciasAlumno = alumno ? asistenciasGuardadas : [];

  // La base de datos ya entrega solo las insignias de este alumno
  const insigniasAlumno = alumno ? insigniasGuardadas : [];

  const detallePuntos = [
    ...puntosHistorial.map((ph) => ({
      id: `ph-${ph.id}`,
      motivo: ph.motivo || 'Puntos de clase',
      puntos: Number(ph.puntos) || 0,
    })),
    ...insigniasAlumno.map((ins) => ({
      id: `ins-${ins.id}`,
      motivo: `Insignia: ${ins.insignia}`,
      puntos: Number(ins.puntos) || 0,
    })),
  ];

  const matriculaInterna = alumno
    ? `CB-${String(alumno.id).slice(0, 6).toUpperCase()}`
    : 'CB-000001';

  const usuarioCuenta = correo || '—';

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

  if (!cargando && !alumno && seccion !== 'materiales') {
    return (
      <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 text-sm text-[#334155]">
        Tu cuenta aún no está vinculada a un alumno. Solicítalo a Administración.
      </div>
    );
  }

  if (cargando) {
    return (
      <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 text-sm text-[#334155]">
        Cargando expediente del alumno...
      </div>
    );
  }

  return (
    <div style={{ color: '#0F172A' }} className="space-y-6 text-[#0F172A]">
      {seccion === 'expediente-alumno' && (
        <>
          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6  space-y-5">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-5 md:flex-row md:items-center">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border-2 border-[#0057FF]/30 bg-gradient-to-br from-[#0057FF] to-[#0284C7] text-xl font-bold text-white">
                  {inicialesAlumno}
                </div>
                <div>
                  <span className="inline-block rounded-full bg-[#E0F2FE] px-3 py-1 text-xs font-extrabold text-[#0057FF]">
                    Perfil Alumno / Tutor · Expediente Académico
                  </span>
                  <h2
                    style={{ color: '#0F172A' }}
                    className="mt-1 text-2xl font-bold text-[#0F172A]"
                  >
                    {alumno?.nombre || 'Alumno Cobot'}
                  </h2>
                  <p className="text-xs font-medium text-[#334155]">
                    Matrícula / ID:{' '}
                    <span className="font-bold text-[#0F172A]">{matriculaInterna}</span> · Fecha
                    nac. / Edad:{' '}
                    <span className="font-bold text-[#0F172A]">
                      {alumno?.fecha_nacimiento || alumno?.edad || 'No especificada'}
                    </span>
                  </p>
                </div>
              </div>

            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1.5">
                <p className="text-xs font-medium text-[#64748B]">
                  Cuenta (Creada y gestionada por Administración)
                </p>
                <p className="text-sm font-semibold text-[#0F172A]">Usuario: {usuarioCuenta}</p>
                <p className="text-xs font-bold text-[#166534]">
                  Estado de cuenta: {(alumno?.estado || 'Activo').toUpperCase()}
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1.5">
                <p className="text-xs font-medium text-[#64748B]">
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
                <span className="block text-xs font-medium text-[#64748B]">Asistencia</span>
                <span className="mt-1 block text-2xl font-bold text-[#0057FF]">
                  {alumno?.asistencia ?? 0}%
                </span>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-center">
                <span className="block text-xs font-medium text-[#64748B]">Puntos</span>
                <span className="mt-1 block text-2xl font-bold text-[#0057FF]">
                  {alumno?.puntos ?? 0} pts
                </span>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-center">
                <span className="block text-xs font-medium text-[#64748B]">
                  Progreso general
                </span>
                <span className="mt-1 block text-2xl font-bold text-[#0057FF]">
                  {progresoGeneral}%
                </span>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-center">
                <span className="block text-xs font-medium text-[#64748B]">Ranking</span>
                <span className="mt-1 block text-2xl font-bold text-[#0F172A]">
                  #{posicionRanking}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4">
              <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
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

            <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4">
              <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
                Asistencia y Próximas Clases
              </h3>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#64748B]">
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
                <p className="text-xs font-medium text-[#64748B]">Próximas clases</p>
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

          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4">
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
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
                <p className="text-xs font-medium text-[#64748B]">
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

        </>
      )}

      {seccion === 'ranking' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4">
            <div>
              <h2 style={{ color: '#0F172A' }} className="text-xl font-semibold text-[#0F172A]">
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
              <p className="text-xs font-medium text-[#64748B]">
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
              {ranking.map((alum) => (
                <div key={alum.posicion} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <span className="font-bold text-[#0F172A]">
                      #{alum.posicion} · {alum.nombre}{alum.es_mio ? ' (tú)' : ''}
                    </span>
                    <span className="ml-2 text-xs text-[#475569]">{alum.grupo || 'Sin grupo'}</span>
                  </div>
                  <span className="font-bold text-[#0057FF]">{alum.puntos ?? 0} pts</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-3">
            <h3 style={{ color: '#0F172A' }} className="text-base font-semibold text-[#0F172A]">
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
        <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4">
          <h2 style={{ color: '#0F172A' }} className="text-xl font-semibold text-[#0F172A]">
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
        <div className="rounded-xl border border-[#E5E9F2] bg-white p-6 space-y-4">
          <h2 style={{ color: '#0F172A' }} className="text-xl font-semibold text-[#0F172A]">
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