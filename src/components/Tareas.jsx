import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

export default function Planeaciones() {
  const [planeaciones, setPlaneaciones] = useState([]);
  const [profesores, setProfesores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [mensaje, setMensaje] = useState(null);

  const formInicial = {
    titulo: '',
    descripcion: '',
    fecha_entrega: '',
    alumno_id: '',
  };

  const [form, setForm] = useState(formInicial);

  useEffect(() => {
    cargarDatos();
  }, []);

  const mostrarAlerta = (tipo, texto) => {
    setMensaje({ tipo, texto });
    setTimeout(() => setMensaje(null), 4000);
  };

  const cargarDatos = async () => {
    setLoading(true);
    const [{ data: tareasData, error: tareasError }, { data: profData }] =
      await Promise.all([
        supabase.from('tareas').select('*').order('id', { ascending: false }),
        supabase.from('profesores').select('id, nombre, especialidad').order('nombre', { ascending: true }),
      ]);

    if (tareasError) {
      mostrarAlerta('error', `Error al cargar planeaciones: ${tareasError.message}`);
    } else {
      setPlaneaciones(tareasData || []);
    }

    setProfesores(profData || []);
    setLoading(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const limpiarFormulario = () => {
    setForm(formInicial);
    setEditandoId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.titulo.trim()) {
      mostrarAlerta('error', 'El título de la planeación es obligatorio.');
      return;
    }

    setGuardando(true);

    const payload = {
      titulo: form.titulo.trim(),
      descripcion: form.descripcion.trim() || null,
      fecha_entrega: form.fecha_entrega ? form.fecha_entrega : null,
      alumno_id: form.alumno_id ? Number(form.alumno_id) : null,
    };

    if (editandoId) {
      const { error } = await supabase
        .from('tareas')
        .update(payload)
        .eq('id', editandoId);

      if (error) {
        mostrarAlerta('error', `No se pudo actualizar la planeación: ${error.message}`);
      } else {
        mostrarAlerta('exito', 'Planeación actualizada correctamente.');
        limpiarFormulario();
        await cargarDatos();
      }
    } else {
      const { error } = await supabase
        .from('tareas')
        .insert([payload]);

      if (error) {
        mostrarAlerta('error', `No se pudo registrar la planeación: ${error.message}`);
      } else {
        mostrarAlerta('exito', 'Planeación registrada correctamente.');
        limpiarFormulario();
        await cargarDatos();
      }
    }

    setGuardando(false);
  };

  const iniciarEdicion = (item) => {
    setEditandoId(item.id);
    setForm({
      titulo: item.titulo || '',
      descripcion: item.descripcion || '',
      fecha_entrega: item.fecha_entrega ? String(item.fecha_entrega).slice(0, 10) : '',
      alumno_id: item.alumno_id ?? '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const eliminarPlaneacion = async (item) => {
    const confirmar = window.confirm(
      `¿Seguro que deseas eliminar la planeación "${item.titulo}"?`
    );
    if (!confirmar) return;

    const { error } = await supabase
      .from('tareas')
      .delete()
      .eq('id', item.id);

    if (error) {
      mostrarAlerta('error', `No se pudo eliminar: ${error.message}`);
    } else {
      mostrarAlerta('exito', 'Planeación eliminada.');
      if (editandoId === item.id) limpiarFormulario();
      await cargarDatos();
    }
  };

  const obtenerNombreProfesor = (profId) => {
    if (!profId) return 'General / Sin asignar';
    const encontrado = profesores.find((p) => p.id === profId);
    return encontrado ? encontrado.nombre : `Docente #${profId}`;
  };

  const planeacionesFiltradas = planeaciones.filter((p) => {
    const termino = busqueda.toLowerCase();
    return (
      (p.titulo || '').toLowerCase().includes(termino) ||
      (p.descripcion || '').toLowerCase().includes(termino) ||
      obtenerNombreProfesor(p.alumno_id).toLowerCase().includes(termino)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-white p-6 shadow-sm border border-slate-200 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Planeaciones Docentes · Cobot Academy
          </h2>
          <p className="text-sm text-slate-600">
            Registro y revisión de planeaciones de maestros para seguimiento de administración.
          </p>
        </div>
        <span className="inline-flex w-fit items-center rounded-full bg-indigo-50 px-3.5 py-1.5 text-sm font-semibold text-indigo-700">
          Total: {planeaciones.length}
        </span>
      </div>

      {mensaje && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            mensaje.tipo === 'exito'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {mensaje.texto}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">
            {editandoId ? 'Editar Planeación' : 'Nueva Planeación'}
          </h3>
          {editandoId && (
            <button
              type="button"
              onClick={limpiarFormulario}
              className="text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Cancelar edición
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-800">
              Título o tema de planeación *
            </label>
            <input
              type="text"
              name="titulo"
              value={form.titulo}
              onChange={handleChange}
              placeholder="Ej. Planeación Sem. 3: Sensores ultrasónicos y lógica en ZMROBO"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-800">
              Profesor / Docente
            </label>
            <select
              name="alumno_id"
              value={form.alumno_id}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">General / Sin asignar</option>
              {profesores.map((prof) => (
                <option key={prof.id} value={prof.id}>
                  {prof.nombre} {prof.especialidad ? `(${prof.especialidad})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-800">
              Fecha de clase / sesión
            </label>
            <input
              type="date"
              name="fecha_entrega"
              value={form.fecha_entrega}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-800">
              Objetivo, actividades o materiales de planeación
            </label>
            <input
              type="text"
              name="descripcion"
              value={form.descripcion}
              onChange={handleChange}
              placeholder="Objetivo de la sesión, dinámica, práctica o recursos..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={guardando}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {guardando
              ? 'Guardando...'
              : editandoId
              ? 'Guardar cambios'
              : 'Registrar planeación'}
          </button>

          <button
            type="button"
            onClick={limpiarFormulario}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-slate-50"
          >
            Limpiar
          </button>
        </div>
      </form>

      <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200 space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h3 className="text-lg font-semibold text-slate-900">
            Planeaciones Registradas
          </h3>
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por tema, objetivo o profesor..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none sm:w-80"
          />
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-600">
            Cargando planeaciones desde Supabase...
          </p>
        ) : planeacionesFiltradas.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-600">
            No hay planeaciones registradas que coincidan.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Tema / Planeación</th>
                  <th className="px-4 py-3">Detalle / Objetivo</th>
                  <th className="px-4 py-3">Profesor</th>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {planeacionesFiltradas.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {item.titulo}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {item.descripcion || '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {obtenerNombreProfesor(item.alumno_id)}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {item.fecha_entrega || 'Sin fecha'}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => iniciarEdicion(item)}
                        className="rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-100"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => eliminarPlaneacion(item)}
                        className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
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