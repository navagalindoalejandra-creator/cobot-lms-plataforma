import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import { BTN, BTN_SEC, CARD, Encabezado, INPUT, LABEL, MINI, MINI_DEL, MINI_EDIT, Vacio, confirmar, useToast } from './ui';

const formVacio = (cursoId = '') => ({ curso_id: cursoId, nombre: '', descripcion: '' });

export default function AdminModulos() {
  const [cursos, setCursos] = useState([]);
  const [modulos, setModulos] = useState([]);
  const [form, setForm] = useState(formVacio());
  const [editId, setEditId] = useState(null);
  const [filtro, setFiltro] = useState('todos');
  const [cargando, setCargando] = useState(true);
  const [notificar, toast] = useToast();

  const cargar = async () => {
    const [{ data: c }, { data: m }] = await Promise.all([
      supabase.from('cursos').select('*').order('nombre'),
      supabase.from('modulos').select('*').order('orden'),
    ]);
    setCursos(c || []);
    setModulos(m || []);
    setCargando(false);
  };

  useEffect(() => {
    cargar();
  }, []);

  const porCurso = useMemo(() => {
    const lista = filtro === 'todos' ? cursos : cursos.filter((c) => String(c.id) === String(filtro));
    return lista.map((c) => ({
      curso: c,
      modulos: modulos
        .filter((m) => Number(m.curso_id) === Number(c.id))
        .sort((a, b) => (a.orden || 0) - (b.orden || 0)),
    }));
  }, [cursos, modulos, filtro]);

  const guardar = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim()) return;

    if (editId !== null) {
      const fila = { nombre: form.nombre.trim() };
      if (form.descripcion.trim() || form.descripcion === '') fila.descripcion = form.descripcion.trim() || null;
      const { error } = await supabase.from('modulos').update(fila).eq('id', editId);
      if (error) return notificar(`No se pudo guardar el módulo: ${error.message}`);
      notificar('Módulo actualizado.');
    } else {
      if (!form.curso_id) return notificar('Selecciona el curso del módulo.', 'error');
      const cursoId = Number(form.curso_id);
      const ultimos = modulos.filter((m) => Number(m.curso_id) === cursoId).map((m) => m.orden || 0);
      const fila = {
        curso_id: cursoId,
        nombre: form.nombre.trim(),
        orden: (ultimos.length ? Math.max(...ultimos) : 0) + 1,
      };
      if (form.descripcion.trim()) fila.descripcion = form.descripcion.trim();
      const { error } = await supabase.from('modulos').insert([fila]);
      if (error) return notificar(`No se pudo registrar el módulo: ${error.message}`);
      notificar('Módulo registrado.');
    }
    setEditId(null);
    setForm(formVacio(form.curso_id));
    cargar();
  };

  const mover = async (m, direccion) => {
    const { error } = await supabase.rpc('mover_modulo', { p_id: m.id, p_direccion: direccion });
    if (error) return notificar(`No se pudo cambiar el orden: ${error.message}`);
    cargar();
  };

  const eliminar = async (m) => {
    const ok = await confirmar({
      titulo: `¿Eliminar el módulo "${m.nombre}"?`,
      mensaje: 'El avance de los alumnos ligado a este módulo dejará de mostrarse. Esta acción no se puede deshacer.',
    });
    if (!ok) return;
    const { error } = await supabase.from('modulos').delete().eq('id', m.id);
    if (error) return notificar(`No se pudo eliminar: ${error.message}`);
    if (editId === m.id) {
      setEditId(null);
      setForm(formVacio());
    }
    notificar('Módulo eliminado.');
    cargar();
  };

  const editar = (m) => {
    setEditId(m.id);
    setForm({ curso_id: String(m.curso_id), nombre: m.nombre || '', descripcion: m.descripcion || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6 text-[#0F172A]">
      {toast}
      <Encabezado
        titulo="Módulos por Curso"
        subtitulo="Crea los módulos de cada curso y ordénalos con las flechas (el orden es el que verá el alumno)."
      >
        <div className="rounded-xl bg-[#EAF1FF] px-4 py-2 text-sm font-semibold text-[#0041C4]">
          Total: {modulos.length}
        </div>
      </Encabezado>

      <form onSubmit={guardar} className={`${CARD} space-y-4`}>
        <h3 className="text-base font-semibold">{editId !== null ? 'Editar módulo' : 'Nuevo módulo'}</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className={LABEL}>Curso *</label>
            <select
              className={INPUT}
              required
              disabled={editId !== null}
              value={form.curso_id}
              onChange={(e) => setForm({ ...form, curso_id: e.target.value })}
            >
              <option value="">Selecciona un curso</option>
              {cursos.map((c) => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL}>Título del módulo *</label>
            <input
              className={INPUT}
              required
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              placeholder="Ej. Módulo 1: Ensamble y motores"
            />
          </div>
          <div>
            <label className={LABEL}>Descripción (opcional)</label>
            <input
              className={INPUT}
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              placeholder="Qué aprenderá el alumno"
            />
          </div>
        </div>
        <div className="flex gap-2">
          <button type="submit" disabled={cursos.length === 0} className={BTN}>
            {editId !== null ? 'Guardar cambios' : 'Agregar módulo'}
          </button>
          {editId !== null && (
            <button type="button" className={BTN_SEC} onClick={() => { setEditId(null); setForm(formVacio()); }}>
              Cancelar edición
            </button>
          )}
        </div>
        {cursos.length === 0 && <p className="text-sm text-amber-600">Primero debes registrar un curso.</p>}
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <label className="text-xs font-semibold text-[#334155]">Ver módulos de:</label>
        <select className={`${INPUT} !w-auto`} value={filtro} onChange={(e) => setFiltro(e.target.value)}>
          <option value="todos">Todos los cursos</option>
          {cursos.map((c) => (
            <option key={c.id} value={c.id}>{c.nombre}</option>
          ))}
        </select>
      </div>

      {cargando ? (
        <p className="text-sm text-[#64748B]">Cargando…</p>
      ) : (
        porCurso.map(({ curso, modulos: lista }) => (
          <div key={curso.id} className={`${CARD} space-y-3`}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">
                {curso.nombre} <span className="text-xs font-medium text-[#64748B]">· {curso.rama} · {curso.nivel}</span>
              </h3>
              <span className="rounded-full bg-[#EAF1FF] px-3 py-1 text-xs font-semibold text-[#0041C4]">
                {lista.length} módulo(s)
              </span>
            </div>
            {lista.length === 0 && <Vacio>Este curso todavía no tiene módulos.</Vacio>}
            {lista.map((m, idx) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E0F2FE] text-xs font-bold text-[#0057FF]">
                    {idx + 1}
                  </span>
                  <div>
                    <p className="font-semibold">{m.nombre}</p>
                    {m.descripcion && <p className="text-xs text-[#64748B]">{m.descripcion}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" className={MINI} disabled={idx === 0} onClick={() => mover(m, 'arriba')} title="Subir">↑ Subir</button>
                  <button type="button" className={MINI} disabled={idx === lista.length - 1} onClick={() => mover(m, 'abajo')} title="Bajar">↓ Bajar</button>
                  <button type="button" className={MINI_EDIT} onClick={() => editar(m)}>Editar</button>
                  <button type="button" className={MINI_DEL} onClick={() => eliminar(m)}>Eliminar</button>
                </div>
              </div>
            ))}
          </div>
        ))
      )}
    </div>
  );
}
