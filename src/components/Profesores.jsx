import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import { BTN, BTN_SEC, CARD, Encabezado, INPUT, LABEL, MINI, MINI_DEL, MINI_EDIT, MINI_VER, Vacio, confirmar, iniciales, useToast } from './ui';

const PERMISOS = ['Grupos y seguimiento', 'Reportes y gamificación', 'Solo lectura y asistencia'];
const vacio = () => ({ nombre: '', email: '', especialidad: '', permisos: PERMISOS[0] });
const esActivo = (p) => (p.estado || 'Activo').toLowerCase() === 'activo';

export default function Profesores() {
  const [profesores, setProfesores] = useState([]);
  const [grupos, setGrupos] = useState([]);
  const [horarios, setHorarios] = useState([]);
  const [muestras, setMuestras] = useState([]);
  const [form, setForm] = useState(vacio());
  const [editId, setEditId] = useState(null);
  const [verId, setVerId] = useState(null);
  const [busca, setBusca] = useState('');
  const [fEstado, setFEstado] = useState('todos');
  const [cargando, setCargando] = useState(true);
  const [notificar, toast] = useToast();

  const cargar = async () => {
    const [p, g, h, m] = await Promise.all([
      supabase.from('profesores').select('*').order('nombre'),
      supabase.from('grupos_clase').select('id, nombre, curso, profesor, alumnos'),
      supabase.from('horarios_clase').select('*'),
      supabase.from('clases_muestra').select('id, profesor, estado, fecha, hora, alumno'),
    ]);
    setProfesores(p.data || []);
    setGrupos(g.data || []);
    setHorarios(h.data || []);
    setMuestras(m.data || []);
    setCargando(false);
  };
  useEffect(() => { cargar(); }, []);

  const gruposDe = (p) => grupos.filter((g) => g.profesor === p.nombre);

  const filtrados = useMemo(() => {
    const q = busca.toLowerCase().trim();
    return profesores.filter(
      (p) =>
        (fEstado === 'todos' || (fEstado === 'activos') === esActivo(p)) &&
        (!q || [p.nombre, p.email, p.especialidad].some((t) => (t || '').toLowerCase().includes(q)))
    );
  }, [profesores, busca, fEstado]);

  const guardar = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim() || !form.email.trim()) return notificar('Nombre y correo son obligatorios.', 'error');
    const fila = {
      nombre: form.nombre.trim(), email: form.email.trim().toLowerCase(),
      especialidad: form.especialidad.trim() || null, permisos: form.permisos,
    };
    if (editId === null) fila.estado = 'Activo';
    const { error } =
      editId !== null
        ? await supabase.from('profesores').update(fila).eq('id', editId)
        : await supabase.from('profesores').insert([fila]);
    if (error) return notificar(`No se pudo guardar: ${error.message}`);
    await supabase.rpc('vincular_cuenta_profesor', { p_email: fila.email, p_nombre: fila.nombre });
    if (editId !== null) {
      // Si cambió el nombre, los grupos y horarios que lo usaban lo siguen
      const antes = profesores.find((p) => p.id === editId);
      if (antes && antes.nombre !== fila.nombre) {
        await supabase.from('grupos_clase').update({ profesor: fila.nombre }).eq('profesor', antes.nombre);
        await supabase.from('horarios_clase').update({ profesor: fila.nombre }).eq('profesor', antes.nombre);
        await supabase.from('clases_muestra').update({ profesor: fila.nombre }).eq('profesor', antes.nombre);
      }
    }
    notificar(editId !== null ? 'Profesor actualizado.' : 'Profesor registrado.');
    setEditId(null);
    setForm(vacio());
    cargar();
  };

  const alternar = async (p) => {
    const activar = !esActivo(p);
    const ok = await confirmar({
      titulo: activar ? `¿Activar a ${p.nombre}?` : `¿Desactivar a ${p.nombre}?`,
      mensaje: activar
        ? 'Podrá volver a iniciar sesión en la plataforma.'
        : 'Ya no podrá iniciar sesión. Sus grupos y datos se conservan y puedes reactivarlo cuando quieras.',
      aceptar: activar ? 'Sí, activar' : 'Sí, desactivar',
      tono: activar ? 'normal' : 'peligro',
    });
    if (!ok) return;
    const { error } = await supabase.from('profesores').update({ estado: activar ? 'Activo' : 'Inactivo' }).eq('id', p.id);
    if (error) return notificar(`No se pudo actualizar: ${error.message}`);
    // Bloquea / permite el acceso real (perfiles.activo). Si la cuenta aún no existe, no pasa nada.
    const { error: e2 } = await supabase.rpc('set_cuenta_profesor_activa', { p_email: p.email, p_activo: activar });
    notificar(e2 ? `Estado cambiado, pero no se pudo actualizar el acceso: ${e2.message}` : activar ? `${p.nombre} activado.` : `${p.nombre} desactivado.`);
    cargar();
  };

  const eliminar = async (p) => {
    const n = gruposDe(p).length;
    const ok = await confirmar({
      titulo: `¿Eliminar a ${p.nombre}?`,
      mensaje: `${n ? `Tiene ${n} grupo(s) asignado(s) que quedarán "Por asignar". ` : ''}Si solo dejó de trabajar, mejor usa Desactivar. Esta acción no se puede deshacer.`,
    });
    if (!ok) return;
    const { error } = await supabase.from('profesores').delete().eq('id', p.id);
    if (error) return notificar(`No se pudo eliminar: ${error.message}`);
    await supabase.from('grupos_clase').update({ profesor: '' }).eq('profesor', p.nombre);
    await supabase.rpc('set_cuenta_profesor_activa', { p_email: p.email, p_activo: false });
    if (editId === p.id) { setEditId(null); setForm(vacio()); }
    if (verId === p.id) setVerId(null);
    notificar('Profesor eliminado.');
    cargar();
  };

  const editar = (p) => {
    setEditId(p.id);
    setForm({ nombre: p.nombre || '', email: p.email || '', especialidad: p.especialidad || '', permisos: p.permisos || PERMISOS[0] });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const ver = profesores.find((p) => p.id === verId);

  if (ver) {
    const gs = gruposDe(ver);
    const hs = horarios.filter((h) => h.profesor === ver.nombre);
    const ms = muestras.filter((m) => m.profesor === ver.nombre && ['Pendiente', 'Confirmada'].includes(m.estado));
    return (
      <div className="space-y-6 text-[#0F172A]">
        {toast}
        <button type="button" className={BTN_SEC} onClick={() => setVerId(null)}>← Volver a la lista</button>
        <div className={`${CARD} flex flex-wrap items-center gap-4`}>
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#0057FF] text-xl font-bold text-white">{iniciales(ver.nombre)}</div>
          <div className="flex-1">
            <h2 className="text-xl font-semibold">{ver.nombre}</h2>
            <p className="text-sm text-[#334155]">{ver.email} · {ver.especialidad || 'Sin especialidad'}</p>
            <p className="text-xs text-[#64748B]">Permisos: {ver.permisos || PERMISOS[0]}</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${esActivo(ver) ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#F1F5F9] text-[#334155]'}`}>{ver.estado || 'Activo'}</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className={`${CARD} !p-4`}><p className="text-xs text-[#475569]">Grupos</p><p className="text-2xl font-bold">{gs.length}</p></div>
          <div className={`${CARD} !p-4`}><p className="text-xs text-[#475569]">Horarios semanales</p><p className="text-2xl font-bold">{hs.length}</p></div>
          <div className={`${CARD} !p-4`}><p className="text-xs text-[#475569]">Clases muestra pendientes</p><p className="text-2xl font-bold">{ms.length}</p></div>
        </div>
        <div className={`${CARD} space-y-2`}>
          <h3 className="text-base font-semibold">Grupos asignados</h3>
          {gs.length === 0 && <Vacio>No tiene grupos asignados.</Vacio>}
          {gs.map((g) => (
            <div key={g.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm">
              <p className="font-semibold">{g.nombre} · <span className="text-[#0057FF]">{g.curso || 'Sin curso'}</span></p>
              <p className="text-xs text-[#475569]">{(g.alumnos || []).length} alumno(s): {(g.alumnos || []).join(', ') || '—'}</p>
              {hs.filter((h) => h.referencia === g.nombre).map((h) => <p key={h.id} className="text-xs text-[#334155]">🕒 {h.dias} · {h.franja}</p>)}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-[#0F172A]">
      {toast}
      <Encabezado titulo="Profesores · Cobot Academy" subtitulo="Registra, activa o desactiva a los profesores y consulta sus grupos.">
        <div className="rounded-xl bg-[#EAF1FF] px-4 py-2 text-sm font-semibold text-[#0041C4]">
          Activos: {profesores.filter(esActivo).length} / {profesores.length}
        </div>
      </Encabezado>

      <form onSubmit={guardar} className={`${CARD} space-y-4`}>
        <h3 className="text-base font-semibold">{editId !== null ? 'Editar profesor' : 'Nuevo profesor'}</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className={LABEL}>Nombre completo *</label>
            <input className={INPUT} required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
          </div>
          <div>
            <label className={LABEL}>Correo (el mismo de su cuenta) *</label>
            <input type="email" className={INPUT} required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className={LABEL}>Especialidad</label>
            <input className={INPUT} value={form.especialidad} onChange={(e) => setForm({ ...form, especialidad: e.target.value })} placeholder="Robótica / Python / Inglés" />
          </div>
          <div>
            <label className={LABEL}>Permisos operativos</label>
            <select className={INPUT} value={form.permisos} onChange={(e) => setForm({ ...form, permisos: e.target.value })}>
              {PERMISOS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
        </div>
        <div className="flex gap-2">
          <button type="submit" className={BTN}>{editId !== null ? 'Guardar cambios' : 'Registrar profesor'}</button>
          {editId !== null && <button type="button" className={BTN_SEC} onClick={() => { setEditId(null); setForm(vacio()); }}>Cancelar edición</button>}
        </div>
      </form>

      <div className={`${CARD} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold">Lista de profesores</h3>
          <div className="flex flex-wrap gap-2">
            <input className={`${INPUT} !w-64`} value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar nombre, correo o especialidad…" />
            <select className={`${INPUT} !w-auto`} value={fEstado} onChange={(e) => setFEstado(e.target.value)}>
              <option value="todos">Todos</option>
              <option value="activos">Solo activos</option>
              <option value="inactivos">Solo inactivos</option>
            </select>
          </div>
        </div>
        {cargando ? <p className="text-sm text-[#64748B]">Cargando…</p> : filtrados.length === 0 ? <Vacio>No hay profesores.</Vacio> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#475569]">
                <th className="px-3 py-2">Profesor</th><th className="px-3 py-2">Especialidad</th><th className="px-3 py-2">Grupos</th>
                <th className="px-3 py-2">Estado</th><th className="px-3 py-2 text-right">Acciones</th>
              </tr></thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filtrados.map((p) => {
                  const gs = gruposDe(p);
                  return (
                    <tr key={p.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EAF1FF] text-xs font-bold text-[#0057FF]">{iniciales(p.nombre)}</div>
                          <div><p className="font-semibold">{p.nombre}</p><p className="text-xs text-[#64748B]">{p.email}</p></div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-[#334155]">{p.especialidad || '—'}</td>
                      <td className="px-3 py-3 text-[#334155]">
                        <span className="font-semibold">{gs.length}</span>
                        {gs.length > 0 && <span className="ml-1 text-xs text-[#64748B]">({gs.map((g) => g.nombre).join(', ')})</span>}
                      </td>
                      <td className="px-3 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${esActivo(p) ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#F1F5F9] text-[#334155]'}`}>{p.estado || 'Activo'}</span>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button type="button" className={MINI_VER} onClick={() => setVerId(p.id)}>Ver perfil</button>
                          <button type="button" className={MINI} onClick={() => alternar(p)}>{esActivo(p) ? 'Desactivar' : 'Activar'}</button>
                          <button type="button" className={MINI_EDIT} onClick={() => editar(p)}>Editar</button>
                          <button type="button" className={MINI_DEL} onClick={() => eliminar(p)}>Eliminar</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
