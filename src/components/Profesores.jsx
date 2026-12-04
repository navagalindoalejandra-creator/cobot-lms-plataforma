
import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

const PERMISOS_STORAGE_KEY = 'cobot_lms_permisos_profesores_v1';

const leerPermisosLocal = () => {
  try {
    const raw = localStorage.getItem(PERMISOS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const guardarPermisosLocal = (mapa) => {
  try {
    localStorage.setItem(PERMISOS_STORAGE_KEY, JSON.stringify(mapa));
  } catch {
    // Ignorar fallo de almacenamiento local
  }
};

const estadoInicial = {
  nombre: '',
  email: '',
  especialidad: '',
  estado: 'Activo',
  permisos: 'Grupos, tareas y seguimiento',
};

export default function Profesores() {
  const [profesores, setProfesores] = useState([]);
  const [permisosPorId, setPermisosPorId] = useState(() => leerPermisosLocal());
  const [form, setForm] = useState(estadoInicial);
  const [editandoId, setEditandoId] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const cargarProfesores = async () => {
    setCargando(true);
    setMensaje(null);

    const { data, error } = await supabase
      .from('profesores')
      .select('*')
      .order('id', { ascending: false });

    if (error) {
      setMensaje({ tipo: 'error', texto: error.message });
    } else {
      setProfesores(data || []);
    }

    setCargando(false);
  };

  useEffect(() => {
    cargarProfesores();
  }, []);

  const limpiarFormulario = () => {
    setForm(estadoInicial);
    setEditandoId(null);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const asignarPermisoEnMapa = (id, permiso) => {
    const actualizado = { ...permisosPorId, [id]: permiso };
    setPermisosPorId(actualizado);
    guardarPermisosLocal(actualizado);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.nombre.trim() || !form.email.trim()) {
      setMensaje({
        tipo: 'error',
        texto: 'Nombre y correo electrónico son obligatorios.',
      });
      return;
    }

    setGuardando(true);
    setMensaje(null);

    const payload = {
      nombre: form.nombre.trim(),
      email: form.email.trim().toLowerCase(),
      especialidad: form.especialidad.trim() || null,
      estado: form.estado,
    };

    try {
      if (editandoId !== null) {
        const { error } = await supabase
          .from('profesores')
          .update(payload)
          .eq('id', editandoId);

        if (error) throw error;

        asignarPermisoEnMapa(editandoId, form.permisos);

        setMensaje({
          tipo: 'exito',
          texto: 'Profesor actualizado correctamente.',
        });
      } else {
        const { data, error } = await supabase
          .from('profesores')
          .insert([payload])
          .select();

        if (error) throw error;

        const nuevoId = data?.[0]?.id;

        if (nuevoId) {
          asignarPermisoEnMapa(nuevoId, form.permisos);
        }

        setMensaje({
          tipo: 'exito',
          texto: 'Profesor registrado correctamente.',
        });
      }

      limpiarFormulario();
      await cargarProfesores();
    } catch (error) {
      setMensaje({
        tipo: 'error',
        texto: error.message || 'No fue posible guardar el profesor.',
      });
    } finally {
      setGuardando(false);
    }
  };

  const handleEditar = (prof) => {
    setEditandoId(prof.id);

    setForm({
      nombre: prof.nombre || '',
      email: prof.email || '',
      especialidad: prof.especialidad || '',
      estado: prof.estado || 'Activo',
      permisos:
        permisosPorId[prof.id] || 'Grupos, tareas y seguimiento',
    });

    setMensaje(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEliminar = async (prof) => {
    const confirmar = window.confirm(
      `¿Eliminar al profesor "${prof.nombre}"?`
    );

    if (!confirmar) return;

    setMensaje(null);

    const { error } = await supabase
      .from('profesores')
      .delete()
      .eq('id', prof.id);

    if (error) {
      setMensaje({ tipo: 'error', texto: error.message });
    } else {
      if (editandoId === prof.id) {
        limpiarFormulario();
      }

      const actualizado = { ...permisosPorId };
      delete actualizado[prof.id];

      setPermisosPorId(actualizado);
      guardarPermisosLocal(actualizado);

      setMensaje({
        tipo: 'exito',
        texto: 'Profesor eliminado correctamente.',
      });

      await cargarProfesores();
    }
  };

  const filtrados = profesores.filter((p) => {
    const q = busqueda.toLowerCase().trim();

    if (!q) return true;

    return (
      (p.nombre || '').toLowerCase().includes(q) ||
      (p.email || '').toLowerCase().includes(q) ||
      (p.especialidad || '').toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ color: '#0f172a' }} className="space-y-6 text-[#0f172a]">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#cbd5e1] bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-[#0f172a]">
            Gestión de Docentes · Cobot Academy
          </h2>

          <p className="mt-1 text-sm text-[#334155]">
            Registra y administra la información académica de los profesores.
          </p>
        </div>

        <div className="rounded-xl bg-[#eef2ff] px-4 py-2 text-sm font-semibold text-[#3730a3]">
          Total: {profesores.length}
        </div>
      </div>

      {mensaje && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            mensaje.tipo === 'exito'
              ? 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]'
              : 'border-[#fecaca] bg-[#fef2f2] text-[#991b1b]'
          }`}
          role="alert"
        >
          {mensaje.texto}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-[#cbd5e1] bg-white p-6 shadow-sm"
      >
        <h3 className="text-lg font-semibold text-[#0f172a]">
          {editandoId !== null ? 'Editar Profesor' : 'Nuevo Profesor'}
        </h3>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-sm font-medium text-[#0f172a]">
              Nombre completo *
            </label>

            <input
              type="text"
              name="nombre"
              value={form.nombre}
              onChange={handleChange}
              placeholder="Ej. Fatima López Gutiérrez"
              className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-sm text-[#0f172a]"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-[#0f172a]">
              Correo electrónico *
            </label>

            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="docente@cobot.edu.mx"
              className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-sm text-[#0f172a]"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-[#0f172a]">
              Especialidad / Área
            </label>

            <input
              type="text"
              name="especialidad"
              value={form.especialidad}
              onChange={handleChange}
              placeholder="Robótica / Python / Inglés"
              className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-sm text-[#0f172a]"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-[#0f172a]">
              Estado
            </label>

            <select
              name="estado"
              value={form.estado}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-sm text-[#0f172a]"
            >
              <option value="Activo">Activo</option>
              <option value="Inactivo">Inactivo</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-[#0f172a]">
              Permisos operativos
            </label>

            <select
              name="permisos"
              value={form.permisos}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-sm text-[#0f172a]"
            >
              <option value="Grupos, tareas y seguimiento">
                Grupos, tareas y seguimiento
              </option>
              <option value="Reportes y gamificación">
                Reportes y gamificación
              </option>
              <option value="Solo lectura y asistencia">
                Solo lectura y asistencia
              </option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={guardando}
            className="rounded-xl bg-[#4338ca] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3730a3] disabled:opacity-50"
          >
            {guardando
              ? 'Guardando...'
              : editandoId !== null
                ? 'Guardar cambios'
                : 'Registrar profesor'}
          </button>

          {editandoId !== null && (
            <button
              type="button"
              onClick={limpiarFormulario}
              className="rounded-xl border border-[#cbd5e1] bg-white px-4 py-2.5 text-sm font-medium text-[#0f172a]"
            >
              Cancelar edición
            </button>
          )}
        </div>
      </form>

      <div className="space-y-4 rounded-2xl border border-[#cbd5e1] bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h3 className="text-lg font-semibold text-[#0f172a]">
            Lista de Profesores
          </h3>

          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre, correo o especialidad..."
            className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-sm text-[#0f172a] sm:w-72"
          />
        </div>

        {cargando ? (
          <p className="py-6 text-sm text-[#475569]">
            Cargando profesores desde Supabase...
          </p>
        ) : filtrados.length === 0 ? (
          <p className="py-6 text-sm text-[#475569]">
            No hay profesores registrados.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#e2e8f0] text-xs uppercase tracking-wider text-[#475569]">
                  <th className="px-3 py-3">Nombre</th>
                  <th className="px-3 py-3">Correo</th>
                  <th className="px-3 py-3">Especialidad</th>
                  <th className="px-3 py-3">Permisos operativos</th>
                  <th className="px-3 py-3">Estado</th>
                  <th className="px-3 py-3 text-right">Acciones</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#f1f5f9]">
                {filtrados.map((prof) => (
                  <tr key={prof.id} className="hover:bg-[#f8fafc]">
                    <td className="px-3 py-3 font-medium text-[#0f172a]">
                      {prof.nombre}
                    </td>

                    <td className="px-3 py-3 text-[#334155]">
                      {prof.email}
                    </td>

                    <td className="px-3 py-3 text-[#334155]">
                      {prof.especialidad || '—'}
                    </td>

                    <td className="px-3 py-3">
                      <select
                        aria-label={`Permisos de ${prof.nombre}`}
                        value={
                          permisosPorId[prof.id] ||
                          'Grupos, tareas y seguimiento'
                        }
                        onChange={(e) =>
                          asignarPermisoEnMapa(prof.id, e.target.value)
                        }
                        className="rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-1 text-xs font-medium text-[#0f172a]"
                      >
                        <option value="Grupos, tareas y seguimiento">
                          Grupos, tareas y seguimiento
                        </option>
                        <option value="Reportes y gamificación">
                          Reportes y gamificación
                        </option>
                        <option value="Solo lectura y asistencia">
                          Solo lectura y asistencia
                        </option>
                      </select>
                    </td>

                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          (prof.estado || 'Activo').toLowerCase() === 'activo'
                            ? 'bg-[#dcfce7] text-[#166534]'
                            : 'bg-[#f1f5f9] text-[#334155]'
                        }`}
                      >
                        {prof.estado || 'Activo'}
                      </span>
                    </td>

                    <td className="px-3 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleEditar(prof)}
                          className="rounded-lg border border-[#fde68a] bg-[#fef3c7] px-3 py-1.5 text-xs font-semibold text-[#92400e]"
                        >
                          Editar
                        </button>

                        <button
                          type="button"
                          onClick={() => handleEliminar(prof)}
                          className="rounded-lg border border-[#fecaca] bg-[#fee2e2] px-3 py-1.5 text-xs font-semibold text-[#991b1b]"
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
