import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

const CLASES_KEY = 'cobot_lms_clases_muestra_v2';
const HORARIOS_KEY = 'cobot_lms_horarios_v2';

const leerLista = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

export default function ReservaClaseMuestraPublica({ onVolverLogin }) {
  const [profesores, setProfesores] = useState([]);
  const [horariosDisponibles] = useState(() =>
    leerLista(HORARIOS_KEY, [
      { id: 101, dias: 'Sábados', franja: '09:30 - 10:30', referencia: 'Clase Muestra Robótica' },
      { id: 102, dias: 'Sábados', franja: '10:30 - 11:30', referencia: 'Clase Muestra Programación' },
    ])
  );
  const [form, setForm] = useState({
    alumno: '',
    edad: '',
    tutor: '',
    telefono: '',
    correo: '',
    programa: 'Robótica',
    horarioId: '',
    fecha: new Date().toISOString().slice(0, 10),
    profesor: '',
  });
  const [confirmacion, setConfirmacion] = useState(null);

  useEffect(() => {
    const cargarProfesores = async () => {
      const { data } = await supabase
        .from('profesores')
        .select('id, nombre, especialidad')
        .order('nombre', { ascending: true });
      const lista = data || [];
      setProfesores(lista);
      if (lista.length > 0) {
        setForm((prev) => ({ ...prev, profesor: prev.profesor || lista[0].nombre }));
      }
    };
    cargarProfesores();
  }, []);

  useEffect(() => {
    if (horariosDisponibles.length > 0 && !form.horarioId) {
      setForm((prev) => ({ ...prev, horarioId: String(horariosDisponibles[0].id) }));
    }
  }, [horariosDisponibles, form.horarioId]);

  const crearReserva = (e) => {
    e.preventDefault();
    if (!form.alumno.trim() || !form.tutor.trim()) return;

    const hor = horariosDisponibles.find((h) => String(h.id) === String(form.horarioId));
    const horaTexto = hor ? `${hor.dias} · ${hor.franja}` : 'Por confirmar';

    const nuevaReserva = {
      id: Date.now(),
      alumno: form.alumno.trim(),
      edad: form.edad ? Number(form.edad) : '',
      tutor: form.tutor.trim(),
      telefono: form.telefono.trim(),
      correo: form.correo.trim(),
      programa: form.programa,
      fecha: form.fecha,
      hora: horaTexto,
      profesor: form.profesor || 'Por asignar',
      estado: 'Pendiente',
    };

    const actuales = leerLista(CLASES_KEY, []);
    const guardadas = [nuevaReserva, ...actuales];
    try {
      localStorage.setItem(CLASES_KEY, JSON.stringify(guardadas));
    } catch {
      // Sin acción si no hay espacio
    }

    setConfirmacion(nuevaReserva);
    setForm((prev) => ({
      ...prev,
      alumno: '',
      edad: '',
      tutor: '',
      telefono: '',
      correo: '',
    }));
  };

  return (
    <div style={{ color: '#0f172a' }} className="min-h-screen bg-[#f1f5f9] p-4 sm:p-8 text-[#0f172a]">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#cbd5e1] bg-white p-6 shadow-sm">
          <div>
            <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-xs font-bold text-[#3730a3]">
              COBOT ACADEMY · ENLACE DE RESERVA
            </span>
            <h1 style={{ color: '#0f172a' }} className="mt-2 text-2xl font-extrabold text-[#0f172a]">
              Reserva de Clase Muestra
            </h1>
            <p className="mt-1 text-xs text-[#334155]">
              Completa los datos, selecciona el programa y elige un horario disponible para generar tu cita.
            </p>
          </div>
          {onVolverLogin && (
            <button
              type="button"
              onClick={onVolverLogin}
              className="rounded-xl border border-[#cbd5e1] bg-white px-4 py-2 text-xs font-semibold text-[#0f172a] hover:bg-[#f8fafc]"
            >
              Ir a inicio de sesión
            </button>
          )}
        </div>

        {confirmacion && (
          <div className="rounded-2xl border border-[#bbf7d0] bg-[#f0fdf4] p-5 text-sm text-[#166534] space-y-1">
            <p className="font-bold">Reserva registrada (Folio #{confirmacion.id})</p>
            <p className="text-xs">
              Alumno: <span className="font-semibold">{confirmacion.alumno}</span> · Programa:{' '}
              <span className="font-semibold">{confirmacion.programa}</span>
            </p>
            <p className="text-xs">
              Fecha: <span className="font-semibold">{confirmacion.fecha}</span> · Horario:{' '}
              <span className="font-semibold">{confirmacion.hora}</span> · Estado:{' '}
              <span className="font-semibold">{confirmacion.estado}</span>
            </p>
          </div>
        )}

        <form
          onSubmit={crearReserva}
          className="rounded-2xl border border-[#cbd5e1] bg-white p-6 shadow-sm space-y-5"
        >
          <div className="space-y-3">
            <h2 style={{ color: '#0f172a' }} className="text-base font-bold text-[#0f172a]">
              1. Datos del Prospecto y Tutor
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0f172a]">
                  Nombre del alumno *
                </label>
                <input
                  type="text"
                  required
                  value={form.alumno}
                  onChange={(e) => setForm({ ...form, alumno: e.target.value })}
                  placeholder="Nombre completo del alumno"
                  className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-sm text-[#0f172a]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0f172a]">Edad *</label>
                <input
                  type="number"
                  min="4"
                  max="99"
                  required
                  value={form.edad}
                  onChange={(e) => setForm({ ...form, edad: e.target.value })}
                  placeholder="Ej. 10"
                  className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-sm text-[#0f172a]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0f172a]">
                  Nombre del tutor *
                </label>
                <input
                  type="text"
                  required
                  value={form.tutor}
                  onChange={(e) => setForm({ ...form, tutor: e.target.value })}
                  placeholder="Madre, padre o tutor"
                  className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-sm text-[#0f172a]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0f172a]">Teléfono *</label>
                <input
                  type="tel"
                  required
                  value={form.telefono}
                  onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                  placeholder="Ej. 246 123 4567"
                  className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-sm text-[#0f172a]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#0f172a]">
                  Correo electrónico *
                </label>
                <input
                  type="email"
                  required
                  value={form.correo}
                  onChange={(e) => setForm({ ...form, correo: e.target.value })}
                  placeholder="tutor@correo.com"
                  className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-sm text-[#0f172a]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-[#f1f5f9] pt-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0f172a]">
                2. Programa o área de interés
              </label>
              <select
                value={form.programa}
                onChange={(e) => setForm({ ...form, programa: e.target.value })}
                className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-sm text-[#0f172a]"
              >
                <option value="Robótica">Robótica</option>
                <option value="Programación">Programación</option>
                <option value="Idiomas">Idiomas</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0f172a]">
                Fecha tentativa
              </label>
              <input
                type="date"
                value={form.fecha}
                onChange={(e) => setForm({ ...form, fecha: e.target.value })}
                className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-sm text-[#0f172a]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0f172a]">
                3. Horario disponible
              </label>
              <select
                value={form.horarioId}
                onChange={(e) => setForm({ ...form, horarioId: e.target.value })}
                className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-sm text-[#0f172a]"
              >
                {horariosDisponibles.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.dias} · {h.franja} ({h.referencia})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {profesores.length > 0 && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0f172a]">
                Profesor sugerido / disponible
              </label>
              <select
                value={form.profesor}
                onChange={(e) => setForm({ ...form, profesor: e.target.value })}
                className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-sm text-[#0f172a]"
              >
                <option value="Por asignar">Por asignar en administración</option>
                {profesores.map((p) => (
                  <option key={p.id} value={p.nombre}>
                    {p.nombre} {p.especialidad ? `(${p.especialidad})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-[#4338ca] py-2.5 text-sm font-semibold text-white transition hover:bg-[#3730a3]"
          >
            4. Confirmar y guardar reserva de clase muestra
          </button>
        </form>
      </div>
    </div>
  );
}