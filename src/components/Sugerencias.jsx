import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

const TIPOS = ['Sugerencia', 'Opinión', 'Queja'];
const ESTADOS = ['Nueva', 'En revisión', 'Atendida'];

export default function Sugerencias({ rol = 'Alumno', alumnoId = null }) {
  const esAdmin = rol === 'Administración';
  const [lista, setLista] = useState([]);
  const [alumno, setAlumno] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [form, setForm] = useState({ tipo: 'Sugerencia', mensaje: '' });

  const avisar = (tipo, texto) => {
    setMensaje({ tipo, texto });
    setTimeout(() => setMensaje(null), 3500);
  };

  const cargar = async () => {
    setCargando(true);

    if (!esAdmin && alumnoId) {
      const { data } = await supabase
        .from('alumnos')
        .select('id, nombre')
        .eq('id', alumnoId)
        .maybeSingle();
      setAlumno(data);
    }

    let consulta = supabase
      .from('sugerencias')
      .select('*')
      .order('creado_en', { ascending: false });
    if (!esAdmin) consulta = consulta.eq('alumno_id', String(alumnoId ?? ''));

    const { data, error } = await consulta;
    if (error) avisar('error', `No se pudo cargar: ${error.message}`);
    else setLista(data || []);
    setCargando(false);
  };

  useEffect(() => {
    cargar();
  }, []);

  const enviar = async (e) => {
    e.preventDefault();
    if (!form.mensaje.trim() || !alumnoId) return;
    setEnviando(true);
    const { error } = await supabase.from('sugerencias').insert([
      {
        alumno_id: String(alumnoId),
        alumno_nombre: alumno?.nombre || null,
        tipo: form.tipo,
        mensaje: form.mensaje.trim(),
      },
    ]);
    setEnviando(false);
    if (error) {
      avisar('error', `No se pudo enviar: ${error.message}`);
      return;
    }
    setForm({ tipo: 'Sugerencia', mensaje: '' });
    avisar('ok', 'Gracias, tu mensaje fue enviado a Administración.');
    await cargar();
  };

  const cambiarEstado = async (id, estado) => {
    const { error } = await supabase.from('sugerencias').update({ estado }).eq('id', id);
    if (error) avisar('error', `No se pudo actualizar: ${error.message}`);
    else setLista((prev) => prev.map((s) => (s.id === id ? { ...s, estado } : s)));
  };

  const colorTipo = (t) =>
    t === 'Queja'
      ? 'bg-[#FEE2E2] text-[#991B1B]'
      : t === 'Opinión'
        ? 'bg-[#EAF1FF] text-[#0041C4]'
        : 'bg-[#DCFCE7] text-[#166534]';

  return (
    <div className="space-y-6 text-[#0F172A]">
      <div>
        <h2 className="text-xl font-semibold">Sugerencias, opiniones y quejas</h2>
        <p className="mt-1 text-sm text-[#64748B]">
          {esAdmin
            ? 'Mensajes enviados por padres, tutores y alumnos.'
            : 'Cuéntanos cómo mejorar. Tu mensaje llega directamente a Administración.'}
        </p>
      </div>

      {mensaje && (
        <div
          role="alert"
          className={`rounded-lg border px-4 py-3 text-sm font-semibold ${
            mensaje.tipo === 'ok'
              ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
              : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
          }`}
        >
          {mensaje.texto}
        </div>
      )}

      {!esAdmin && (
        <form onSubmit={enviar} className="space-y-4 rounded-xl border border-[#E5E9F2] bg-white p-6">
          <h3 className="text-base font-semibold">Nuevo mensaje</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">Tipo</label>
              <select
                value={form.tipo}
                onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
              >
                {TIPOS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="mb-1 block text-xs font-semibold">Mensaje</label>
              <textarea
                rows="3"
                required
                value={form.mensaje}
                onChange={(e) => setForm({ ...form, mensaje: e.target.value })}
                placeholder="Escribe aquí tu sugerencia, opinión o queja"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={enviando || !alumnoId}
            className="rounded-lg bg-[#0057FF] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0041C4] disabled:opacity-50"
          >
            {enviando ? 'Enviando…' : 'Enviar'}
          </button>
        </form>
      )}

      <div className="rounded-xl border border-[#E5E9F2] bg-white">
        <div className="border-b border-[#E5E9F2] px-6 py-3">
          <h3 className="text-sm font-semibold">
            {esAdmin ? 'Mensajes recibidos' : 'Mis mensajes'} ({lista.length})
          </h3>
        </div>
        <div className="divide-y divide-[#F1F5F9] px-6">
          {cargando ? (
            <p className="py-4 text-sm text-[#64748B]">Cargando…</p>
          ) : lista.length === 0 ? (
            <p className="py-4 text-sm text-[#64748B]">Aún no hay mensajes.</p>
          ) : (
            lista.map((s) => (
              <div key={s.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${colorTipo(s.tipo)}`}>
                      {s.tipo}
                    </span>
                    {esAdmin && (
                      <span className="text-xs font-semibold text-[#334155]">
                        {s.alumno_nombre || `Alumno #${s.alumno_id}`}
                      </span>
                    )}
                    <span className="text-xs text-[#64748B]">
                      {new Date(s.creado_en).toLocaleString('es-MX')}
                    </span>
                  </div>
                  <p className="text-sm text-[#0F172A]">{s.mensaje}</p>
                </div>
                {esAdmin ? (
                  <select
                    value={s.estado}
                    onChange={(e) => cambiarEstado(s.id, e.target.value)}
                    className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold"
                  >
                    {ESTADOS.map((e) => (
                      <option key={e} value={e}>
                        {e}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="rounded-full bg-[#F1F5F9] px-3 py-1 text-xs font-semibold text-[#334155]">
                    {s.estado}
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
