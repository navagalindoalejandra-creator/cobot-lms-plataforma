import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { BTN, BTN_SEC, CARD, Encabezado, INPUT, LABEL, MINI_DEL, MINI_EDIT, Vacio, confirmar, useToast } from './ui';

const catVacio = () => ({ nombre: '', criterio: '', puntos: 30 });

export default function AdminInsignias() {
  const [catalogo, setCatalogo] = useState([]);
  const [otorgadas, setOtorgadas] = useState([]);
  const [alumnos, setAlumnos] = useState([]);
  const [form, setForm] = useState(catVacio());
  const [editId, setEditId] = useState(null);
  const [asignar, setAsignar] = useState({ alumno: '', insignia: '' });
  const [notificar, toast] = useToast();

  const cargar = async () => {
    const [c, o, a] = await Promise.all([
      supabase.from('catalogo_insignias').select('*').order('id'),
      supabase.from('insignias_otorgadas').select('*').order('id', { ascending: false }).limit(30),
      supabase.from('alumnos').select('id, nombre, puntos').order('nombre'),
    ]);
    setCatalogo(c.data || []);
    setOtorgadas(o.data || []);
    setAlumnos(a.data || []);
  };
  useEffect(() => { cargar(); }, []);

  const guardar = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim()) return;
    const fila = { nombre: form.nombre.trim(), criterio: form.criterio, puntos: Number(form.puntos) || 0 };
    const { error } =
      editId !== null
        ? await supabase.from('catalogo_insignias').update(fila).eq('id', editId)
        : await supabase.from('catalogo_insignias').insert([fila]);
    if (error) return notificar(`No se pudo guardar: ${error.message}`);
    notificar(editId !== null ? 'Insignia actualizada.' : 'Insignia agregada al catálogo.');
    setEditId(null);
    setForm(catVacio());
    cargar();
  };

  const eliminarCat = async (i) => {
    const ok = await confirmar({
      titulo: `¿Eliminar "${i.nombre}" del catálogo?`,
      mensaje: 'Las insignias que ya se entregaron a alumnos se conservan.',
    });
    if (!ok) return;
    const { error } = await supabase.from('catalogo_insignias').delete().eq('id', i.id);
    if (error) return notificar(`No se pudo eliminar: ${error.message}`);
    notificar('Insignia eliminada del catálogo.');
    cargar();
  };

  const otorgar = async (e) => {
    e.preventDefault();
    const al = alumnos.find((a) => String(a.id) === String(asignar.alumno));
    const ins = catalogo.find((i) => String(i.id) === String(asignar.insignia));
    if (!al || !ins) return notificar('Elige alumno e insignia.', 'error');
    const { error } = await supabase.from('insignias_otorgadas').insert([
      { alumno_id: String(al.id), alumno: al.nombre, insignia: ins.nombre, criterio: ins.criterio || 'Logro destacado', puntos: ins.puntos || 0 },
    ]);
    if (error) return notificar(`No se pudo otorgar: ${error.message}`);
    await supabase.from('alumnos').update({ puntos: (Number(al.puntos) || 0) + (ins.puntos || 0) }).eq('id', al.id);
    notificar(`Insignia "${ins.nombre}" otorgada a ${al.nombre}.`);
    setAsignar({ alumno: '', insignia: '' });
    cargar();
  };

  const revocar = async (o) => {
    const ok = await confirmar({
      titulo: '¿Quitar esta insignia al alumno?',
      mensaje: `${o.alumno} perderá "${o.insignia}" y se le restarán ${o.puntos} pts. Úsalo solo si se otorgó por error.`,
      aceptar: 'Sí, quitar',
    });
    if (!ok) return;
    const { error } = await supabase.from('insignias_otorgadas').delete().eq('id', o.id);
    if (error) return notificar(`No se pudo quitar: ${error.message}`);
    const al = alumnos.find((a) => String(a.id) === String(o.alumno_id));
    if (al) await supabase.from('alumnos').update({ puntos: Math.max(0, (Number(al.puntos) || 0) - (o.puntos || 0)) }).eq('id', al.id);
    notificar('Insignia retirada.');
    cargar();
  };

  return (
    <div className="space-y-6 text-[#0F172A]">
      {toast}
      <Encabezado titulo="Insignias" subtitulo="Crea el catálogo de insignias y otórgalas a los alumnos. Cada insignia suma puntos." />

      <form onSubmit={guardar} className={`${CARD} space-y-4`}>
        <h3 className="text-base font-semibold">{editId !== null ? 'Editar insignia' : 'Nueva insignia del catálogo'}</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_1.5fr_140px]">
          <div>
            <label className={LABEL}>Nombre *</label>
            <input className={INPUT} required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej. Primer Robot" />
          </div>
          <div>
            <label className={LABEL}>Criterio</label>
            <input className={INPUT} value={form.criterio} onChange={(e) => setForm({ ...form, criterio: e.target.value })} placeholder="Cuándo se otorga" />
          </div>
          <div>
            <label className={LABEL}>Puntos</label>
            <input type="number" className={INPUT} value={form.puntos} onChange={(e) => setForm({ ...form, puntos: e.target.value })} />
          </div>
        </div>
        <div className="flex gap-2">
          <button type="submit" className={BTN}>{editId !== null ? 'Guardar cambios' : 'Agregar al catálogo'}</button>
          {editId !== null && <button type="button" className={BTN_SEC} onClick={() => { setEditId(null); setForm(catVacio()); }}>Cancelar</button>}
        </div>
      </form>

      <div className={`${CARD} space-y-2`}>
        <h3 className="text-base font-semibold">Catálogo</h3>
        {catalogo.length === 0 && <Vacio>El catálogo está vacío.</Vacio>}
        {catalogo.map((i) => (
          <div key={i.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm">
            <div>
              <p className="font-semibold">🏅 {i.nombre}</p>
              <p className="text-xs text-[#475569]">{i.criterio || 'Sin criterio'}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#EAF1FF] px-3 py-1 text-xs font-bold text-[#0057FF]">{i.puntos} pts</span>
              <button type="button" className={MINI_EDIT} onClick={() => { setEditId(i.id); setForm({ nombre: i.nombre, criterio: i.criterio || '', puntos: i.puntos }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Editar</button>
              <button type="button" className={MINI_DEL} onClick={() => eliminarCat(i)}>Eliminar</button>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={otorgar} className={`${CARD} space-y-4`}>
        <h3 className="text-base font-semibold">Otorgar insignia a un alumno</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className={LABEL}>Alumno</label>
            <select className={INPUT} value={asignar.alumno} onChange={(e) => setAsignar({ ...asignar, alumno: e.target.value })}>
              <option value="">Selecciona</option>
              {alumnos.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className={LABEL}>Insignia</label>
            <select className={INPUT} value={asignar.insignia} onChange={(e) => setAsignar({ ...asignar, insignia: e.target.value })}>
              <option value="">Selecciona</option>
              {catalogo.map((i) => <option key={i.id} value={i.id}>{i.nombre} (+{i.puntos})</option>)}
            </select>
          </div>
        </div>
        <button type="submit" className={BTN}>Otorgar insignia</button>
      </form>

      <div className={`${CARD} space-y-2`}>
        <h3 className="text-base font-semibold">Insignias otorgadas (recientes)</h3>
        {otorgadas.length === 0 && <Vacio>Todavía no se otorga ninguna.</Vacio>}
        {otorgadas.map((o) => (
          <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] py-2 text-sm last:border-0">
            <span><b>{o.alumno}</b> · 🏅 {o.insignia}</span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#0057FF]">+{o.puntos} pts</span>
              <button type="button" className={MINI_DEL} onClick={() => revocar(o)}>Quitar</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
