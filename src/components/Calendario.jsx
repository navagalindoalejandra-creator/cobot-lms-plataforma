import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import { CARD, DIAS_SEMANA, Encabezado, INPUT } from './ui';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const sinAc = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const DOW = { domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6 };
const diasDe = (txt) => Object.keys(DOW).filter((d) => sinAc(txt).includes(d)).map((d) => DOW[d]);
const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const horaIni = (t) => (String(t || '').match(/\d{1,2}:\d{2}/) || ['99:99'])[0].padStart(5, '0');

/** modo "admin": ve todo. modo "profesor": solo lo suyo. */
export default function Calendario({ modo = 'admin' }) {
  const hoy = new Date();
  const [anio, setAnio] = useState(hoy.getFullYear());
  const [mes, setMes] = useState(hoy.getMonth());
  const [muestras, setMuestras] = useState([]);
  const [horarios, setHorarios] = useState([]);
  const [agenda, setAgenda] = useState([]);
  const [profesores, setProfesores] = useState([]);
  const [miNombre, setMiNombre] = useState('');
  const [fProf, setFProf] = useState('todos');
  const [fTipo, setFTipo] = useState('todos');
  const [sel, setSel] = useState(iso(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()));

  useEffect(() => {
    (async () => {
      const [m, h, a, p] = await Promise.all([
        supabase.from('clases_muestra').select('*'),
        supabase.from('horarios_clase').select('*'),
        supabase.from('clases_agenda').select('*'),
        supabase.from('profesores').select('id, nombre, email'),
      ]);
      setMuestras(m.data || []);
      setHorarios(h.data || []);
      setAgenda(a.data || []);
      setProfesores(p.data || []);
      if (modo === 'profesor') {
        const { data: u } = await supabase.auth.getUser();
        const correo = (u?.user?.email || '').toLowerCase();
        const mio = (p.data || []).find((x) => (x.email || '').toLowerCase() === correo);
        setMiNombre(mio?.nombre || '');
      }
    })();
  }, [modo]);

  const profFiltro = modo === 'profesor' ? miNombre : fProf === 'todos' ? '' : fProf;

  // Eventos del mes, agrupados por fecha
  const eventos = useMemo(() => {
    const mapa = {};
    const poner = (f, ev) => { (mapa[f] = mapa[f] || []).push(ev); };
    const dias = new Date(anio, mes + 1, 0).getDate();
    const ok = (prof) => (modo === 'profesor' ? !!miNombre && prof === miNombre : !profFiltro || (prof || '') === profFiltro);

    if (fTipo !== 'clases') {
      muestras.filter((c) => c.fecha && ok(c.profesor) && c.estado !== 'Cancelada').forEach((c) =>
        poner(c.fecha, { tipo: 'muestra', hora: c.hora, titulo: `Clase muestra · ${c.alumno}`, detalle: `${c.programa} · ${c.profesor || 'Por asignar'} · ${c.estado}` })
      );
    }
    if (fTipo !== 'muestras') {
      horarios.filter((h) => ok(h.profesor)).forEach((h) => {
        const dows = diasDe(h.dias);
        for (let d = 1; d <= dias; d++) {
          if (!dows.includes(new Date(anio, mes, d).getDay())) continue;
          const f = iso(anio, mes, d);
          const canceladas = agenda.filter((a) => a.horario_id === h.id && a.fecha === f && a.estado !== 'Reagendada');
          const reag = agenda.filter((a) => a.horario_id === h.id && a.fecha === f && a.estado === 'Reagendada');
          poner(f, {
            tipo: 'clase', hora: h.franja, titulo: h.referencia,
            detalle: `${h.profesor || 'Por asignar'}${canceladas.length ? ` · ${canceladas.length} cancelación(es)` : ''}${reag.length ? ` · ${reag.length} reagendada(s)` : ''}`,
          });
        }
      });
    }
    Object.values(mapa).forEach((l) => l.sort((a, b) => horaIni(a.hora).localeCompare(horaIni(b.hora))));
    return mapa;
  }, [muestras, horarios, agenda, anio, mes, profFiltro, fTipo]);

  const primero = new Date(anio, mes, 1).getDay();
  const offset = (primero + 6) % 7; // semana inicia en lunes
  const totalDias = new Date(anio, mes + 1, 0).getDate();
  const celdas = [...Array(offset).fill(null), ...Array.from({ length: totalDias }, (_, i) => i + 1)];
  const mover = (n) => {
    const d = new Date(anio, mes + n, 1);
    setAnio(d.getFullYear());
    setMes(d.getMonth());
  };
  const estilo = { muestra: 'bg-[#FEF3C7] text-[#92400E]', clase: 'bg-[#E0F2FE] text-[#0057FF]' };
  const delDia = eventos[sel] || [];

  return (
    <div className="space-y-6 text-[#0F172A]">
      <Encabezado
        titulo={modo === 'profesor' ? 'Mi Calendario' : 'Calendario'}
        subtitulo="Clases muestra reservadas (amarillo) y horarios de grupos de los profesores (azul)."
      />
      <div className={`${CARD} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button type="button" className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-sm font-bold" onClick={() => mover(-1)}>‹</button>
            <h3 className="min-w-[10rem] text-center text-lg font-semibold">{MESES[mes]} {anio}</h3>
            <button type="button" className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-sm font-bold" onClick={() => mover(1)}>›</button>
            <button type="button" className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs font-semibold" onClick={() => { setAnio(hoy.getFullYear()); setMes(hoy.getMonth()); setSel(iso(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())); }}>Hoy</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {modo === 'admin' && (
              <select className={`${INPUT} !w-auto`} value={fProf} onChange={(e) => setFProf(e.target.value)}>
                <option value="todos">Todos los profesores</option>
                {profesores.map((p) => <option key={p.id} value={p.nombre}>{p.nombre}</option>)}
              </select>
            )}
            <select className={`${INPUT} !w-auto`} value={fTipo} onChange={(e) => setFTipo(e.target.value)}>
              <option value="todos">Todo</option>
              <option value="muestras">Solo clases muestra</option>
              <option value="clases">Solo horarios de grupos</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-[#475569]">
          {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => <div key={d}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {celdas.map((d, i) => {
            if (!d) return <div key={`v${i}`} />;
            const f = iso(anio, mes, d);
            const ev = eventos[f] || [];
            const esHoy = f === iso(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
            return (
              <button
                key={f}
                type="button"
                onClick={() => setSel(f)}
                className={`min-h-[72px] rounded-lg border p-1 text-left align-top transition ${sel === f ? 'border-[#0057FF] bg-[#EAF1FF]' : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]'}`}
              >
                <span className={`text-xs font-bold ${esHoy ? 'rounded-full bg-[#0057FF] px-1.5 py-0.5 text-white' : ''}`}>{d}</span>
                <div className="mt-1 space-y-0.5">
                  {ev.slice(0, 2).map((e, k) => (
                    <div key={k} className={`truncate rounded px-1 text-[10px] font-semibold ${estilo[e.tipo]}`}>{horaIni(e.hora) !== '99:99' ? horaIni(e.hora) : ''} {e.titulo}</div>
                  ))}
                  {ev.length > 2 && <div className="text-[10px] text-[#64748B]">+{ev.length - 2} más</div>}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className={`${CARD} space-y-2`}>
        <h3 className="text-base font-semibold">Agenda del {sel}</h3>
        {modo === 'profesor' && !miNombre && (
          <p className="text-sm text-amber-600">No encontré tu nombre en la lista de profesores (se compara por correo). Pídele a administración que registre tu correo.</p>
        )}
        {delDia.length === 0 && <p className="text-sm text-[#64748B]">Sin actividades este día.</p>}
        {delDia.map((e, i) => (
          <div key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm">
            <div>
              <p className="font-semibold">{e.titulo}</p>
              <p className="text-xs text-[#475569]">{e.detalle}</p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${estilo[e.tipo]}`}>{e.hora || 'Sin hora'}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
