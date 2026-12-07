import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { BTN, BTN_SEC, CARD, Encabezado, INPUT, LABEL, MINI_DEL, MINI_EDIT, MINI_VER, Vacio, confirmar, urlSegura, useToast } from './ui';

const TIPOS = ['Documento', 'Video', 'Actividad', 'Recurso'];
const formVacio = () => ({ titulo: '', tipo: 'Documento', curso: '', recurso: '' });

export default function AdminMateriales() {
  const [materiales, setMateriales] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [form, setForm] = useState(formVacio());
  const [editId, setEditId] = useState(null);
  const [notificar, toast] = useToast();

  const cargar = async () => {
    const [m, c] = await Promise.all([
      supabase.from('materiales').select('*').order('id', { ascending: false }),
      supabase.from('cursos').select('id, nombre').order('nombre'),
    ]);
    setMateriales(m.data || []);
    setCursos(c.data || []);
  };
  useEffect(() => { cargar(); }, []);

  const guardar = async (e) => {
    e.preventDefault();
    if (!form.titulo.trim()) return;
    const fila = { titulo: form.titulo.trim(), tipo: form.tipo, curso: form.curso, recurso: urlSegura(form.recurso) };
    const { error } =
      editId !== null
        ? await supabase.from('materiales').update(fila).eq('id', editId)
        : await supabase.from('materiales').insert([fila]);
    if (error) return notificar(`No se pudo guardar el material: ${error.message}`);
    notificar(editId !== null ? 'Material actualizado.' : 'Material publicado para los alumnos.');
    setEditId(null);
    setForm(formVacio());
    cargar();
  };

  const eliminar = async (m) => {
    const ok = await confirmar({
      titulo: `¿Eliminar "${m.titulo}"?`,
      mensaje: 'Los alumnos dejarán de verlo en su sección Materiales.',
    });
    if (!ok) return;
    const { error } = await supabase.from('materiales').delete().eq('id', m.id);
    if (error) return notificar(`No se pudo eliminar: ${error.message}`);
    if (editId === m.id) { setEditId(null); setForm(formVacio()); }
    notificar('Material eliminado.');
    cargar();
  };

  return (
    <div className="space-y-6 text-[#0F172A]">
      {toast}
      <Encabezado titulo="Materiales" subtitulo="Publica documentos, videos y recursos (con enlace) para los alumnos de cada curso." />

      <form onSubmit={guardar} className={`${CARD} space-y-4`}>
        <h3 className="text-base font-semibold">{editId !== null ? 'Editar material' : 'Nuevo material'}</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div>
            <label className={LABEL}>Título *</label>
            <input className={INPUT} required value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} />
          </div>
          <div>
            <label className={LABEL}>Tipo</label>
            <select className={INPUT} value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
              {TIPOS.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className={LABEL}>Curso</label>
            <select className={INPUT} value={form.curso} onChange={(e) => setForm({ ...form, curso: e.target.value })}>
              <option value="">Todos los cursos</option>
              {cursos.map((c) => <option key={c.id} value={c.nombre}>{c.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className={LABEL}>Enlace (Drive, YouTube…)</label>
            <input className={INPUT} value={form.recurso} onChange={(e) => setForm({ ...form, recurso: e.target.value })} placeholder="https://…" />
          </div>
        </div>
        <div className="flex gap-2">
          <button type="submit" className={BTN}>{editId !== null ? 'Guardar cambios' : 'Publicar material'}</button>
          {editId !== null && <button type="button" className={BTN_SEC} onClick={() => { setEditId(null); setForm(formVacio()); }}>Cancelar</button>}
        </div>
      </form>

      <div className={`${CARD} space-y-2`}>
        {materiales.length === 0 && <Vacio>Aún no hay materiales.</Vacio>}
        {materiales.map((m) => (
          <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm">
            <div>
              <p className="font-semibold">{m.titulo} <span className="text-xs font-semibold text-[#0057FF]">· {m.tipo}</span></p>
              <p className="text-xs text-[#475569]">{m.curso || 'Todos los cursos'}</p>
            </div>
            <div className="flex gap-1.5">
              {m.recurso && (
                <a className={MINI_VER} href={urlSegura(m.recurso)} target="_blank" rel="noreferrer">Abrir enlace</a>
              )}
              <button type="button" className={MINI_EDIT} onClick={() => { setEditId(m.id); setForm({ titulo: m.titulo, tipo: m.tipo || 'Documento', curso: m.curso || '', recurso: m.recurso || '' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Editar</button>
              <button type="button" className={MINI_DEL} onClick={() => eliminar(m)}>Eliminar</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
