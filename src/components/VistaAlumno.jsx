import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { confirmar, urlSegura } from './ui';
import { linkWhatsApp, useContactoCobot } from './contactoCobot';
import { descargarReportePdf } from './reportePdf';

const DIAS_SEMANA = { domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6 };
const sinAcentos = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const diasDe = (txt) => {
  const t = sinAcentos(txt);
  return Object.keys(DIAS_SEMANA).filter((d) => t.includes(d)).map((d) => DIAS_SEMANA[d]);
};
const horaInicio = (franja) => {
  const m = String(franja || '').match(/(\d{1,2}):(\d{2})/);
  return m ? [Number(m[1]), Number(m[2])] : [9, 0];
};
const isoFecha = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const proximasClases = (horarios) => {
  const ahora = new Date();
  const lista = [];
  horarios.forEach((h) => {
    const [hh, mm] = horaInicio(h.franja);
    diasDe(h.dias).forEach((dow) => {
      const f = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
      f.setDate(f.getDate() + ((dow - f.getDay() + 7) % 7));
      let inicio = new Date(f.getFullYear(), f.getMonth(), f.getDate(), hh, mm);
      if (inicio <= ahora) {
        f.setDate(f.getDate() + 7);
        inicio = new Date(f.getFullYear(), f.getMonth(), f.getDate(), hh, mm);
      }
      lista.push({ horario: h, fecha: isoFecha(f), inicio });
    });
  });
  return lista.sort((a, b) => a.inicio - b.inicio);
};

