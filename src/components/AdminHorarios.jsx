import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { BTN, BTN_SEC, CARD, DIAS_SEMANA, Encabezado, INPUT, LABEL, MINI_DEL, MINI_EDIT, Vacio, confirmar, useToast } from './ui';

// Horas disponibles cada 30 minutos (07:00 a 21:00)
const HORAS = [];
for (let h = 7; h <= 21; h++) {
  HORAS.push(`${String(h).padStart(2, '0')}:00`);
  if (h < 21) HORAS.push(`${String(h).padStart(2, '0')}:30`);
}
const formVacio = () => ({ referencia: '', profesor: 'Por asignar', dias: [], inicio: '09:00', fin: '11:00' });
const sinAcentos = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const diasDeTexto = (txt) => DIAS_SEMANA.filter((d) => sinAcentos(txt).includes(sinAcentos(d)));
const partesFranja = (f) => {
  const m = String(f || '').match(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/);
  return m ? [m[1].padStart(5, '0'), m[2].padStart(5, '0')] : ['09:00', '11:00'];
};

export default function AdminHorarios() {
  const [horarios, setHorarios] = useState([]);
  const [grupos, setGrupos] = useState([]);
  const [profesores, setProfesores] = useState([]);
  const [form, setForm] = useState(formVacio());
  const [editId, setEditId] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [notificar, toast] = useToast();

  const cargar = async () => {
    const [h, g, p] = await Promise.all([
      supabase.from('horarios_clase').select('*').order('id', { ascending: false }),
      supabase.from('grupos_clase').select('id, nombre, profesor').order('nombre'),
      supabase.from('profesores').select('id, nombre').order('nombre'),
    ]);
    setHorarios(h.data || []);
    setGrupos(g.data || []);
    setProfesores(p.data || []);
    setCargando(false);
  };

  useEffect(() => {
    cargar();
  }, []);

  const alternarDia = (d) =>
    setForm((f) => ({ ...f, dias: f.dias.includes(d) ? f.dias.filter((x) => x !== d) : [...f.dias, d] }));

  const elegirGrupo = (nombre) => {
    const g = grupos.find((x) => x.nombre === nombre);
    setForm((f) => ({
      ...f,
      referencia: nombre,
      profesor: g?.profesor ? g.profesor : f.profesor, // sugiere el profesor del grupo
    }));
  };

  const guardar = async (e) => {
    e.preventDefault();
    if (!form.referencia) return notificar('Selecciona un grupo.', 'error');
    if (form.dias.length === 0) return notificar('Selecciona al menos un día.', 'error');
    if (form.fin <= form.inicio) return notificar('La hora de fin debe ser posterior a la de inicio.', 'error');

    // Revisa traslapes del mismo profesor en los mismos días
    if (form.profesor && form.profesor !== 'Por asignar') {
      const choque = horarios.find((h) => {
        if (h.id === editId || h.profesor !== form.profesor) return false;
        const [i, f] = partesFranja(h.franja);
        const comparten = diasDeTexto(h.dias).some((d) => form.dias.includes(d));
        return comparten && form.inicio < f && form.fin > i;
      });
      if (choque) {
        const ok = await confirmar({
          titulo: 'Posible empalme de horario',
          mensaje: `${form.profesor} ya tiene clase con "${choque.referencia}" (${choque.dias}, ${choque.franja}) que se empalma con este horario. ¿Guardar de todos modos?`,
          aceptar: 'Guardar de todos modos',
          tono: 'normal',
        });
        if (!ok) return;
      }
    }

    const fila = {
      tipo: 'Grupo',
      referencia: form.referencia,
      profesor: form.profesor,
      dias: DIAS_SEMANA.filter((d) => form.dias.includes(d)).join(', '),
      franja: `${form.inicio} - ${form.fin}`,
    };
    const { error } =
      editId !== null
        ? await supabase.from('horarios_clase').update(fila).eq('id', editId)
        : await supabase.from('horarios_clase').insert([fila]);
    if (error) return notificar(`No se pudo guardar el horario: ${error.message}`);
    notificar(editId !== null ? 'Horario actualizado.' : 'Horario guardado.');
    setEditId(null);
    setForm(formVacio());
    cargar();
  };

  const editar = (h) => {
    const [inicio, fin] = partesFranja(h.franja);
    setEditId(h.id);
    setForm({ referencia: h.referencia, profesor: h.profesor || 'Por asignar', dias: diasDeTexto(h.dias), inicio, fin });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const eliminar = async (h) => {
    const ok = await confirmar({
      titulo: '¿Eliminar este horario?',
      mensaje: `${h.referencia} · ${h.dias} · ${h.franja}. Dejará de aparecer en el calendario y en las clases de los alumnos.`,
    });
    if (!ok) return;
    const { error } = await supabase.from('horarios_clase').delete().eq('id', h.id);
    if (error) return notificar(`No se pudo eliminar: ${error.message}`);
    if (editId === h.id) {
      setEditId(null);
      setForm(formVacio());
    }
    notificar('Horario eliminado.');
    cargar();
  };

  return (
    <div className="space-y-6 text-[#0F172A]">
      {toast}
      <Encabezado
        titulo="Horarios por Día y Profesor"
        subtitulo="Elige el grupo, uno o varios días y la hora desde la lista. El profesor se sugiere según el grupo."
      >
        <div className="rounded-xl bg-[#EAF1FF] px-4 py-2 text-sm font-semibold text-[#0041C4]">Total: {horarios.length}</div>
      </Encabezado>

      <form onSubmit={guardar} className={`${CARD} space-y-4`}>
        <h3 className="text-base font-semibold">{editId !== null ? 'Editar horario' : 'Nuevo horario'}</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className={LABEL}>Grupo *</label>
            <select className={INPUT} required value={form.referencia} onChange={(e) => elegirGrupo(e.target.value)}>
              <option value="">Selecciona un grupo</option>
              {grupos.map((g) => (
                <option key={g.id} value={g.nombre}>{g.nombre}</option>
              ))}
            </select>
            {grupos.length === 0 && <p className="mt-1 text-xs text-amber-600">Primero crea un grupo en la sección Grupos.</p>}
          </div>
          <div>
            <label className={LABEL}>Profesor asignado</label>
            <select className={INPUT} value={form.profesor} onChange={(e) => setForm({ ...form, profesor: e.target.value })}>
              <option value="Por asignar">Por asignar</option>
              {profesores.map((p) => (
                <option key={p.id} value={p.nombre}>{p.nombre}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={LABEL}>Días de la semana * (puedes elegir varios)</label>
          <div className="flex flex-wrap gap-2">
            {DIAS_SEMANA.map((d) => {
              const on = form.dias.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => alternarDia(d)}
                  className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${on ? 'border-[#0057FF] bg-[#0057FF] text-white' : 'border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]'}`}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 md:max-w-md">
          <div>
            <label className={LABEL}>Hora de inicio</label>
            <select className={INPUT} value={form.inicio} onChange={(e) => setForm({ ...form, inicio: e.target.value })}>
              {HORAS.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL}>Hora de fin</label>
            <select className={INPUT} value={form.fin} onChange={(e) => setForm({ ...form, fin: e.target.value })}>
              {HORAS.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex gap-2">
          <button type="submit" className={BTN}>{editId !== null ? 'Guardar cambios' : 'Guardar horario'}</button>
          {editId !== null && (
            <button type="button" className={BTN_SEC} onClick={() => { setEditId(null); setForm(formVacio()); }}>
              Cancelar edición
            </button>
          )}
        </div>
      </form>

      <div className={`${CARD} overflow-x-auto`}>
        {cargando ? (
          <p className="text-sm text-[#64748B]">Cargando…</p>
        ) : horarios.length === 0 ? (
          <Vacio>Aún no hay horarios registrados.</Vacio>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#475569]">
                <th className="px-3 py-2">Grupo</th>
                <th className="px-3 py-2">Días</th>
                <th className="px-3 py-2">Horario</th>
                <th className="px-3 py-2">Profesor</th>
                <th className="px-3 py-2 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {horarios.map((h) => (
                <tr key={h.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-3 py-3 font-bold">{h.referencia}</td>
                  <td className="px-3 py-3 font-semibold text-[#0057FF]">{h.dias}</td>
                  <td className="px-3 py-3 text-[#334155]">{h.franja}</td>
                  <td className="px-3 py-3 text-[#334155]">{h.profesor || 'Por asignar'}</td>
                  <td className="px-3 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <button type="button" className={MINI_EDIT} onClick={() => editar(h)}>Editar</button>
                      <button type="button" className={MINI_DEL} onClick={() => eliminar(h)}>Eliminar</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
