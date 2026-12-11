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
      <div key={clave} className="space-y-2 rounded-2xl border border-[#E2E8F0] border-l-4 border-l-[#0057FF] bg-white p-4 text-xs shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
        <div className="flex items-start gap-3">
          <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br from-[#0057FF] to-[#38BDF8] text-white shadow">
            <span className="text-xl font-extrabold leading-none">{oc.inicio.getDate()}</span>
            <span className="text-[10px] font-semibold uppercase">{oc.inicio.toLocaleDateString('es-MX', { month: 'short' })}</span>
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-bold text-[#0F172A]">
              {oc.horario.referencia} · {fechaTxt.charAt(0).toUpperCase() + fechaTxt.slice(1)}
            </p>
            <p className="text-[#334155]">
              Horario: {oc.horario.franja} · Profesor: {oc.horario.profesor || 'Por asignar'}
            </p>
            <span
              className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                reg?.estado === 'Cancelada' ? 'bg-[#FEE2E2] text-[#991B1B]' : reg?.estado === 'Reagendada' ? 'bg-[#FEF3C7] text-[#92400E]' : 'bg-[#DBEAFE] text-[#1D4ED8]'
              }`}
            >
              Estado: {reg ? reg.estado : 'Agendada'}
              {reg?.estado === 'Reagendada' && reg.nueva_fecha ? ` → ${reg.nueva_fecha} ${reg.nueva_hora || ''}` : ''}
            </span>
          </div>
        </div>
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

  const pillAsistencia = (e) => {
    const t = String(e || '').toLowerCase();
    if (t.includes('asisti')) return 'bg-[#DCFCE7] text-[#166534]';
    if (t.includes('falt')) return 'bg-[#FEE2E2] text-[#991B1B]';
    if (t.includes('retard')) return 'bg-[#FEF3C7] text-[#92400E]';
    return 'bg-[#E0F2FE] text-[#075985]';
  };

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
          {/* ===== Encabezado del alumno ===== */}
          <div className="cobot-card relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0A1B45] via-[#0B3AA8] to-[#0057FF] p-6 text-white shadow-xl shadow-[#0057FF]/20 md:p-8">
            <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10" />
            <div className="pointer-events-none absolute -bottom-24 right-28 h-52 w-52 rounded-full bg-[#38BDF8]/20" />
            <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-5">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl font-extrabold text-white ring-4 ring-white/30">
                  {inicialesAlumno}
                </div>
                <div>
                  <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#E0F2FE]">
                    Expediente académico
                  </span>
                  <h2 style={{ color: '#FFFFFF' }} className="mt-1 text-2xl font-extrabold md:text-3xl">
                    {alumno?.nombre || 'Alumno Cobot'}
                  </h2>
                  <p className="mt-1 text-xs text-[#C7D6F7]">
                    Matrícula {matriculaInterna} · Nacimiento: {edadTexto}
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex w-fit items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold ${
                  (alumno?.estado || 'Activo').toLowerCase() === 'activo' ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#FEE2E2] text-[#991B1B]'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-current" />
                Cuenta {(alumno?.estado || 'Activo').toLowerCase()}
              </span>
            </div>
            <div className="relative mt-5 flex flex-wrap gap-2 text-xs font-semibold">
              {[
                ['Rama', cursoReal?.rama || 'Por asignar'],
                ['Curso', cursoReal?.nombre || grupoReal?.curso || 'Por asignar'],
                ['Nivel', alumno?.nivel || cursoReal?.nivel || 'Spark'],
                ['Grupo', nombreGrupo],
              ].map(([k, v]) => (
                <span key={k} className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-white">
                  <span className="text-[#9DC3FF]">{k}:</span> {v}
                </span>
              ))}
            </div>
          </div>

          {/* ===== Indicadores ===== */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { t: 'Asistencia', v: `${alumno?.asistencia ?? 0}%`, d: 'M22 11.08V12a10 10 0 1 1-5.93-9.14 M22 4 12 14.01l-3-3', c: 'from-[#22C55E] to-[#15803D]', bg: 'bg-[#F0FDF4]', tx: 'text-[#15803D]' },
              { t: 'Puntos', v: `${alumno?.puntos ?? 0} pts`, d: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z', c: 'from-[#FBBF24] to-[#D97706]', bg: 'bg-[#FFFBEB]', tx: 'text-[#B45309]' },
              { t: 'Progreso general', v: `${progresoGeneral}%`, d: 'M3 3v18h18 M7 14l4-4 4 4 5-6', c: 'from-[#38BDF8] to-[#0057FF]', bg: 'bg-[#EFF6FF]', tx: 'text-[#0057FF]', barra: progresoGeneral },
              { t: 'Ranking', v: `#${posicionRanking}`, d: 'M8 21h8 M12 17v4 M7 4h10v5a5 5 0 0 1-10 0V4z M17 5h3v2a3 3 0 0 1-3 3 M7 5H4v2a3 3 0 0 0 3 3', c: 'from-[#A78BFA] to-[#6D28D9]', bg: 'bg-[#F5F3FF]', tx: 'text-[#6D28D9]' },
            ].map((k) => (
              <div key={k.t} className={`cobot-card group rounded-2xl border border-[#E5E9F2] ${k.bg} p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#475569]">{k.t}</span>
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${k.c} text-white shadow transition group-hover:scale-110`}>
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={k.d} /></svg>
                  </span>
                </div>
                <p className={`mt-2 text-3xl font-extrabold ${k.tx}`}>{k.v}</p>
                {k.barra != null && (
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white">
                    <div className={`h-full rounded-full bg-gradient-to-r ${k.c} transition-all duration-700`} style={{ width: `${k.barra}%` }} />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* ===== Cuenta y curso ===== */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="cobot-card overflow-hidden rounded-2xl border border-[#E5E9F2] bg-white shadow-sm transition hover:shadow-md">
              <div className="h-1.5 bg-gradient-to-r from-[#0057FF] to-[#38BDF8]" />
              <div className="space-y-2 p-5">
                <h3 style={{ color: '#0F172A' }} className="text-sm font-bold uppercase tracking-wide text-[#0057FF]">Mi cuenta</h3>
                <p className="text-[11px] text-[#64748B]">Creada y gestionada por Administración</p>
                <dl className="space-y-1.5 text-sm">
                  <div className="flex justify-between gap-3 border-b border-dashed border-[#E2E8F0] pb-1.5"><dt className="text-[#64748B]">Usuario</dt><dd className="truncate font-semibold">{usuarioCuenta}</dd></div>
                  <div className="flex justify-between gap-3 border-b border-dashed border-[#E2E8F0] pb-1.5"><dt className="text-[#64748B]">Contraseña</dt><dd className="font-semibold">••••••••</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#64748B]">Estado</dt><dd className={`font-bold ${(alumno?.estado || 'Activo').toLowerCase() === 'activo' ? 'text-[#166534]' : 'text-[#991B1B]'}`}>{(alumno?.estado || 'Activo').toUpperCase()}</dd></div>
                </dl>
                {!soloLectura && (
                  <p className="rounded-lg bg-[#F1F5F9] p-2 text-[11px] text-[#64748B]">¿Olvidaste tu contraseña? Usa “Olvidé mi contraseña” al iniciar sesión o pide ayuda a Administración.</p>
                )}
              </div>
            </div>

            <div className="cobot-card overflow-hidden rounded-2xl border border-[#E5E9F2] bg-white shadow-sm transition hover:shadow-md">
              <div className="h-1.5 bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8]" />
              <div className="space-y-2 p-5">
                <h3 style={{ color: '#0F172A' }} className="text-sm font-bold uppercase tracking-wide text-[#6D28D9]">Mi curso</h3>
                <p className="text-[11px] text-[#64748B]">Curso inscrito y módulo actual</p>
                <dl className="space-y-1.5 text-sm">
                  <div className="flex justify-between gap-3 border-b border-dashed border-[#E2E8F0] pb-1.5"><dt className="text-[#64748B]">Curso</dt><dd className="font-semibold">{cursoReal?.nombre || grupoReal?.curso || 'Por asignar'}</dd></div>
                  <div className="flex justify-between gap-3 border-b border-dashed border-[#E2E8F0] pb-1.5"><dt className="text-[#64748B]">Módulo en curso</dt><dd className="text-right font-bold text-[#0057FF]">{moduloActual.titulo}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[#64748B]">Módulos completados</dt><dd className="font-semibold">{modulosCompletados.length} de {modulosConDetalle.length}</dd></div>
                </dl>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* ===== Módulos ===== */}
            <div className="cobot-card space-y-4 rounded-2xl border border-[#E5E9F2] bg-white p-6 shadow-sm">
              <h3 style={{ color: '#0F172A' }} className="text-base font-bold">Progreso por módulo</h3>
              {modulosConDetalle.length === 0 && (
                <p className="rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
                  Tu curso todavía no tiene módulos registrados por Administración.
                </p>
              )}
              <ol className="space-y-0">
                {modulosConDetalle.map((mod, i) => {
                  const hecho = mod.estatus === 'Completado';
                  const curso = mod.estatus === 'En curso';
                  return (
                    <li key={mod.id} className="relative flex gap-3 pb-4 last:pb-0">
                      {i < modulosConDetalle.length - 1 && <span className="absolute left-[15px] top-8 h-[calc(100%-1.5rem)] w-0.5 bg-[#E2E8F0]" />}
                      <span
                        className={`z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                          hecho ? 'bg-[#22C55E] text-white' : curso ? 'bg-[#0057FF] text-white ring-4 ring-[#0057FF]/20' : 'bg-[#E2E8F0] text-[#64748B]'
                        }`}
                      >
                        {hecho ? '✓' : i + 1}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 transition hover:border-[#0057FF]/40 hover:bg-white hover:shadow-sm">
                        <div className="flex items-center justify-between gap-2 text-xs font-bold">
                          <span className="truncate text-[#0F172A]">{mod.titulo}</span>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${hecho ? 'bg-[#DCFCE7] text-[#166534]' : curso ? 'bg-[#DBEAFE] text-[#1D4ED8]' : 'bg-[#E2E8F0] text-[#475569]'}`}>
                            {mod.estatus} · {mod.pct}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ${hecho ? 'bg-gradient-to-r from-[#22C55E] to-[#15803D]' : 'bg-gradient-to-r from-[#38BDF8] to-[#0057FF]'}`}
                            style={{ width: `${mod.pct}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-[#475569]">
                          {(() => {
                            const rm = reportesAlumno.find((r) => r.tipo === 'Por módulo' && r.modulo === mod.titulo);
                            return rm ? `Resultado del reporte: ${rm.calificacion}` : `Avance estimado: ${mod.pct}%`;
                          })()}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* ===== Asistencia y clases ===== */}
            <div className="cobot-card space-y-4 rounded-2xl border border-[#E5E9F2] bg-white p-6 shadow-sm">
              <h3 style={{ color: '#0F172A' }} className="text-base font-bold">Asistencia y próximas clases</h3>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#64748B]">Registro de asistencias ({alumno?.asistencia ?? 0}%)</p>
                {asistenciasAlumno.length > 0 ? (
                  asistenciasAlumno.slice(0, 10).map((as) => (
                    <div key={as.id} className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs transition hover:bg-white hover:shadow-sm">
                      <span className="font-semibold text-[#0F172A]">
                        {as.fecha}
                        {as.progreso != null && <span className="ml-2 font-normal text-[#64748B]">avance {as.progreso}%</span>}
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 font-bold ${pillAsistencia(as.estado)}`}>{as.estado}</span>
                    </div>
                  ))
                ) : (
                  <p className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#334155]">
                    Porcentaje de asistencia: {alumno?.asistencia ?? 0}%.
                  </p>
                )}
              </div>

              <div className="space-y-2 pt-2">
                <p className="text-xs font-semibold text-[#64748B]">Próximas clases</p>
                {clasesAlumno.length === 0 && (
                  <p className="rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#64748B]">Aún no tienes clases programadas.</p>
                )}
                {clasesAlumno.map((oc) => tarjetaClase(oc))}
              </div>
            </div>
          </div>

          {/* ===== Reportes ===== */}
          <div className="cobot-card space-y-4 rounded-2xl border border-[#E5E9F2] bg-white p-6 shadow-sm">
            <h3 style={{ color: '#0F172A' }} className="text-base font-bold">Reportes y evaluaciones de mi profesor</h3>

            {reportesAlumno.length > 0 ? (
              <div className="grid gap-4 lg:grid-cols-2">
                {reportesAlumno.map((rep) => (
                  <div key={rep.id} className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 transition hover:-translate-y-0.5 hover:bg-white hover:shadow-md">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-[#0F172A]">
                          {rep.tipo === 'Por módulo' ? `Reporte por módulo · ${rep.modulo || ''}` : 'Reporte mensual'}
                        </p>
                        <p className="text-[11px] text-[#64748B]">{rep.periodo || ''}{rep.profesor ? ` · Prof. ${rep.profesor}` : ''}</p>
                      </div>
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0057FF] to-[#38BDF8] text-sm font-extrabold text-white shadow">
                        {String(rep.calificacion || '—').split('/')[0]}
                      </span>
                    </div>
                    <div className="space-y-2 text-xs">
                      <p className="rounded-lg border-l-4 border-[#22C55E] bg-[#F0FDF4] p-2 text-[#334155]"><span className="font-bold text-[#166534]">Fortalezas:</span> {rep.fortalezas || 'Sin comentarios.'}</p>
                      <p className="rounded-lg border-l-4 border-[#F59E0B] bg-[#FFFBEB] p-2 text-[#334155]"><span className="font-bold text-[#92400E]">Áreas de oportunidad:</span> {rep.areasOportunidad || 'Sin comentarios.'}</p>
                      <p className="rounded-lg border-l-4 border-[#0057FF] bg-[#EFF6FF] p-2 text-[#334155]"><span className="font-bold text-[#1D4ED8]">Recomendaciones:</span> {rep.recomendaciones || rep.observaciones || 'Sin comentarios.'}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => descargarReportePdf(rep)}
                      className="rounded-lg border border-[#0057FF]/30 bg-[#E0F2FE] px-3 py-1.5 text-xs font-bold text-[#0057FF] transition hover:-translate-y-0.5 hover:bg-[#BAE6FD] hover:shadow"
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
                <p className="text-xs font-semibold text-[#64748B]">Evaluaciones registradas por el profesor</p>
                {evaluacionesAlumno.map((ev) => (
                  <div key={ev.id} className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs transition hover:shadow-sm">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FEF3C7] text-sm font-extrabold text-[#92400E]">{String(ev.calificacion).split('/')[0]}</span>
                    <div>
                      <p className="font-bold text-[#0F172A]">{ev.rubro}</p>
                      <p className="text-[#475569]">{ev.comentario || 'Sin observación adicional'}</p>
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
          <div className="cobot-card relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#2E0A7A] via-[#5B21B6] to-[#0057FF] p-6 text-white shadow-xl shadow-[#5B21B6]/20 md:p-8">
            <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10" />
            <div className="pointer-events-none absolute -bottom-24 right-32 h-52 w-52 rounded-full bg-[#38BDF8]/20" />
            <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div>
                <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#EDE9FE]">
                  Periodo activo: {periodoRanking}
                </span>
                <h2 style={{ color: '#FFFFFF' }} className="mt-2 text-2xl font-extrabold md:text-3xl">
                  Puntos, insignias y ranking
                </h2>
                <p className="mt-1 text-xs text-[#DDD6FE]">Así vas, {alumno?.nombre}. ¡Sigue sumando puntos!</p>
              </div>
              <div className="flex gap-3">
                <div className="min-w-[96px] rounded-2xl border border-white/20 bg-white/15 px-5 py-3 text-center">
                  <p className="text-3xl font-extrabold">#{posicionRanking}</p>
                  <p className="text-[11px] text-[#DDD6FE]">Mi posición</p>
                </div>
                <div className="min-w-[96px] rounded-2xl border border-white/20 bg-white/15 px-5 py-3 text-center">
                  <p className="text-3xl font-extrabold">{alumno?.puntos ?? 0}</p>
                  <p className="text-[11px] text-[#DDD6FE]">Puntos</p>
                </div>
                <div className="min-w-[96px] rounded-2xl border border-white/20 bg-white/15 px-5 py-3 text-center">
                  <p className="text-3xl font-extrabold">{insigniasAlumno.length}</p>
                  <p className="text-[11px] text-[#DDD6FE]">Insignias</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
            <div className="cobot-card space-y-3 rounded-2xl border border-[#E5E9F2] bg-white p-6 shadow-sm lg:col-span-3">
              <h3 style={{ color: '#0F172A' }} className="text-base font-bold">Tabla de posiciones</h3>
              <div className="space-y-2">
                {ranking.filter((alum) => alum.posicion <= 10 || alum.es_mio).map((alum) => {
                  const medalla =
                    alum.posicion === 1 ? 'from-[#FDE047] to-[#F59E0B] text-[#78350F]'
                    : alum.posicion === 2 ? 'from-[#E2E8F0] to-[#94A3B8] text-[#1E293B]'
                    : alum.posicion === 3 ? 'from-[#FDBA74] to-[#C2410C] text-white'
                    : 'from-[#F1F5F9] to-[#E2E8F0] text-[#475569]';
                  return (
                    <div
                      key={alum.posicion}
                      className={`flex items-center justify-between rounded-xl border p-3 text-sm transition hover:-translate-y-0.5 hover:shadow-sm ${
                        alum.es_mio ? 'border-[#0057FF]/40 bg-[#EFF6FF]' : 'border-[#E2E8F0] bg-[#F8FAFC]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br text-sm font-extrabold shadow-sm ${medalla}`}>
                          {alum.posicion}
                        </span>
                        <div>
                          <p className="font-bold text-[#0F172A]">
                            {alum.nombre}
                            {alum.es_mio && <span className="ml-2 rounded-full bg-[#0057FF] px-2 py-0.5 text-[10px] font-bold text-white">tú</span>}
                          </p>
                          <p className="text-[11px] text-[#64748B]">{alum.grupo || 'Sin grupo'}</p>
                        </div>
                      </div>
                      <span className="rounded-full bg-white px-3 py-1 font-extrabold text-[#0057FF] shadow-sm">{alum.puntos ?? 0} pts</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="cobot-card space-y-3 rounded-2xl border border-[#E5E9F2] bg-white p-6 shadow-sm lg:col-span-2">
              <h3 style={{ color: '#0F172A' }} className="text-base font-bold">Detalle de mis puntos</h3>
              {detallePuntos.length > 0 ? (
                <div className="space-y-2">
                  {detallePuntos.map((dp) => (
                    <div key={dp.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs">
                      <span className="font-medium text-[#0F172A]">{dp.motivo}</span>
                      <span className="shrink-0 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 font-bold text-[#166534]">+{dp.puntos} pts</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#334155]">Total acumulado actual: {alumno?.puntos ?? 0} pts.</p>
              )}
            </div>
          </div>

          <div className="cobot-card space-y-4 rounded-2xl border border-[#E5E9F2] bg-white p-6 shadow-sm">
            <h3 style={{ color: '#0F172A' }} className="text-base font-bold">Insignias obtenidas ({insigniasAlumno.length})</h3>
            {insigniasAlumno.length === 0 ? (
              <p className="rounded-xl bg-[#F8FAFC] p-4 text-xs text-[#475569]">
                Aún no hay insignias otorgadas para este alumno; aparecerán aquí cuando el profesor o administración las asigne.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {insigniasAlumno.map((ins) => (
                  <div key={ins.id} className="flex items-start gap-3 rounded-2xl border border-[#FDE68A] bg-gradient-to-br from-[#FFFBEB] to-white p-4 text-xs transition hover:-translate-y-1 hover:shadow-md">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FDE047] to-[#F59E0B] text-white shadow ring-4 ring-[#FEF3C7]">
                      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#0F172A]">{ins.insignia}</p>
                      <span className="inline-block rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#92400E]">+{ins.puntos || 0} pts</span>
                      <p className="mt-1 text-[#475569]">{ins.criterio || 'Logro alcanzado en actividades de Cobot Academy'}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {seccion === 'materiales' && (
        <div className="space-y-6">
          <div className="cobot-card relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#064E5C] via-[#0E7490] to-[#0057FF] p-6 text-white shadow-xl shadow-[#0E7490]/20 md:p-8">
            <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10" />
            <div className="pointer-events-none absolute -bottom-24 right-32 h-52 w-52 rounded-full bg-[#38BDF8]/20" />
            <div className="relative">
              <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#CFFAFE]">Recursos de estudio</span>
              <h2 style={{ color: '#FFFFFF' }} className="mt-2 text-2xl font-extrabold md:text-3xl">Materiales disponibles</h2>
              <p className="mt-1 text-xs text-[#CFFAFE]">Documentos, videos y recursos publicados por Cobot Academy.</p>
            </div>
          </div>
          {materialesGuardados.length === 0 && (
            <p className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-6 text-center text-sm text-[#64748B]">Todavía no hay materiales publicados para tu curso.</p>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {materialesGuardados.map((m) => {
              const t = String(m.tipo || '').toLowerCase();
              const esVideo = t.includes('vid');
              const esDoc = t.includes('doc') || t.includes('pdf') || t.includes('arch');
              const color = esVideo ? 'from-[#F87171] to-[#DC2626]' : esDoc ? 'from-[#60A5FA] to-[#1D4ED8]' : 'from-[#34D399] to-[#059669]';
              const icono = esVideo ? 'M5 3l14 9-14 9V3z' : esDoc ? 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 13h8 M8 17h8' : 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71 M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71';
              return (
                <div key={m.id} className="cobot-card group flex flex-col justify-between gap-3 rounded-2xl border border-[#E5E9F2] bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg">
                  <div className="flex items-start gap-3">
                    <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${color} text-white shadow transition group-hover:scale-110`}>
                      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={icono} /></svg>
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#0F172A]">{m.titulo}</p>
                      <div className="mt-1 flex flex-wrap gap-1.5 text-[10px] font-bold">
                        <span className="rounded-full bg-[#E0F2FE] px-2 py-0.5 text-[#0057FF]">{m.tipo}</span>
                        <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[#475569]">{m.curso}</span>
                      </div>
                    </div>
                  </div>
                  {m.recurso && (
                    <a
                      href={urlSegura(m.recurso)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-[#0057FF] to-[#2F7BFF] px-3 py-2 text-xs font-bold text-white transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#0057FF]/30"
                    >
                      Abrir recurso ↗
                    </a>
                  )}
                </div>
              );
            })}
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