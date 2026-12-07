import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { BTN, BTN_SEC, CARD, Encabezado, INPUT, LABEL, MINI_DEL, MINI_EDIT, Vacio, confirmar, useToast } from './ui';

export default function AdminPuntos() {
  const [reglas, setReglas] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [alumnos, setAlumnos] = useState([]);
  const [form, setForm] = useState({ regla: '', puntos: 10 });
  const [editId, setEditId] = useState(null);
  const [manual, setManual] = useState({ alumno: '', motivo: '', puntos: 10 });
  const [notificar, toast] = useToast();

  const cargar = async () => {
    const [r, h, a] = await Promise.all([
      supabase.from('reglas_puntos').select('*').order('id'),
      supabase.from('puntos_historial').select('*').order('id', { ascending: false }).limit(15),
      supabase.from('alumnos').select('id, nombre, puntos').order('nombre'),
    ]);
    setReglas(r.data || []);
    setHistorial(h.data || []);
    setAlumnos(a.data || []);
  };
  useEffect(() => { cargar(); }, []);

  const guardarRegla = async (e) => {
    e.preventDefault();
    if (!form.regla.trim()) return;
    const fila = { regla: form.regla.trim(), puntos: Number(form.puntos) || 0 };
    const { error } =
      editId !== null
        ? await supabase.from('reglas_puntos').update(fila).eq('id', editId)
        : await supabase.from('reglas_puntos').insert([fila]);
    if (error) return notificar(`No se pudo guardar la regla: ${error.message}`);
    notificar(editId !== null ? 'Regla actualizada.' : 'Regla agregada.');
    setEditId(null);
    setForm({ regla: '', puntos: 10 });
    cargar();
  };

  const eliminarRegla = async (r) => {
    const ok = await confirmar({
      titulo: `¿Eliminar la regla "${r.regla}"?`,
      mensaje: 'Los puntos ya otorgados a los alumnos no cambian.',
    });
    if (!ok) return;
    const { error } = await supabase.from('reglas_puntos').delete().eq('id', r.id);
    if (error) return notificar(`No se pudo eliminar: ${error.message}`);
    if (editId === r.id) { setEditId(null); setForm({ regla: '', puntos: 10 }); }
    notificar('Regla eliminada.');
    cargar();
  };

  const otorgar = async (e) => {
    e.preventDefault();
    const al = alumnos.find((a) => String(a.id) === String(manual.alumno));
    const pts = Number(manual.puntos) || 0;
    if (!al || !pts) return notificar('Elige un alumno y una cantidad de puntos distinta de 0.', 'error');
    const { error } = await supabase.from('puntos_historial').insert([
      { alumno_id: String(al.id), alumno: al.nombre, motivo: manual.motivo || 'Puntos otorgados por administración', puntos: pts },
    ]);
    if (error) return notificar(`No se pudo registrar: ${error.message}`);
    await supabase.from('alumnos').update({ puntos: Math.max(0, (Number(al.puntos) || 0) + pts) }).eq('id', al.id);
    notificar(`${pts > 0 ? '+' : ''}${pts} pts para ${al.nombre}.`);
    setManual({ alumno: '', motivo: '', puntos: 10 });
    cargar();
  };

  const eliminarMov = async (m) => {
    const ok = await confirmar({
      titulo: '¿Eliminar este movimiento de puntos?',
      mensaje: `${m.alumno}: ${m.puntos > 0 ? '+' : ''}${m.puntos} pts (${m.motivo || 'sin motivo'}). Se restarán del total del alumno.`,
    });
    if (!ok) return;
    const { error } = await supabase.from('puntos_historial').delete().eq('id', m.id);
    if (error) return notificar(`No se pudo eliminar: ${error.message}`);
    const al = alumnos.find((a) => String(a.id) === String(m.alumno_id));
    if (al) await supabase.from('alumnos').update({ puntos: Math.max(0, (Number(al.puntos) || 0) - m.puntos) }).eq('id', al.id);
    notificar('Movimiento eliminado.');
    cargar();
  };

  return (
    <div className="space-y-6 text-[#0F172A]">
      {toast}
      <Encabezado
        titulo="Sistema de Puntos"
        subtitulo="Define cuántos puntos vale cada logro y otorga puntos manualmente cuando sea necesario."
      />

      <form onSubmit={guardarRegla} className={`${CARD} space-y-4`}>
        <h3 className="text-base font-semibold">{editId !== null ? 'Editar regla' : 'Nueva regla de puntos'}</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_160px]">
          <div>
            <label className={LABEL}>Regla *</label>
            <input className={INPUT} required value={form.regla} onChange={(e) => setForm({ ...form, regla: e.target.value })} placeholder="Ej. Participación destacada" />
          </div>
          <div>
            <label className={LABEL}>Puntos</label>
            <input type="number" className={INPUT} value={form.puntos} onChange={(e) => setForm({ ...form, puntos: e.target.value })} />
          </div>
        </div>
        <div className="flex gap-2">
          <button type="submit" className={BTN}>{editId !== null ? 'Guardar cambios' : 'Agregar regla'}</button>
          {editId !== null && <button type="button" className={BTN_SEC} onClick={() => { setEditId(null); setForm({ regla: '', puntos: 10 }); }}>Cancelar</button>}
        </div>
      </form>

      <div className={`${CARD} space-y-2`}>
        <h3 className="text-base font-semibold">Reglas vigentes</h3>
        {reglas.length === 0 && <Vacio>Aún no hay reglas.</Vacio>}
        {reglas.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm">
            <span className="font-medium">{r.regla}</span>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#EAF1FF] px-3 py-1 text-xs font-bold text-[#0057FF]">{r.puntos} pts</span>
              <button type="button" className={MINI_EDIT} onClick={() => { setEditId(r.id); setForm({ regla: r.regla, puntos: r.puntos }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Editar</button>
              <button type="button" className={MINI_DEL} onClick={() => eliminarRegla(r)}>Eliminar</button>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={otorgar} className={`${CARD} space-y-4`}>
        <h3 className="text-base font-semibold">Otorgar o descontar puntos a un alumno</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_1fr_140px]">
          <div>
            <label className={LABEL}>Alumno</label>
            <select className={INPUT} value={manual.alumno} onChange={(e) => setManual({ ...manual, alumno: e.target.value })}>
              <option value="">Selecciona</option>
              {alumnos.map((a) => <option key={a.id} value={a.id}>{a.nombre} ({a.puntos ?? 0} pts)</option>)}
            </select>
          </div>
          <div>
            <label className={LABEL}>Motivo</label>
            <select className={INPUT} value={manual.motivo} onChange={(e) => {
              const r = reglas.find((x) => x.regla === e.target.value);
              setManual({ ...manual, motivo: e.target.value, puntos: r ? r.puntos : manual.puntos });
            }}>
              <option value="">Otro motivo</option>
              {reglas.map((r) => <option key={r.id} value={r.regla}>{r.regla}</option>)}
            </select>
          </div>
          <div>
            <label className={LABEL}>Puntos (+/-)</label>
            <input type="number" className={INPUT} value={manual.puntos} onChange={(e) => setManual({ ...manual, puntos: e.target.value })} />
          </div>
        </div>
        <button type="submit" className={BTN}>Registrar puntos</button>
      </form>

      <div className={`${CARD} space-y-2`}>
        <h3 className="text-base font-semibold">Últimos movimientos</h3>
        {historial.length === 0 && <Vacio>Sin movimientos todavía.</Vacio>}
        {historial.map((m) => (
          <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] py-2 text-sm last:border-0">
            <span><b>{m.alumno}</b> · <span className="text-[#475569]">{m.motivo || '—'}</span></span>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-bold ${m.puntos >= 0 ? 'text-[#166534]' : 'text-[#991B1B]'}`}>{m.puntos > 0 ? '+' : ''}{m.puntos} pts</span>
              <button type="button" className={MINI_DEL} onClick={() => eliminarMov(m)}>Eliminar</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
