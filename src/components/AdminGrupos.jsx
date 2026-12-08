import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import { BTN, BTN_SEC, CARD, Encabezado, INPUT, LABEL, MINI_DEL, MINI_EDIT, Vacio, confirmar, useToast } from './ui';

const formVacio = () => ({ nombre: '', curso: '', profesor: '', alumnos: [] });

export default function AdminGrupos() {
  const [grupos, setGrupos] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [profesores, setProfesores] = useState([]);
  const [alumnos, setAlumnos] = useState([]);
  const [form, setForm] = useState(formVacio());
  const [editando, setEditando] = useState(null); // grupo original
  const [busca, setBusca] = useState('');
  const [todos, setTodos] = useState(false);
  const [filtroProf, setFiltroProf] = useState('todos');
  const [cargando, setCargando] = useState(true);
  const [notificar, toast] = useToast();

  const cargar = async () => {
    const [g, c, p, a] = await Promise.all([
      supabase.from('grupos_clase').select('*').order('id', { ascending: false }),
      supabase.from('cursos').select('id, nombre').order('nombre'),
      supabase.from('profesores').select('id, nombre').order('nombre'),
      supabase.from('alumnos').select('id, nombre, grupo, programa').order('nombre'),
    ]);
    setGrupos(g.data || []);
    setCursos(c.data || []);
    setProfesores(p.data || []);
    setAlumnos(a.data || []);
    setCargando(false);
  };

  useEffect(() => {
    cargar();
  }, []);

  const alumnosFiltrados = useMemo(() => {
    const t = busca.trim().toLowerCase();
    return alumnos.filter(
      (a) =>
        (!t || (a.nombre || '').toLowerCase().includes(t)) &&
        (todos || !form.curso || !a.programa || a.programa === form.curso || form.alumnos.includes(a.nombre))
    );
  }, [alumnos, busca, todos, form.curso, form.alumnos]);

  const listaDe = (g) => (Array.isArray(g.alumnos) ? g.alumnos : []);

  const alternar = (nombre) =>
    setForm((f) => ({
      ...f,
      alumnos: f.alumnos.includes(nombre) ? f.alumnos.filter((n) => n !== nombre) : [...f.alumnos, nombre],
    }));

  const cancelar = () => {
    setEditando(null);
    setForm(formVacio());
    setBusca('');
  };

  const guardar = async (e) => {
    e.preventDefault();
    const nombre = form.nombre.trim();
    if (!nombre) return;
    if (grupos.some((g) => g.nombre.toLowerCase() === nombre.toLowerCase() && g.id !== editando?.id)) {
      return notificar('Ya existe un grupo con ese nombre.', 'error');
    }
    const fila = { nombre, curso: form.curso, profesor: form.profesor || '', alumnos: form.alumnos };

    if (editando) {
      const { error } = await supabase.from('grupos_clase').update(fila).eq('id', editando.id);
      if (error) return notificar(`No se pudo guardar el grupo: ${error.message}`);
      const antes = listaDe(editando);
      const quitados = antes.filter((n) => !form.alumnos.includes(n));
      if (quitados.length) await supabase.from('alumnos').update({ grupo: 'General' }).in('nombre', quitados);
      if (nombre !== editando.nombre) {
        // Si cambia el nombre del grupo, sus horarios lo siguen
        await supabase.from('horarios_clase').update({ referencia: nombre }).eq('referencia', editando.nombre);
      }
    } else {
      const { error } = await supabase.from('grupos_clase').insert([fila]);
      if (error) return notificar(`No se pudo crear el grupo: ${error.message}`);
    }
    if (form.alumnos.length) await supabase.from('alumnos').update({ grupo: nombre }).in('nombre', form.alumnos);
    notificar(editando ? 'Grupo actualizado.' : 'Grupo creado.');
    cancelar();
    cargar();
  };

  const eliminar = async (g) => {
    const ok = await confirmar({
      titulo: `¿Eliminar el grupo "${g.nombre}"?`,
      mensaje: 'Sus alumnos quedarán sin grupo y también se borrarán sus horarios. Esta acción no se puede deshacer.',
    });
    if (!ok) return;
    const { error } = await supabase.from('grupos_clase').delete().eq('id', g.id);
    if (error) return notificar(`No se pudo eliminar: ${error.message}`);
    const lista = listaDe(g);
    if (lista.length) await supabase.from('alumnos').update({ grupo: 'General' }).in('nombre', lista);
    await supabase.from('horarios_clase').delete().eq('referencia', g.nombre);
    if (editando?.id === g.id) cancelar();
    notificar('Grupo eliminado.');
    cargar();
  };

  const editar = (g) => {
    setEditando(g);
    setForm({ nombre: g.nombre, curso: g.curso || '', profesor: g.profesor || '', alumnos: listaDe(g) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const visibles = grupos.filter((g) => filtroProf === 'todos' || (g.profesor || '') === (filtroProf === 'sin' ? '' : filtroProf));

  return (
    <div className="space-y-6 text-[#0F172A]">
      {toast}
      <Encabezado
        titulo="Grupos · Curso, Profesor y Alumnos"
        subtitulo="Crea grupos, asígnales curso, profesor y alumnos. Puedes editarlos o eliminarlos cuando quieras."
      >
        <div className="rounded-xl bg-[#EAF1FF] px-4 py-2 text-sm font-semibold text-[#0041C4]">Total: {grupos.length}</div>
      </Encabezado>

      <form onSubmit={guardar} className={`${CARD} space-y-4`}>
        <h3 className="text-base font-semibold">{editando ? `Editar grupo: ${editando.nombre}` : 'Nuevo grupo'}</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className={LABEL}>Nombre del grupo *</label>
            <input className={INPUT} required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej. Grupo Vespertino" />
          </div>
          <div>
            <label className={LABEL}>Curso</label>
            <select className={INPUT} value={form.curso} onChange={(e) => setForm({ ...form, curso: e.target.value })}>
              <option value="">Sin curso</option>
              {cursos.map((c) => (
                <option key={c.id} value={c.nombre}>{c.nombre}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL}>Profesor</label>
            <select className={INPUT} value={form.profesor} onChange={(e) => setForm({ ...form, profesor: e.target.value })}>
              <option value="">Por asignar</option>
              {profesores.map((p) => (
                <option key={p.id} value={p.nombre}>{p.nombre}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label className={LABEL}>Alumnos del grupo ({form.alumnos.length} seleccionados)</label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-1.5 text-xs text-[#334155]">
                <input type="checkbox" checked={todos} onChange={(e) => setTodos(e.target.checked)} /> Mostrar alumnos de todos los cursos
              </label>
              <input className={`${INPUT} !w-64`} value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar alumno…" />
            </div>
          </div>
          <div className="grid max-h-56 grid-cols-1 gap-2 overflow-y-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:grid-cols-2 lg:grid-cols-3">
            {alumnosFiltrados.length === 0 && <p className="text-sm text-[#64748B]">No hay alumnos inscritos en este curso. Regístralos en Alumnos o marca “Mostrar alumnos de todos los cursos”.</p>}
            {alumnosFiltrados.map((a) => {
              const marcado = form.alumnos.includes(a.nombre);
              const enOtro = a.grupo && a.grupo !== 'General' && a.grupo !== form.nombre && !marcado;
              return (
                <label key={a.id} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${marcado ? 'border-[#0057FF] bg-[#EAF1FF]' : 'border-[#E2E8F0] bg-white'}`}>
                  <input type="checkbox" checked={marcado} onChange={() => alternar(a.nombre)} />
                  <span className="font-medium">{a.nombre}</span>
                  {enOtro && <span className="ml-auto text-[10px] text-[#64748B]">en {a.grupo}</span>}
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex gap-2">
          <button type="submit" className={BTN}>{editando ? 'Guardar cambios' : 'Guardar grupo'}</button>
          {editando && <button type="button" className={BTN_SEC} onClick={cancelar}>Cancelar edición</button>}
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <label className="text-xs font-semibold text-[#334155]">Ver grupos de:</label>
        <select className={`${INPUT} !w-auto`} value={filtroProf} onChange={(e) => setFiltroProf(e.target.value)}>
          <option value="todos">Todos los profesores</option>
          <option value="sin">Sin profesor</option>
          {profesores.map((p) => (
            <option key={p.id} value={p.nombre}>{p.nombre}</option>
          ))}
        </select>
      </div>

      <div className={`${CARD} space-y-3`}>
        {cargando ? (
          <p className="text-sm text-[#64748B]">Cargando…</p>
        ) : visibles.length === 0 ? (
          <Vacio>No hay grupos para mostrar.</Vacio>
        ) : (
          visibles.map((g) => (
            <div key={g.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-bold">{g.nombre} · <span className="text-[#0057FF]">{g.curso || 'Sin curso'}</span></p>
                  <p className="text-xs text-[#334155]">Profesor: {g.profesor || 'Por asignar'}</p>
                </div>
                <div className="flex gap-1.5">
                  <button type="button" className={MINI_EDIT} onClick={() => editar(g)}>Editar</button>
                  <button type="button" className={MINI_DEL} onClick={() => eliminar(g)}>Eliminar</button>
                </div>
              </div>
              <p className="mt-2 text-xs text-[#475569]">
                <span className="font-semibold">{listaDe(g).length} alumno(s):</span>{' '}
                {listaDe(g).join(', ') || 'Sin alumnos asignados'}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
