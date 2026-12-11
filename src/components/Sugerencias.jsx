import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import { BTN, CARD, Encabezado, INPUT, LABEL, MINI_DEL, MINI_VER, Vacio, confirmar, useToast } from './ui';

const TIPOS = ['Sugerencia', 'Opinión', 'Queja'];
const ESTADOS = ['Nueva', 'En revisión', 'Atendida'];
const colorTipo = (t) =>
  t === 'Queja' ? 'bg-[#FEE2E2] text-[#991B1B]' : t === 'Opinión' ? 'bg-[#EAF1FF] text-[#0041C4]' : 'bg-[#DCFCE7] text-[#166534]';
const colorEstado = (e) =>
  e === 'Atendida' ? 'bg-[#DCFCE7] text-[#166534]' : e === 'En revisión' ? 'bg-[#FEF3C7] text-[#92400E]' : 'bg-[#E0F2FE] text-[#0057FF]';

export default function Sugerencias({ rol = 'Alumno', alumnoId = null }) {
  const esAdmin = rol === 'Administración';
  const [lista, setLista] = useState([]);
  const [alumno, setAlumno] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [form, setForm] = useState({ tipo: 'Sugerencia', mensaje: '' });
  const [fTipo, setFTipo] = useState('todos');
  const [fEstado, setFEstado] = useState('todos');
  const [respuestas, setRespuestas] = useState({});
  const [notificar, toast] = useToast();

  const cargar = async () => {
    if (!esAdmin && alumnoId) {
      const { data } = await supabase.from('alumnos').select('id, nombre').eq('id', alumnoId).maybeSingle();
      setAlumno(data);
    }
    let q = supabase.from('sugerencias').select('*').order('creado_en', { ascending: false });
    if (!esAdmin) q = q.eq('alumno_id', String(alumnoId ?? ''));
    const { data, error } = await q;
    if (error) notificar(`No se pudo cargar: ${error.message}`);
    else {
      setLista(data || []);
      setRespuestas(Object.fromEntries((data || []).map((s) => [s.id, s.respuesta || ''])));
    }
    setCargando(false);
  };
  useEffect(() => { cargar(); }, []);

  const visibles = useMemo(
    () => lista.filter((s) => (fTipo === 'todos' || s.tipo === fTipo) && (fEstado === 'todos' || s.estado === fEstado)),
    [lista, fTipo, fEstado]
  );

  const enviar = async (e) => {
    e.preventDefault();
    if (!form.mensaje.trim() || !alumnoId) return;
    setEnviando(true);
    const { error } = await supabase.from('sugerencias').insert([
      { alumno_id: String(alumnoId), alumno_nombre: alumno?.nombre || null, tipo: form.tipo, mensaje: form.mensaje.trim() },
    ]);
    setEnviando(false);
    if (error) return notificar(`No se pudo enviar: ${error.message}`);
    setForm({ tipo: 'Sugerencia', mensaje: '' });
    notificar('Gracias, tu mensaje fue enviado a Administración.');
    cargar();
  };

  const cambiarEstado = async (s, estado) => {
    const { error } = await supabase.from('sugerencias').update({ estado }).eq('id', s.id);
    if (error) return notificar(`No se pudo actualizar: ${error.message}`);
    setLista((p) => p.map((x) => (x.id === s.id ? { ...x, estado } : x)));
  };

  const responder = async (s) => {
    const texto = (respuestas[s.id] || '').trim();
    if (!texto) return notificar('Escribe una respuesta primero.', 'error');
    const { error } = await supabase
      .from('sugerencias')
      .update({ respuesta: texto, respondido_en: new Date().toISOString(), estado: 'Atendida' })
      .eq('id', s.id);
    if (error) return notificar(`No se pudo guardar la respuesta: ${error.message}`);
    notificar('Respuesta guardada. El mensaje quedó como Atendida.');
    cargar();
  };

  const eliminar = async (s) => {
    const ok = await confirmar({
      titulo: '¿Eliminar este mensaje?',
      mensaje: `${s.tipo} de ${s.alumno_nombre || 'un alumno'}. Esta acción no se puede deshacer.`,
    });
    if (!ok) return;
    const { error } = await supabase.from('sugerencias').delete().eq('id', s.id);
    if (error) return notificar(`No se pudo eliminar: ${error.message}`);
    notificar('Mensaje eliminado.');
    cargar();
  };

  return (
    <div className="space-y-6 text-[#0F172A]">
      {toast}
      <Encabezado
        titulo="Sugerencias, opiniones y quejas"
        subtitulo={esAdmin ? 'Lee los mensajes de padres y alumnos, cambia su estado, respóndeles o elimínalos.' : 'Cuéntanos cómo mejorar. Tu mensaje llega directamente a Administración.'}
      >
        {esAdmin && (
          <div className="rounded-xl bg-[#EAF1FF] px-4 py-2 text-sm font-semibold text-[#0041C4]">
            Nuevas: {lista.filter((s) => s.estado === 'Nueva').length}
          </div>
        )}
      </Encabezado>

      {!esAdmin && (
        <form onSubmit={enviar} className={`${CARD} space-y-4`}>
          <h3 className="text-base font-semibold">Nuevo mensaje</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div>
              <label className={LABEL}>Tipo</label>
              <select className={INPUT} value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
                {TIPOS.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="md:col-span-3">
              <label className={LABEL}>Mensaje</label>
              <textarea rows="3" required className={INPUT} value={form.mensaje} onChange={(e) => setForm({ ...form, mensaje: e.target.value })} placeholder="Escribe aquí tu sugerencia, opinión o queja" />
            </div>
          </div>
          <button type="submit" disabled={enviando || !alumnoId} className={BTN}>{enviando ? 'Enviando…' : 'Enviar'}</button>
        </form>
      )}

      {esAdmin && (
        <div className="flex flex-wrap gap-2">
          <select className={`${INPUT} !w-auto`} value={fTipo} onChange={(e) => setFTipo(e.target.value)}>
            <option value="todos">Todos los tipos</option>
            {TIPOS.map((t) => <option key={t}>{t}</option>)}
          </select>
          <select className={`${INPUT} !w-auto`} value={fEstado} onChange={(e) => setFEstado(e.target.value)}>
            <option value="todos">Todos los estados</option>
            {ESTADOS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
      )}

      <div className={`${CARD} space-y-3`}>
        <h3 className="text-sm font-semibold">{esAdmin ? 'Mensajes recibidos' : 'Mis mensajes'} ({visibles.length})</h3>
        {cargando ? <p className="text-sm text-[#64748B]">Cargando…</p> : visibles.length === 0 ? <Vacio>Aún no hay mensajes.</Vacio> : visibles.map((s) => (
          <div key={s.id} className="space-y-2 rounded-2xl border border-[#E2E8F0] border-l-4 border-l-[#0057FF] bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${colorTipo(s.tipo)}`}>{s.tipo}</span>
                {esAdmin && <span className="text-xs font-semibold text-[#334155]">{s.alumno_nombre || `Alumno #${s.alumno_id}`}</span>}
                <span className="text-xs text-[#64748B]">{new Date(s.creado_en).toLocaleString('es-MX')}</span>
              </div>
              {esAdmin ? (
                <div className="flex items-center gap-1.5">
                  <select className={`rounded-full px-3 py-1 text-xs font-semibold ${colorEstado(s.estado)}`} value={s.estado} onChange={(e) => cambiarEstado(s, e.target.value)}>
                    {ESTADOS.map((e) => <option key={e}>{e}</option>)}
                  </select>
                  <button type="button" className={MINI_DEL} onClick={() => eliminar(s)}>Eliminar</button>
                </div>
              ) : (
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${colorEstado(s.estado)}`}>{s.estado}</span>
              )}
            </div>
            <p className="text-sm">{s.mensaje}</p>

            {esAdmin ? (
              <div className="space-y-2">
                <textarea rows="2" className={INPUT} placeholder="Escribe una respuesta para el alumno / tutor…" value={respuestas[s.id] ?? ''} onChange={(e) => setRespuestas({ ...respuestas, [s.id]: e.target.value })} />
                <button type="button" className={MINI_VER} onClick={() => responder(s)}>{s.respuesta ? 'Actualizar respuesta' : 'Responder y marcar atendida'}</button>
              </div>
            ) : (
              s.respuesta && (
                <div className="rounded-xl border border-[#BBF7D0] border-l-4 border-l-[#22C55E] bg-[#F0FDF4] p-3 text-sm">
                  <p className="text-xs font-semibold text-[#166534]">Respuesta de Cobot Academy</p>
                  <p>{s.respuesta}</p>
                </div>
              )
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
