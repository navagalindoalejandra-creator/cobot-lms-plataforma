import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

const obtenerIniciales = (nombre = '') =>
  nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase() || 'AL';

export default function Alumnos() {
  const [alumnos, setAlumnos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const [form, setForm] = useState({
    nombre: '',
    grupo: 'Robótica ZMROBO',
    nivel: 'Básico',
    asistencia: 100,
    puntos: 0,
    progreso: 0,
    estado: 'Activo',
  });

  const cargarAlumnos = async () => {
    setCargando(true);
    const { data, error } = await supabase
      .from('alumnos')
      .select('id, nombre, grupo, nivel, asistencia, puntos, progreso, estado')
      .order('id', { ascending: false });

    if (error) {
      setMensaje({ tipo: 'error', texto: `Error al cargar alumnos: ${error.message}` });
    } else {
      setAlumnos(data || []);
    }
    setCargando(false);
  };

  useEffect(() => {
    cargarAlumnos();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const crearAlumno = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim()) return;

    setEnviando(true);
    setMensaje(null);

    const payload = {
      nombre: form.nombre.trim(),
      grupo: form.grupo.trim() || 'General',
      nivel: form.nivel.trim() || 'Básico',
      asistencia: Number(form.asistencia) || 0,
      puntos: Number(form.puntos) || 0,
      progreso: Number(form.progreso) || 0,
      estado: form.estado,
    };

    const { error } = await supabase.from('alumnos').insert([payload]);

    if (error) {
      setMensaje({ tipo: 'error', texto: `No se pudo registrar: ${error.message}` });
    } else {
      setMensaje({ tipo: 'ok', texto: 'Cuenta de alumno registrada correctamente.' });
      setForm({
        nombre: '',
        grupo: 'Robótica ZMROBO',
        nivel: 'Básico',
        asistencia: 100,
        puntos: 0,
        progreso: 0,
        estado: 'Activo',
      });
      await cargarAlumnos();
    }
    setEnviando(false);
  };

  const eliminarAlumno = async (id, nombre) => {
    const confirmar = window.confirm(`¿Eliminar el registro de "${nombre}"?`);
    if (!confirmar) return;

    setMensaje(null);
    const { error } = await supabase.from('alumnos').delete().eq('id', id);

    if (error) {
      setMensaje({ tipo: 'error', texto: `No se pudo eliminar: ${error.message}` });
    } else {
      setMensaje({ tipo: 'ok', texto: 'Registro de alumno eliminado.' });
      setAlumnos((prev) => prev.filter((a) => a.id !== id));
    }
  };

  return (
    <div style={{ color: '#0F172A' }} className="space-y-6 text-[#0F172A]">
      <div className="rounded-3xl border border-[#BAE6FD] bg-white p-6 shadow-md shadow-[#0057FF]/5">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#E0F2FE] px-3.5 py-1 text-xs font-extrabold text-[#0057FF]">
          <span className="h-2 w-2 rounded-full bg-[#0057FF]" />
          Administración · Cuentas de Alumnos
        </span>
        <h2 style={{ color: '#0F172A' }} className="mt-2 text-2xl font-black tracking-tight text-[#0F172A]">
          Gestión de Alumnos
        </h2>
        <p className="mt-1 text-sm text-[#334155]">
          Alta de cuentas de alumnos, estado activo/inactivo y consulta general sin edición directa desde esta vista.
        </p>
      </div>

      {mensaje && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-bold ${
            mensaje.tipo === 'ok'
              ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
              : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
          }`}
        >
          {mensaje.texto}
        </div>
      )}

      <form
        onSubmit={crearAlumno}
        className="rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-sm space-y-4"
      >
        <h3 style={{ color: '#0F172A' }} className="text-lg font-bold text-[#0F172A]">
          Nueva Cuenta de Alumno
        </h3>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-bold text-[#0F172A]">Nombre completo *</label>
            <input
              type="text"
              name="nombre"
              required
              value={form.nombre}
              onChange={handleChange}
              placeholder="Ej. Sofía Morales Pérez"
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#0F172A]">Curso / Grupo</label>
            <input
              type="text"
              name="grupo"
              value={form.grupo}
              onChange={handleChange}
              placeholder="Ej. Robótica ZMROBO"
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#0F172A]">Nivel</label>
            <select
              name="nivel"
              value={form.nivel}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A]"
            >
              <option value="Básico">Básico</option>
              <option value="Intermedio">Intermedio</option>
              <option value="Avanzado">Avanzado</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#0F172A]">Asistencia (%)</label>
            <input
              type="number"
              name="asistencia"
              min="0"
              max="100"
              value={form.asistencia}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#0F172A]">Puntos iniciales</label>
            <input
              type="number"
              name="puntos"
              min="0"
              value={form.puntos}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#0F172A]">Progreso (%)</label>
            <input
              type="number"
              name="progreso"
              min="0"
              max="100"
              value={form.progreso}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#0F172A]">Estado de cuenta</label>
            <select
              name="estado"
              value={form.estado}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A]"
            >
              <option value="Activo">Activo</option>
              <option value="Inactivo">Inactivo</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={enviando}
          className="rounded-xl bg-[#0057FF] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0041C4] disabled:opacity-50"
        >
          {enviando ? 'Guardando...' : 'Registrar alumno'}
        </button>
      </form>

      <div className="rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-sm">
        <h3 style={{ color: '#0F172A' }} className="mb-4 text-lg font-bold text-[#0F172A]">
          Alumnos Registrados ({alumnos.length})
        </h3>

        {cargando ? (
          <p className="text-sm text-[#475569]">Cargando alumnos...</p>
        ) : alumnos.length === 0 ? (
          <p className="text-sm text-[#475569]">No hay alumnos registrados aún.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#475569]">
                  <th className="px-3 py-2">Alumno</th>
                  <th className="px-3 py-2">Grupo / Curso</th>
                  <th className="px-3 py-2">Nivel</th>
                  <th className="px-3 py-2">Asistencia</th>
                  <th className="px-3 py-2">Puntos</th>
                  <th className="px-3 py-2">Progreso</th>
                  <th className="px-3 py-2">Estado</th>
                  <th className="px-3 py-2 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {alumnos.map((a) => (
                  <tr key={a.id}>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E0F2FE] text-xs font-black text-[#0057FF]">
                          {obtenerIniciales(a.nombre)}
                        </span>
                        <span className="font-semibold text-[#0F172A]">{a.nombre}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-[#334155]">{a.grupo || 'General'}</td>
                    <td className="px-3 py-2.5 text-[#334155]">{a.nivel || 'Básico'}</td>
                    <td className="px-3 py-2.5 font-semibold text-[#0F172A]">{a.asistencia ?? 0}%</td>
                    <td className="px-3 py-2.5 font-bold text-[#0057FF]">{a.puntos ?? 0} pts</td>
                    <td className="px-3 py-2.5 text-[#334155]">{a.progreso ?? 0}%</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          (a.estado || 'Activo') === 'Activo'
                            ? 'bg-[#DCFCE7] text-[#166534]'
                            : 'bg-[#F1F5F9] text-[#475569]'
                        }`}
                      >
                        {a.estado || 'Activo'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => eliminarAlumno(a.id, a.nombre)}
                        className="rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-3 py-1 text-xs font-bold text-[#991B1B]"
                      >
                        Eliminar
                      </button>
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