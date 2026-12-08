import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { NIVELES_CURSO, RAMAS } from './catalogoCobot';
import { BTN, BTN_SEC, CARD, Encabezado, INPUT, LABEL, MINI_DEL, MINI_EDIT, Vacio, confirmar, useToast } from './ui';

// Las 4 ramas oficiales de Cobot Academy (volante de Programas de Formación)
const NIVELES = NIVELES_CURSO;
const formVacio = () => ({ rama: RAMAS[0].nombre, nombre: '', nivel: 'Todos los niveles' });

export default function AdminCursos() {
  const [cursos, setCursos] = useState([]);
  const [modulos, setModulos] = useState([]);
  const [grupos, setGrupos] = useState([]);
  const [form, setForm] = useState(formVacio());
  const [editId, setEditId] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [notificar, toast] = useToast();

  const cargar = async () => {
    const [{ data: c }, { data: m }, { data: g }] = await Promise.all([
      supabase.from('cursos').select('*').order('id', { ascending: false }),
      supabase.from('modulos').select('id, curso_id'),
      supabase.from('grupos_clase').select('id, curso'),
    ]);
    setCursos(c || []);
    setModulos(m || []);
    setGrupos(g || []);
    setCargando(false);
  };

  useEffect(() => {
    cargar();
  }, []);

  const guardar = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim()) return;
    const fila = { rama: form.rama, nombre: form.nombre.trim(), nivel: form.nivel };
    const { error } =
      editId !== null
        ? await supabase.from('cursos').update(fila).eq('id', editId)
        : await supabase.from('cursos').insert([fila]);
    if (error) return notificar(`No se pudo guardar el curso: ${error.message}`);
    notificar(editId !== null ? 'Curso actualizado.' : 'Curso registrado.');
    setEditId(null);
    setForm(formVacio());
    cargar();
  };

  const eliminar = async (c) => {
    const nMod = modulos.filter((m) => Number(m.curso_id) === Number(c.id)).length;
    const nGrp = grupos.filter((g) => g.curso === c.nombre).length;
    const aviso =
      nMod || nGrp
        ? `Este curso tiene ${nMod} módulo(s) y ${nGrp} grupo(s) relacionados. `
        : '';
    const ok = await confirmar({
      titulo: `¿Eliminar el curso "${c.nombre}"?`,
      mensaje: `${aviso}Esta acción no se puede deshacer.`,
    });
    if (!ok) return;
    const { error } = await supabase.from('cursos').delete().eq('id', c.id);
    if (error) {
      return notificar(
        error.code === '23503'
          ? 'No se pudo eliminar: primero elimina los módulos de este curso.'
          : `No se pudo eliminar: ${error.message}`
      );
    }
    if (editId === c.id) {
      setEditId(null);
      setForm(formVacio());
    }
    notificar('Curso eliminado.');
    cargar();
  };

  return (
    <div className="space-y-6 text-[#0F172A]">
      {toast}
      <Encabezado
        titulo="Cursos · Ramas, Cursos y Niveles"
        subtitulo="Cada curso pertenece a una de las 4 ramas de Cobot (Tecnología & IA, Idiomas, Diseño Digital, Pensamiento Estratégico). Los niveles son Spark, Builder y Master."
      >
        <div className="rounded-xl bg-[#EAF1FF] px-4 py-2 text-sm font-semibold text-[#0041C4]">
          Total: {cursos.length}
        </div>
      </Encabezado>

      <form onSubmit={guardar} className={`${CARD} space-y-4`}>
        <h3 className="text-base font-semibold">{editId !== null ? 'Editar curso' : 'Nuevo curso'}</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className={LABEL}>Rama</label>
            <select className={INPUT} value={form.rama} onChange={(e) => setForm({ ...form, rama: e.target.value })}>
              {RAMAS.map((r) => (
                <option key={r.nombre} value={r.nombre}>{r.nombre}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL}>Curso *</label>
            <input
              className={INPUT}
              required
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              placeholder="Ej. Robótica, Inglés, Canva…"
            />
          </div>
          <div>
            <label className={LABEL}>Nivel</label>
            <select className={INPUT} value={form.nivel} onChange={(e) => setForm({ ...form, nivel: e.target.value })}>
              {NIVELES.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex gap-2">
          <button type="submit" className={BTN}>{editId !== null ? 'Guardar cambios' : 'Agregar curso'}</button>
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
        ) : cursos.length === 0 ? (
          <Vacio>Aún no hay cursos registrados.</Vacio>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#475569]">
                <th className="px-3 py-2">Rama</th>
                <th className="px-3 py-2">Curso</th>
                <th className="px-3 py-2">Nivel</th>
                <th className="px-3 py-2">Módulos</th>
                <th className="px-3 py-2">Grupos</th>
                <th className="px-3 py-2 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {cursos.map((c) => (
                <tr key={c.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-3 py-3 font-semibold text-[#0057FF]">{c.rama}</td>
                  <td className="px-3 py-3 font-medium">{c.nombre}</td>
                  <td className="px-3 py-3 text-[#334155]">{c.nivel}</td>
                  <td className="px-3 py-3 text-[#334155]">
                    {modulos.filter((m) => Number(m.curso_id) === Number(c.id)).length}
                  </td>
                  <td className="px-3 py-3 text-[#334155]">{grupos.filter((g) => g.curso === c.nombre).length}</td>
                  <td className="px-3 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        className={MINI_EDIT}
                        onClick={() => {
                          setEditId(c.id);
                          setForm({ rama: c.rama, nombre: c.nombre, nivel: c.nivel });
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                      >
                        Editar
                      </button>
                      <button type="button" className={MINI_DEL} onClick={() => eliminar(c)}>Eliminar</button>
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
