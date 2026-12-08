import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import { confirmar } from './ui';
import VistaAlumno from './VistaAlumno';
import { NIVELES, RAMAS } from './catalogoCobot';

const iniciales = (nombre = '') =>
  nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || 'AL';

const formVacio = () => ({
  nombre: '',
  fecha_nacimiento: '',
  programa: '',
  correo: '',
  nivel: 'Spark',
  asistencia: 100,
  puntos: 0,
  progreso: 0,
  estado: 'Activo',
});

const esActivo = (a) => (a.estado || 'Activo').toLowerCase() === 'activo';

export default function Alumnos() {
  const [alumnos, setAlumnos] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [form, setForm] = useState(formVacio());
  const [editandoId, setEditandoId] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [verId, setVerId] = useState(null);

  const notificar = (tipo, texto) => {
    setAviso({ tipo, texto });
    setTimeout(() => setAviso(null), 3500);
  };

  const cargar = async () => {
    setCargando(true);
    const [{ data, error }, { data: gr }] = await Promise.all([
      supabase
        .from('alumnos')
        .select('id, nombre, fecha_nacimiento, grupo, programa, nivel, asistencia, puntos, progreso, estado')
        .order('nombre', { ascending: true }),
      supabase.from('cursos').select('id, rama, nombre').order('nombre'),
    ]);
    if (error) notificar('error', `Error al cargar alumnos: ${error.message}`);
    setAlumnos(data || []);
    setCursos(gr || []);
    setCargando(false);
  };

  useEffect(() => {
    cargar();
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const guardar = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim()) return;
    setGuardando(true);
    const fila = {
      nombre: form.nombre.trim(),
      fecha_nacimiento: form.fecha_nacimiento || null,
      programa: form.programa || null,
      nivel: form.nivel,
      asistencia: Number(form.asistencia) || 0,
      puntos: Number(form.puntos) || 0,
      progreso: Number(form.progreso) || 0,
      estado: form.estado,
    };
    let idAlumno = editandoId;
    let error;
    if (editandoId !== null) {
      ({ error } = await supabase.from('alumnos').update(fila).eq('id', editandoId));
    } else {
      const r = await supabase.from('alumnos').insert([{ ...fila, grupo: 'General' }]).select('id').single();
      error = r.error;
      idAlumno = r.data?.id;
    }
    if (error) { setGuardando(false); return notificar('error', `No se pudo guardar: ${error.message}`); }
    // Vincula el expediente con la cuenta de acceso (correo creado en Supabase → Authentication)
    let extra = '';
    if (form.correo.trim() && idAlumno != null) {
      const { data: res, error: e2 } = await supabase.rpc('vincular_cuenta_alumno', {
        p_email: form.correo.trim().toLowerCase(), p_alumno_id: String(idAlumno), p_nombre: fila.nombre,
      });
      extra = e2 ? ` Pero no se pudo vincular la cuenta: ${e2.message}` : res && res.ok === false ? ` Ojo: ${res.mensaje}` : ' Cuenta vinculada.';
    }
    setGuardando(false);
    notificar('ok', (editandoId !== null ? 'Alumno actualizado correctamente.' : 'Alumno registrado.') + extra);
    setForm(formVacio());
    setEditandoId(null);
    cargar();
  };

  const editar = (a) => {
    setEditandoId(a.id);
    setForm({
      nombre: a.nombre || '',
      fecha_nacimiento: a.fecha_nacimiento || '',
      programa: a.programa || '',
      correo: '',
      nivel: a.nivel || 'Spark',
      asistencia: a.asistencia ?? 0,
      puntos: a.puntos ?? 0,
      progreso: a.progreso ?? 0,
      estado: esActivo(a) ? 'Activo' : 'Inactivo',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelar = () => {
    setEditandoId(null);
    setForm(formVacio());
  };

  // Activar / desactivar: cambia el estado y también bloquea el acceso de su cuenta
  const alternarEstado = async (a) => {
    const nuevo = esActivo(a) ? 'Inactivo' : 'Activo';
    const { error } = await supabase.from('alumnos').update({ estado: nuevo }).eq('id', a.id);
    if (error) return notificar('error', `No se pudo cambiar el estado: ${error.message}`);
    await supabase.from('perfiles').update({ activo: nuevo === 'Activo' }).eq('alumno_id', String(a.id));
    setAlumnos((prev) => prev.map((x) => (x.id === a.id ? { ...x, estado: nuevo } : x)));
    notificar('ok', `Cuenta de ${a.nombre} ${nuevo === 'Activo' ? 'activada' : 'desactivada'}.`);
  };

  const eliminar = async (a) => {
    const ok = await confirmar({
      titulo: `¿Eliminar a ${a.nombre}?`,
      mensaje: 'Se borrará su expediente. Si solo dejó de asistir, mejor usa Desactivar. Esta acción no se puede deshacer.',
    });
    if (!ok) return;
    const { error } = await supabase.from('alumnos').delete().eq('id', a.id);
    if (error) return notificar('error', `No se pudo eliminar: ${error.message}`);
    setAlumnos((prev) => prev.filter((x) => x.id !== a.id));
    if (editandoId === a.id) cancelar();
    notificar('ok', 'Alumno eliminado.');
  };

  const visibles = useMemo(() => {
    const t = busqueda.toLowerCase();
    return alumnos.filter(
      (a) =>
        (filtroEstado === 'todos' || (filtroEstado === 'Activo') === esActivo(a)) &&
        (!t || (a.nombre || '').toLowerCase().includes(t) || (a.grupo || '').toLowerCase().includes(t) || (a.programa || '').toLowerCase().includes(t))
    );
  }, [alumnos, busqueda, filtroEstado]);


  const campo =
    'w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A] outline-none focus:border-[#0057FF] focus:ring-2 focus:ring-[#0057FF]/20';
  const etiqueta = 'mb-1 block text-sm font-medium text-[#0F172A]';

  // ---------- Consulta del expediente de un alumno ----------
  if (verId !== null) {
    const a = alumnos.find((x) => x.id === verId);
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E9F2] bg-white p-4">
          <button
            type="button"
            onClick={() => setVerId(null)}
            className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold hover:bg-[#F8FAFC]"
          >
            ← Volver a la lista de alumnos
          </button>
          <p className="text-sm text-[#334155]">
            Expediente de <b>{a?.nombre}</b> · vista de consulta (solo lectura)
          </p>
        </div>
        <VistaAlumno seccion="expediente-alumno" alumnoId={verId} correo="" soloLectura />
      </div>
    );
  }

  return (
    <div style={{ color: '#0F172A' }} className="space-y-6 text-[#0F172A]">
      {aviso && (
        <div
          className={`fixed bottom-6 right-6 z-50 max-w-sm rounded-xl border px-4 py-3 text-sm font-bold shadow-lg ${
            aviso.tipo === 'ok'
              ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
              : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
          }`}
        >
          {aviso.texto}
        </div>
      )}

      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E5E9F2] bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold">Gestión de Alumnos</h2>
          <p className="mt-1 text-sm text-[#334155]">
            Crea, edita, activa o desactiva cuentas de alumnos y consulta su expediente.
          </p>
        </div>
        <div className="rounded-xl bg-[#EAF1FF] px-4 py-2 text-sm font-semibold text-[#0041C4]">
          Total: {alumnos.length}
        </div>
      </div>

      <form onSubmit={guardar} className="space-y-4 rounded-xl border border-[#E5E9F2] bg-white p-6">
        <h3 className="text-base font-semibold">
          {editandoId !== null ? 'Editar Alumno' : 'Nuevo Alumno'}
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label className={etiqueta}>Nombre completo *</label>
            <input className={campo} required value={form.nombre} onChange={set('nombre')} placeholder="Ej. Sofía Morales Pérez" />
          </div>
          <div>
            <label className={etiqueta}>Fecha de nacimiento</label>
            <input type="date" className={campo} value={form.fecha_nacimiento} max={new Date().toISOString().slice(0, 10)} onChange={set('fecha_nacimiento')} />
          </div>
          <div>
            <label className={etiqueta}>Curso / programa *</label>
            <select className={campo} required value={form.programa} onChange={set('programa')}>
              <option value="">Selecciona un curso…</option>
              {RAMAS.map((r) => (
                <optgroup key={r.nombre} label={r.nombre}>
                  {cursos.filter((c) => c.rama === r.nombre).map((c) => (
                    <option key={c.id} value={c.nombre}>{c.nombre}</option>
                  ))}
                </optgroup>
              ))}
              {form.programa && !cursos.some((c) => c.nombre === form.programa) && <option value={form.programa}>{form.programa}</option>}
            </select>
            <p className="mt-1 text-[11px] text-[#64748B]">El grupo se asigna después en Grupos.</p>
          </div>
          <div>
            <label className={etiqueta}>Nivel</label>
            <select className={campo} value={form.nivel} onChange={set('nivel')}>
              {NIVELES.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div className="lg:col-span-2">
            <label className={etiqueta}>Correo de la cuenta del alumno (opcional)</label>
            <input type="email" className={campo} value={form.correo} onChange={set('correo')} placeholder="alumno@cobotacademy.mx" />
            <p className="mt-1 text-[11px] text-[#64748B]">Debe existir antes en Supabase → Authentication → Users. Así el alumno ve solo su información.</p>
          </div>
          <div>
            <label className={etiqueta}>Asistencia (%)</label>
            <input className={campo} type="number" min="0" max="100" value={form.asistencia} onChange={set('asistencia')} />
          </div>
          <div>
            <label className={etiqueta}>Puntos</label>
            <input className={campo} type="number" min="0" value={form.puntos} onChange={set('puntos')} />
          </div>
          <div>
            <label className={etiqueta}>Progreso (%)</label>
            <input className={campo} type="number" min="0" max="100" value={form.progreso} onChange={set('progreso')} />
          </div>
          <div>
            <label className={etiqueta}>Estado de cuenta</label>
            <select className={campo} value={form.estado} onChange={set('estado')}>
              <option value="Activo">Activo</option>
              <option value="Inactivo">Inactivo</option>
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={guardando}
            className="rounded-xl bg-[#0057FF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0041C4] disabled:opacity-50"
          >
            {guardando ? 'Guardando…' : editandoId !== null ? 'Guardar cambios' : 'Registrar alumno'}
          </button>
          {editandoId !== null && (
            <button
              type="button"
              onClick={cancelar}
              className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-medium"
            >
              Cancelar edición
            </button>
          )}
        </div>
      </form>

      <div className="space-y-4 rounded-xl border border-[#E5E9F2] bg-white p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h3 className="text-base font-semibold">Lista de Alumnos</h3>
          <div className="flex flex-wrap gap-2">
            <select
              className={`${campo} !w-auto`}
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
            >
              <option value="todos">Todos</option>
              <option value="Activo">Solo activos</option>
              <option value="Inactivo">Solo inactivos</option>
            </select>
            <input
              className={`${campo} sm:!w-72`}
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, programa o grupo…"
            />
          </div>
        </div>

        {cargando ? (
          <p className="py-6 text-sm text-[#475569]">Cargando alumnos…</p>
        ) : visibles.length === 0 ? (
          <p className="py-6 text-sm text-[#475569]">No hay alumnos que coincidan.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs uppercase tracking-wider text-[#475569]">
                  <th className="px-3 py-3">Alumno</th>
                  <th className="px-3 py-3">Programa</th>
                  <th className="px-3 py-3">Grupo</th>
                  <th className="px-3 py-3">Nivel</th>
                  <th className="px-3 py-3">Asist.</th>
                  <th className="px-3 py-3">Puntos</th>
                  <th className="px-3 py-3">Progreso</th>
                  <th className="px-3 py-3">Estado</th>
                  <th className="px-3 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {visibles.map((a) => (
                  <tr key={a.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E0F2FE] text-xs font-bold text-[#0057FF]">
                          {iniciales(a.nombre)}
                        </span>
                        <span className="font-semibold">{a.nombre}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-[#334155]">{a.programa || 'Sin programa'}</td>
                    <td className="px-3 py-3 text-[#334155]">{!a.grupo || a.grupo === 'General' ? 'Sin grupo' : a.grupo}</td>
                    <td className="px-3 py-3 text-[#334155]">{a.nivel || 'Spark'}</td>
                    <td className="px-3 py-3 font-semibold">{a.asistencia ?? 0}%</td>
                    <td className="px-3 py-3 font-bold text-[#0057FF]">{a.puntos ?? 0}</td>
                    <td className="px-3 py-3 text-[#334155]">{a.progreso ?? 0}%</td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          esActivo(a) ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#F1F5F9] text-[#475569]'
                        }`}
                      >
                        {esActivo(a) ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setVerId(a.id)}
                          className="rounded-lg border border-[#0057FF]/30 bg-[#E0F2FE] px-2.5 py-1.5 text-xs font-semibold text-[#0057FF]"
                        >
                          Ver expediente
                        </button>
                        <button
                          type="button"
                          onClick={() => editar(a)}
                          className="rounded-lg border border-[#FDE68A] bg-[#FEF3C7] px-2.5 py-1.5 text-xs font-semibold text-[#92400E]"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => alternarEstado(a)}
                          className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#334155]"
                        >
                          {esActivo(a) ? 'Desactivar' : 'Activar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => eliminar(a)}
                          className="rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-2.5 py-1.5 text-xs font-semibold text-[#991B1B]"
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
