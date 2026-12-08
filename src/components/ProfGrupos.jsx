import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import { CARD, Encabezado, INPUT, Vacio } from './ui';
import ProfAviso from './ProfAviso';
import useMiProfesor, { diasNumero, listaMeses, mesActualValor } from './useMiProfesor';

export default function ProfGrupos() {
  const { cargando, correo, prof, grupos, alumnos, horarios } = useMiProfesor();
  const [mes, setMes] = useState(mesActualValor());
  const [asistencias, setAsistencias] = useState([]);
  const [muestras, setMuestras] = useState([]);
  const meses = useMemo(listaMeses, []);

  useEffect(() => {
    (async () => {
      const [a, m] = await Promise.all([
        supabase.from('asistencias_alumno').select('alumno, fecha'),
        supabase.from('clases_muestra').select('*').order('fecha'),
      ]);
      setAsistencias(a.data || []);
      setMuestras(m.data || []);
    })();
  }, []);

  const calc = useMemo(() => {
    if (!prof) return null;
    const [y, m] = mes.split('-').map(Number);
    const dias = new Date(y, m, 0).getDate();
    let programadas = 0;
    horarios.forEach((h) => {
      const d = diasNumero(h.dias);
      for (let i = 1; i <= dias; i++) if (d.includes(new Date(y, m - 1, i).getDay())) programadas++;
    });
    const mios = new Set(alumnos.map((a) => a.nombre));
    const registros = asistencias.filter((a) => (a.fecha || '').startsWith(mes) && mios.has(a.alumno));
    const fechas = new Set(registros.map((r) => r.fecha));
    const ms = muestras.filter((c) => c.profesor === prof.nombre);
    return { programadas, registros: registros.length, diasConClase: fechas.size, muestras: ms, muestrasMes: ms.filter((c) => (c.fecha || '').startsWith(mes)).length };
  }, [prof, mes, horarios, asistencias, alumnos, muestras]);

  if (!prof) return <ProfAviso cargando={cargando} correo={correo} />;

  return (
    <div className="space-y-6 text-[#0F172A]">
      <Encabezado titulo="Mis Grupos y Horarios" subtitulo="Grupos asignados, alumnos de cada uno, días y horas de clase y clases muestra que te corresponden." />

      <div className={`${CARD} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h3 className="text-base font-semibold">Clases por mes</h3><p className="text-xs text-[#475569]">Programadas según tu horario semanal y registradas con pase de lista.</p></div>
          <select className={`${INPUT} !w-auto`} value={mes} onChange={(e) => setMes(e.target.value)}>
            {meses.map((m) => <option key={m.valor} value={m.valor}>{m.etiqueta}</option>)}
          </select>
        </div>
        <div className="grid gap-3 sm:grid-cols-4">
          {[['Clases programadas', calc.programadas], ['Días con pase de lista', calc.diasConClase], ['Registros de asistencia', calc.registros], ['Clases muestra del mes', calc.muestrasMes]].map(([t, v]) => (
            <div key={t} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"><p className="text-xs text-[#475569]">{t}</p><p className="text-2xl font-bold text-[#0057FF]">{v}</p></div>
          ))}
        </div>
      </div>

      <div className={`${CARD} space-y-3`}>
        <h3 className="text-base font-semibold">Mis grupos ({grupos.length})</h3>
        {grupos.length === 0 && <Vacio>Administración aún no te asigna grupos.</Vacio>}
        {grupos.map((g) => {
          const hs = horarios.filter((h) => h.referencia === g.nombre);
          const lista = alumnos.filter((a) => (g.alumnos || []).includes(a.nombre));
          return (
            <div key={g.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm">
              <p className="font-bold">{g.nombre} · <span className="text-[#0057FF]">{g.curso || 'Sin curso'}</span></p>
              <div className="mt-2 grid gap-3 md:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase text-[#475569]">Horario</p>
                  {hs.length === 0 && <p className="text-xs text-[#64748B]">Sin horario asignado.</p>}
                  {hs.map((h) => <p key={h.id} className="text-xs text-[#334155]">🕒 {h.dias} · {h.franja} · {g.curso || 'Sin curso'}</p>)}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-[#475569]">Alumnos ({lista.length})</p>
                  {lista.length === 0 && <p className="text-xs text-[#64748B]">Sin alumnos.</p>}
                  {lista.map((a) => <p key={a.id} className="text-xs text-[#334155]">• {a.nombre} <span className="text-[#64748B]">({a.nivel || 'Sin nivel'} · avance {a.progreso ?? 0}%)</span></p>)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className={`${CARD} space-y-2`}>
        <h3 className="text-base font-semibold">Mis clases muestra</h3>
        {calc.muestras.length === 0 && <Vacio>No tienes clases muestra asignadas.</Vacio>}
        {calc.muestras.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm">
            <div><p className="font-semibold">{c.alumno} · {c.programa}</p><p className="text-xs text-[#475569]">{c.fecha} · {c.hora}</p></div>
            <span className="rounded-full bg-[#EAF1FF] px-3 py-1 text-xs font-semibold text-[#0041C4]">{c.estado}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
