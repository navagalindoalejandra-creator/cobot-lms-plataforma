import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import { BTN, CARD, Encabezado, INPUT, LABEL, Vacio, useToast } from './ui';
import ProfAviso from './ProfAviso';
import useMiProfesor from './useMiProfesor';

const ESTADOS = ['Asistió', 'Retardo', 'Justificada', 'Faltó'];
const COLOR = { Asistió: 'bg-[#DCFCE7] text-[#166534]', Retardo: 'bg-[#FEF3C7] text-[#92400E]', Justificada: 'bg-[#E0F2FE] text-[#0057FF]', Faltó: 'bg-[#FEE2E2] text-[#991B1B]' };
const hoyISO = () => new Date().toISOString().slice(0, 10);

export default function ProfAsistencia() {
  const { cargando, correo, prof, grupos, alumnos, recargar } = useMiProfesor();
  const [grupoId, setGrupoId] = useState('');
  const [fecha, setFecha] = useState(hoyISO());
  const [filas, setFilas] = useState({});
  const [historial, setHistorial] = useState([]);
  const [notificar, toast] = useToast();

  const cargarHistorial = async () => {
    const { data } = await supabase.from('asistencias_alumno').select('*').order('fecha', { ascending: false }).order('id', { ascending: false });
    setHistorial(data || []);
  };
  useEffect(() => { cargarHistorial(); }, []);
  useEffect(() => { if (!grupoId && grupos.length) setGrupoId(String(grupos[0].id)); }, [grupos]);

  const grupo = grupos.find((g) => String(g.id) === String(grupoId));
  const lista = useMemo(() => (grupo ? alumnos.filter((a) => (grupo.alumnos || []).includes(a.nombre)) : []), [grupo, alumnos]);

  // Prellena la hoja con lo ya registrado ese día (para poder corregir) o con valores por defecto
  useEffect(() => {
    const nuevo = {};
    lista.forEach((a) => {
      const ya = historial.find((h) => String(h.alumno_id) === String(a.id) && h.fecha === fecha);
      nuevo[a.id] = { estado: ya?.estado || 'Asistió', progreso: ya?.progreso ?? a.progreso ?? 0 };
    });
    setFilas(nuevo);
  }, [lista, fecha, historial]);

  const mios = new Set(alumnos.map((a) => String(a.id)));
  const recientes = historial.filter((h) => mios.has(String(h.alumno_id))).slice(0, 20);

  const aplicarATodos = (estado) => setFilas((f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, { ...v, estado }])));

  const guardar = async (e) => {
    e.preventDefault();
    if (!lista.length) return;
    for (const a of lista) {
      const f = filas[a.id];
      const progreso = Math.min(100, Math.max(0, Number(f.progreso) || 0));
      const ya = historial.find((h) => String(h.alumno_id) === String(a.id) && h.fecha === fecha);
      const { error } = ya
        ? await supabase.from('asistencias_alumno').update({ estado: f.estado, progreso }).eq('id', ya.id)
        : await supabase.from('asistencias_alumno').insert([{ alumno_id: String(a.id), alumno: a.nombre, fecha, estado: f.estado, progreso }]);
      if (error) return notificar(`No se pudo guardar la asistencia de ${a.nombre}: ${error.message}`);
    }
    // Recalcula el % de asistencia real de cada alumno y su avance
    const { data: todas } = await supabase.from('asistencias_alumno').select('alumno_id, estado');
    for (const a of lista) {
      const suyas = (todas || []).filter((h) => String(h.alumno_id) === String(a.id));
      const presentes = suyas.filter((h) => h.estado === 'Asistió' || h.estado === 'Retardo').length;
      const justificadas = suyas.filter((h) => h.estado === 'Justificada').length;
      const base = suyas.length - justificadas;
      const asistencia = base > 0 ? Math.round((presentes / base) * 100) : 100;
      await supabase.from('alumnos').update({ asistencia, progreso: Math.min(100, Math.max(0, Number(filas[a.id].progreso) || 0)) }).eq('id', a.id);
    }
    notificar(`Asistencia y avance del ${fecha} guardados para ${lista.length} alumno(s).`);
    await cargarHistorial();
    recargar();
  };

  if (!prof) return <ProfAviso cargando={cargando} correo={correo} />;

  return (
    <div className="space-y-6 text-[#0F172A]">
      {toast}
      <Encabezado titulo="Asistencia y Avance" subtitulo="Pasa lista por clase: elige tu grupo y la fecha, marca a cada alumno y actualiza su avance (%) en la misma hoja." />

      <form onSubmit={guardar} className={`${CARD} space-y-4`}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className={LABEL}>Grupo</label>
            <select className={INPUT} value={grupoId} onChange={(e) => setGrupoId(e.target.value)}>
              {grupos.length === 0 && <option value="">Sin grupos asignados</option>}
              {grupos.map((g) => <option key={g.id} value={g.id}>{g.nombre} · {g.curso || 'Sin curso'}</option>)}
            </select>
          </div>
          <div>
            <label className={LABEL}>Fecha de la clase</label>
            <input type="date" className={INPUT} value={fecha} max={hoyISO()} onChange={(e) => setFecha(e.target.value)} />
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <span className="text-xs font-semibold text-[#475569]">Marcar a todos:</span>
            {ESTADOS.slice(0, 2).map((s) => <button key={s} type="button" onClick={() => aplicarATodos(s)} className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs font-semibold hover:bg-[#F8FAFC]">{s}</button>)}
          </div>
        </div>

        {lista.length === 0 ? <Vacio>Este grupo no tiene alumnos.</Vacio> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#475569]"><th className="px-3 py-2">Alumno</th><th className="px-3 py-2">Asistencia</th><th className="px-3 py-2">Avance del curso (%)</th></tr></thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {lista.map((a) => (
                  <tr key={a.id}>
                    <td className="px-3 py-2.5 font-semibold">{a.nombre}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {ESTADOS.map((s) => (
                          <button key={s} type="button" onClick={() => setFilas({ ...filas, [a.id]: { ...filas[a.id], estado: s } })}
                            className={`rounded-full border px-3 py-1 text-xs font-semibold ${filas[a.id]?.estado === s ? `${COLOR[s]} border-transparent ring-2 ring-[#0057FF]/40` : 'border-[#CBD5E1] bg-white text-[#475569]'}`}>{s}</button>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <input type="number" min="0" max="100" className={`${INPUT} !w-24`} value={filas[a.id]?.progreso ?? 0} onChange={(e) => setFilas({ ...filas, [a.id]: { ...filas[a.id], progreso: e.target.value } })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <button type="submit" className={BTN} disabled={!lista.length}>Guardar asistencia y avance</button>
        <p className="text-xs text-[#64748B]">Si ya pasaste lista ese día, la hoja muestra lo registrado y al guardar se corrige (no se duplica). Las faltas justificadas no bajan el porcentaje.</p>
      </form>

      <div className={`${CARD} space-y-2`}>
        <h3 className="text-base font-semibold">Últimos pases de lista</h3>
        {recientes.length === 0 && <Vacio>Aún no hay registros.</Vacio>}
        {recientes.map((h) => (
          <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] py-2 text-sm last:border-0">
            <span className="font-semibold">{h.alumno}</span>
            <span className="text-xs text-[#475569]">{h.fecha} · avance {h.progreso ?? 0}% <span className={`ml-2 rounded-full px-2.5 py-0.5 font-semibold ${COLOR[h.estado] || ''}`}>{h.estado}</span></span>
          </div>
        ))}
      </div>
    </div>
  );
}