export default function VistaAlumno({
  seccion = 'expediente-alumno',
  alumnoId = null,
  correo = '',
  soloLectura = false,
}) {
  const [posicionAdmin, setPosicionAdmin] = useState(1);
  const [alumnos, setAlumnos] = useState([]);
  const [ranking, setRanking] = useState([]);
  const [cargando, setCargando] = useState(true);

  const [agenda, setAgenda] = useState([]);
  const [reagendando, setReagendando] = useState(null);
  const contactoCobot = useContactoCobot();
  const [procesandoClase, setProcesandoClase] = useState(false);
  const [mensajeClase, setMensajeClase] = useState(null);

  const [cursosDB, setCursosDB] = useState([]);
  const [modulosDB, setModulosDB] = useState([]);
  const [gruposDB, setGruposDB] = useState([]);
  useEffect(() => {
    supabase.from('cursos').select('*').then(({ data }) => setCursosDB(data || []));
    supabase.from('modulos').select('*').order('orden').then(({ data }) => setModulosDB(data || []));
    supabase.from('grupos_clase').select('*').then(({ data }) => setGruposDB(data || []));
  }, []);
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
      if (soloLectura && alumnoId) {
        // Consulta de Administración: posición calculada por puntos
        const { data: todos } = await supabase
          .from('alumnos')
          .select('id, puntos')
          .order('puntos', { ascending: false });
        const idx = (todos || []).findIndex((x) => String(x.id) === String(alumnoId));
        setPosicionAdmin(idx >= 0 ? idx + 1 : 1);
      }
      setCargando(false);
    };
    cargarDatos();
  }, [alumnoId]);

  const alumno = alumnos[0] || null;

  const cargarAgenda = async () => {
    const { data } = await supabase.from('clases_agenda').select('*');
    setAgenda(data || []);
  };
  useEffect(() => {
    cargarAgenda();
  }, []);

  // La regla de las 24 horas la valida la base de datos con la hora del servidor
  const gestionarClase = async (oc, accion, extra = {}) => {
    setProcesandoClase(true);
    const { data, error } = await supabase.rpc('gestionar_clase', {
      p_horario_id: oc.horario.id,
      p_fecha: oc.fecha,
      p_accion: accion,
      p_nueva_fecha: extra.fecha || null,
      p_nueva_hora: extra.hora || null,
    });
    setProcesandoClase(false);
    if (error) {
      setMensajeClase({ clave: `${oc.horario.id}|${oc.fecha}`, tipo: 'error', texto: error.message });
      return;
    }
    setMensajeClase({ clave: `${oc.horario.id}|${oc.fecha}`, tipo: 'ok', texto: data?.mensaje || 'Listo.' });
    setReagendando(null);
    cargarAgenda();
  };

  // Mensaje de WhatsApp para que Cobot reagende la clase
  const enlaceWa = (oc, fechaTxt) =>
    linkWhatsApp(
      contactoCobot.whatsapp,
      `Hola, soy tutor de ${alumno?.nombre || 'un alumno'}. Quiero reagendar la clase de ${oc.horario.referencia} del ${fechaTxt} (${oc.horario.franja}). ¿Qué horarios tienen disponibles?`
    );

  // Pide a la base de datos los horarios libres de esa fecha (sin choques con el profesor ni el grupo)
  const elegirFechaReagenda = async (oc, fecha) => {
    setReagendando((r) => (r ? { ...r, fecha, hora: '', slots: [], abierto: true, motivo: '', cargando: !!fecha } : r));
    if (!fecha) return;
    const { data, error } = await supabase.rpc('disponibilidad_reagenda', { p_horario_id: oc.horario.id, p_fecha: fecha });
    setReagendando((r) =>
      r && r.fecha === fecha
        ? { ...r, cargando: false, slots: data?.slots || [], abierto: data?.abierto !== false, motivo: error ? error.message : data?.motivo || '' }
        : r
    );
  };

  // Grupo real del alumno: el grupo que lo tiene en su lista (o el campo "grupo" como respaldo)
  const grupoReal =
    gruposDB.find((g) => (g.alumnos || []).includes(alumno?.nombre)) ||
    gruposDB.find((g) => g.nombre === alumno?.grupo) ||
    null;
  const nombreGrupo = grupoReal?.nombre || alumno?.grupo || 'Sin grupo';
  const cursoReal =
    cursosDB.find((c) => c.nombre === alumno?.programa) ||
    cursosDB.find((c) => c.nombre === grupoReal?.curso) ||
    null;

  const clasesAlumno = proximasClases(horariosGuardados.filter((h) => h.referencia === nombreGrupo));

  const tarjetaClase = (oc) => {
    const clave = `${oc.horario.id}|${oc.fecha}`;
    const reg = agenda.find(
      (a) => `${a.horario_id}|${a.fecha}` === clave && String(a.alumno_id) === String(alumnoId ?? alumno?.id)
    );
    const horasFaltan = (oc.inicio - new Date()) / 36e5;
    const dentro24 = horasFaltan < 24;
    const msg = mensajeClase?.clave === clave ? mensajeClase : null;
    const fechaTxt = oc.inicio.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
    return (
      <div key={clave} className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs">
        <p className="font-bold text-[#0F172A]">
          {oc.horario.referencia} · {fechaTxt.charAt(0).toUpperCase() + fechaTxt.slice(1)}
        </p>
        <p className="text-[#334155]">
          Horario: {oc.horario.franja} · Profesor: {oc.horario.profesor || 'Por asignar'}
        </p>
        <p className="font-semibold text-[#0057FF]">
          Estado: {reg ? reg.estado : 'Agendada'}
          {reg?.estado === 'Reagendada' && reg.nueva_fecha ? ` → ${reg.nueva_fecha} ${reg.nueva_hora || ''}` : ''}
        </p>
        {!reg && !soloLectura && (
          <>
            <p className="text-[11px] text-[#64748B]">
              {dentro24
                ? 'Faltan menos de 24 horas: ya no se puede reagendar. Si cancelas, no podrás reagendar esta clase.'
                : `Puedes cancelar o reagendar hasta 24 horas antes (faltan ${Math.floor(horasFaltan)} h).`}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={dentro24 || procesandoClase}
                onClick={() => setReagendando({ clave, fecha: '', hora: '', slots: [], abierto: true })}
                className="rounded-lg bg-[#0057FF] px-3 py-1.5 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                Reagendar
              </button>
              <button
                type="button"
                disabled={procesandoClase}
                onClick={async () => {
                  const ok = await confirmar({
                    titulo: '¿Cancelar esta clase?',
                    mensaje: dentro24
                      ? 'Faltan menos de 24 horas: la clase se cancelará y NO podrá reagendarse.'
                      : 'Podrás avisar a Cobot Academy si necesitas otra fecha.',
                    aceptar: 'Sí, cancelar',
                    cancelar: 'No, volver',
                  });
                  if (ok) gestionarClase(oc, 'cancelar');
                }}
                className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 font-bold text-[#991B1B] disabled:opacity-50"
              >
                Cancelar clase
              </button>
            </div>
          </>
        )}
        {reagendando?.clave === clave && (
          <div className="space-y-3 rounded-lg bg-white p-3">
            <div>
              <label className="block font-semibold">Elige la nueva fecha</label>
              <input
                type="date"
                min={isoFecha(new Date())}
                value={reagendando.fecha}
                onChange={(e) => elegirFechaReagenda(oc, e.target.value)}
                className="rounded-lg border border-[#CBD5E1] px-2 py-1"
              />
              <p className="mt-1 text-[11px] text-[#64748B]">
                Horario de Cobot: lunes a viernes de 2:00 a 7:00 p. m. · sábados de 9:00 a. m. a 1:30 p. m.
              </p>
            </div>
            {reagendando.cargando && <p className="text-[11px] text-[#64748B]">Buscando horarios libres…</p>}
            {reagendando.fecha && !reagendando.cargando && (
              reagendando.abierto === false ? (
                <p className="text-[11px] font-semibold text-[#991B1B]">{reagendando.motivo || 'Ese día no hay clases.'}</p>
              ) : (reagendando.slots || []).some((x) => x.libre) ? (
                <div>
                  <p className="mb-1 font-semibold">Elige un horario libre</p>
                  <div className="flex flex-wrap gap-2">
                    {reagendando.slots.map((x) => (
                      <button
                        key={x.hora}
                        type="button"
                        disabled={!x.libre}
                        onClick={() => setReagendando({ ...reagendando, hora: x.hora })}
                        className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                          reagendando.hora === x.hora
                            ? 'border-[#0057FF] bg-[#0057FF] text-white'
                            : x.libre
                              ? 'border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#0057FF]'
                              : 'cursor-not-allowed border-[#E2E8F0] bg-[#F1F5F9] text-[#94A3B8] line-through'
                        }`}
                      >
                        {x.hora}
                      </button>
                    ))}
                  </div>
                  <p className="mt-1 text-[11px] text-[#64748B]">Los horarios tachados ya están ocupados por otra clase de tu profesor o de tu grupo.</p>
                </div>
              ) : (
                <p className="text-[11px] font-semibold text-[#991B1B]">
                  No hay horarios libres ese día. Prueba otra fecha o pide el cambio por WhatsApp.
                </p>
              )
            )}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!reagendando.fecha || !reagendando.hora || procesandoClase}
                onClick={() => gestionarClase(oc, 'reagendar', { fecha: reagendando.fecha, hora: reagendando.hora })}
                className="rounded-lg bg-[#0057FF] px-3 py-1.5 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                Confirmar reagenda
              </button>
              {enlaceWa(oc, fechaTxt) && (
                <a
                  href={enlaceWa(oc, fechaTxt)}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-[#86EFAC] bg-[#F0FDF4] px-3 py-1.5 font-bold text-[#166534] hover:bg-[#DCFCE7]"
                >
                  ¿No encuentras horario? Reagendar por WhatsApp
                </a>
              )}
            </div>
          </div>
        )}
        {msg && (
          <p className={`text-[11px] font-semibold ${msg.tipo === 'ok' ? 'text-[#166534]' : 'text-[#991B1B]'}`}>
            {msg.texto}
          </p>
        )}
      </div>
    );
  };

  const posicionRanking = soloLectura
    ? posicionAdmin
    : Math.max(1, ranking.findIndex((r) => r.es_mio) + 1);

  const progresoGeneral = Number(alumno?.progreso) || 0;
  const modulosOrdenados = cursoReal
    ? modulosDB
        .filter((m) => Number(m.curso_id) === Number(cursoReal.id))
        .sort((a, b) => (a.orden || 0) - (b.orden || 0))
        .map((m) => ({ id: m.id, titulo: m.nombre, descripcion: m.descripcion, curso: cursoReal.nombre, orden: m.orden }))
    : [];
  const totalModulos = Math.max(1, modulosOrdenados.length);

  const modulosBase = modulosOrdenados.map((mod, idx) => {
    const inicioTramo = (idx / totalModulos) * 100;
    const finTramo = ((idx + 1) / totalModulos) * 100;
    const pct = Math.min(
      100,
      Math.max(0, Math.round(((progresoGeneral - inicioTramo) / (finTramo - inicioTramo)) * 100))
    );
    const estatus = pct >= 100 ? 'Completado' : pct > 0 ? 'En curso' : 'Pendiente';
    return { ...mod, pct, estatus };
  });

  const modulosConDetalle = (() => {
    const lista = modulosBase.map((m) => ({ ...m }));
    const i = lista.findIndex((m) => m.estatus !== 'Completado');
    if (i >= 0 && lista[i].estatus === 'Pendiente') lista[i].estatus = 'En curso';
    return lista;
  })();

  const moduloActual =
    modulosConDetalle.find((m) => m.estatus === 'En curso') ||
    modulosConDetalle.find((m) => m.estatus === 'Pendiente') ||
    modulosConDetalle[modulosConDetalle.length - 1] || {
      titulo: 'Sin módulos registrados',
      curso: cursoReal?.nombre || '',
      pct: progresoGeneral,
      estatus: 'Pendiente',
    };

  const modulosCompletados = modulosConDetalle.filter((m) => m.estatus === 'Completado');

  // La base de datos ya entrega solo los reportes de este alumno
  // Solo los registros de ESTE alumno (importante cuando Administración consulta un expediente)
  const esDelAlumno = (r) =>
    r.alumno_id != null
      ? String(r.alumno_id) === String(alumnoId ?? alumno?.id)
      : (r.alumno || '').toLowerCase() === (alumno?.nombre || '').toLowerCase();

  const reportesAlumno = alumno ? reportesGuardados.filter(esDelAlumno) : [];

  // La base de datos ya entrega solo lo de este alumno
  const evaluacionesAlumno = alumno ? evaluacionesGuardadas.filter(esDelAlumno) : [];
  const asistenciasAlumno = alumno ? asistenciasGuardadas.filter(esDelAlumno) : [];

  // La base de datos ya entrega solo las insignias de este alumno
  const insigniasAlumno = alumno ? insigniasGuardadas.filter(esDelAlumno) : [];

  const detallePuntos = [
    ...puntosHistorial.filter(esDelAlumno).map((ph) => ({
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

  const edadTexto = (() => {
    if (!alumno?.fecha_nacimiento) return alumno?.edad ? `${alumno.edad} años` : 'No especificada';
    const n = new Date(`${alumno.fecha_nacimiento}T00:00:00`);
    const h = new Date();
    let e = h.getFullYear() - n.getFullYear();
    if (h < new Date(h.getFullYear(), n.getMonth(), n.getDate())) e--;
    return `${n.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })} (${e} años)`;
  })();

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
                      {edadTexto}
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
                <p className="text-sm font-semibold text-[#0F172A]">Contraseña: ••••••••</p>
                <p className={`text-xs font-bold ${(alumno?.estado || 'Activo').toLowerCase() === 'activo' ? 'text-[#166534]' : 'text-[#991B1B]'}`}>
                  Estado de cuenta: {(alumno?.estado || 'Activo').toUpperCase()}
                </p>
                {!soloLectura && (
                  <p className="text-[11px] text-[#64748B]">¿Olvidaste tu contraseña? Usa “Olvidé mi contraseña” al iniciar sesión o pide ayuda a Administración.</p>
                )}
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1.5">
                <p className="text-xs font-medium text-[#64748B]">
                  Curso Inscrito y Módulo Actual
                </p>
                <p className="text-sm font-semibold text-[#0F172A]">
                  Rama: {cursoReal?.rama || 'Por asignar'} · Curso: {cursoReal?.nombre || grupoReal?.curso || 'Por asignar'} · Nivel:{' '}
                  {alumno?.nivel || cursoReal?.nivel || 'Spark'} · Grupo: {nombreGrupo}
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
                {modulosConDetalle.length === 0 && (
                  <p className="rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
                    Tu curso todavía no tiene módulos registrados por Administración.
                  </p>
                )}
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
                      Curso: {mod.curso} ·{' '}
                      {(() => {
                        const rm = reportesAlumno.find((r) => r.tipo === 'Por módulo' && r.modulo === mod.titulo);
                        return rm ? `Resultado del reporte: ${rm.calificacion}` : `Avance estimado: ${mod.pct}%`;
                      })()}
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
                  asistenciasAlumno.slice(0, 10).map((as) => (
                    <div
                      key={as.id}
                      className="flex justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs"
                    >
                      <span className="font-semibold text-[#0F172A]">
                        {as.fecha}
                        {as.progreso != null && <span className="ml-2 font-normal text-[#64748B]">avance {as.progreso}%</span>}
                      </span>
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
                {clasesAlumno.length === 0 && (
                  <p className="rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#64748B]">Aún no tienes clases programadas.</p>
                )}
                {clasesAlumno.map((oc) => tarjetaClase(oc))}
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
                      {rep.tipo === 'Por módulo' ? `Reporte por módulo · ${rep.modulo || ''}` : 'Reporte mensual'} ·{' '}
                      {rep.periodo || ''} · Evaluación: {rep.calificacion || '—'}
                    </p>
                    <p className="text-[#334155]">
                      <span className="font-bold text-[#0F172A]">Fortalezas:</span>{' '}
                      {rep.fortalezas || 'Sin comentarios.'}
                    </p>
                    <p className="text-[#334155]">
                      <span className="font-bold text-[#0F172A]">Áreas de oportunidad:</span>{' '}
                      {rep.areasOportunidad || 'Sin comentarios.'}
                    </p>
                    <p className="text-[#334155]">
                      <span className="font-bold text-[#0F172A]">Recomendaciones:</span>{' '}
                      {rep.recomendaciones || rep.observaciones || 'Sin comentarios.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => descargarReportePdf(rep)}
                      className="mt-1 rounded-lg border border-[#0057FF]/30 bg-[#E0F2FE] px-3 py-1.5 text-xs font-bold text-[#0057FF] hover:bg-[#BAE6FD]"
                    >
                      Descargar PDF
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-[#475569]">
                Todavía no hay reportes elaborados por tu profesor. Cuando los registre (mensuales o por módulo), aparecerán aquí con sus fortalezas, áreas de oportunidad y recomendaciones.
              </p>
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
              {ranking.filter((alum) => alum.posicion <= 10 || alum.es_mio).map((alum) => (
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
                  <a
                    href={urlSegura(m.recurso)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block text-xs font-bold text-[#0057FF] underline"
                  >
                    Abrir recurso ↗
                  </a>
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
            {clasesAlumno.length === 0 && (
              <p className="rounded-xl bg-[#F8FAFC] p-4 text-sm text-[#64748B]">Aún no tienes clases programadas.</p>
            )}
            {clasesAlumno.map((oc) => tarjetaClase(oc))}
          </div>
        </div>
      )}
    </div>
  );
}