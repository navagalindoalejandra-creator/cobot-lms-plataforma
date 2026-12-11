import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import { PRECIOS } from './catalogoCobot';
import { BTN, BTN_SEC, CARD, Encabezado, INPUT, LABEL, MINI_DEL, MINI_EDIT, Vacio, confirmar, useToast } from './ui';

const METODOS = {
  Transferencia: {
    icono: '🏦',
    descripcion: 'SPEI / cuenta Cobot Academy',
    refLabel: 'Clave de rastreo *',
    campos: [
      { k: 'banco', label: 'Banco de origen', ph: 'Ej. BBVA' },
      { k: 'titular', label: 'Nombre del titular', ph: 'Quien hizo la transferencia' },
    ],
  },
  Efectivo: {
    icono: '💵',
    descripcion: 'Pago directo en recepción / caja',
    refLabel: 'Folio de recibo',
    campos: [
      { k: 'recibio', label: 'Recibió el pago', ph: 'Nombre de quien cobró' },
      { k: 'cambio', label: 'Observación (cambio, etc.)', ph: 'Opcional' },
    ],
  },
  Tarjeta: {
    icono: '💳',
    descripcion: 'Débito o crédito',
    refLabel: 'Número de autorización *',
    campos: [
      { k: 'tipo', label: 'Tipo de tarjeta', opciones: ['Débito', 'Crédito'] },
      { k: 'ultimos4', label: 'Últimos 4 dígitos', ph: '1234', max: 4 },
    ],
  },
};
const ESTADOS = ['Pagado', 'Pendiente', 'Atrasado'];
const COLOR = { Pagado: 'bg-[#DCFCE7] text-[#166534]', Atrasado: 'bg-[#FEE2E2] text-[#991B1B]', Pendiente: 'bg-[#FEF3C7] text-[#92400E]' };
const CONCEPTOS = ['Mensualidad', 'Inscripción', 'Paquete (2 ramas / idiomas)', 'Modalidad personalizada', 'Kit / Material', 'Otro'];
const MONTO_SUGERIDO = { Inscripción: 1100, 'Modalidad personalizada': 700 };
const hoyISO = () => new Date().toISOString().slice(0, 10);
const formVacio = () => ({ alumno: '', tutor: '', metodo: 'Transferencia', concepto: CONCEPTOS[0], monto: '', referencia: '', fecha: hoyISO(), estado: 'Pagado', extra: {} });
const leerDetalle = (t) => { try { return t ? JSON.parse(t) : {}; } catch { return {}; } };

export default function PagosModulo({ rol = 'Administración', alumnoId = null }) {
  const esAdmin = rol === 'Administración';
  const [alumnos, setAlumnos] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [form, setForm] = useState(formVacio());
  const [editId, setEditId] = useState(null);
  const [fEstado, setFEstado] = useState('todos');
  const [fMetodo, setFMetodo] = useState('todos');
  const [busca, setBusca] = useState('');
  const [notificar, toast] = useToast();

  const cargar = async () => {
    let q = supabase.from('alumnos').select('id, nombre').order('nombre');
    if (!esAdmin) q = q.eq('id', alumnoId ?? -1);
    const [a, p] = await Promise.all([q, supabase.from('pagos_alumno').select('*').order('id', { ascending: false })]);
    setAlumnos(a.data || []);
    setPagos(p.data || []);
  };
  useEffect(() => { cargar(); }, []);

  const visibles = useMemo(() => {
    const t = busca.trim().toLowerCase();
    return pagos.filter(
      (p) => (fEstado === 'todos' || p.estado === fEstado) && (fMetodo === 'todos' || p.metodo === fMetodo) &&
        (!t || (p.alumno || '').toLowerCase().includes(t) || (p.tutor || '').toLowerCase().includes(t))
    );
  }, [pagos, fEstado, fMetodo, busca]);

  const total = (est) => pagos.filter((p) => p.estado === est).reduce((s, p) => s + (Number(p.monto) || 0), 0);
  const dinero = (n) => `$${Number(n).toLocaleString('es-MX')}`;
  const M = METODOS[form.metodo];

  const guardar = async (e) => {
    e.preventDefault();
    const alum = alumnos.find((a) => String(a.id) === String(form.alumno));
    if (!alum) return notificar('Selecciona un alumno.', 'error');
    if (!(Number(form.monto) > 0)) return notificar('Captura un monto mayor a 0.', 'error');
    if (form.metodo !== 'Efectivo' && !form.referencia.trim()) {
      return notificar(`Falta: ${M.refLabel.replace(' *', '')}.`, 'error');
    }
    const fila = {
      alumno_id: String(alum.id), alumno: alum.nombre, tutor: form.tutor.trim() || 'Administración',
      concepto: form.concepto, monto: Number(form.monto), metodo: form.metodo,
      referencia: form.referencia.trim() || (form.metodo === 'Efectivo' ? `CAJA-${Date.now().toString().slice(-5)}` : ''),
      fecha: form.fecha, estado: form.estado, detalle: JSON.stringify(form.extra),
    };
    const { error } =
      editId !== null
        ? await supabase.from('pagos_alumno').update(fila).eq('id', editId)
        : await supabase.from('pagos_alumno').insert([fila]);
    if (error) return notificar(`No se pudo guardar el pago: ${error.message}`);
    notificar(editId !== null ? 'Pago actualizado.' : `Pago por ${form.metodo} registrado.`);
    setEditId(null);
    setForm({ ...formVacio(), metodo: form.metodo });
    cargar();
  };

  const editar = (p) => {
    const al = alumnos.find((a) => String(a.id) === String(p.alumno_id));
    setEditId(p.id);
    setForm({
      alumno: al ? String(al.id) : '', tutor: p.tutor === 'Administración' ? '' : p.tutor || '', metodo: p.metodo || 'Transferencia',
      concepto: p.concepto || CONCEPTOS[0], monto: String(p.monto ?? ''), referencia: p.referencia || '',
      fecha: p.fecha || hoyISO(), estado: p.estado || 'Pagado', extra: leerDetalle(p.detalle),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cambiarEstado = async (p, estado) => {
    const { error } = await supabase.from('pagos_alumno').update({ estado }).eq('id', p.id);
    if (error) return notificar(`No se pudo actualizar: ${error.message}`);
    setPagos((x) => x.map((y) => (y.id === p.id ? { ...y, estado } : y)));
  };

  const eliminar = async (p) => {
    const ok = await confirmar({
      titulo: '¿Eliminar este pago?',
      mensaje: `${p.alumno} · ${dinero(p.monto)} MXN · ${p.metodo}. Dejará de aparecer en el historial del alumno y del tutor.`,
    });
    if (!ok) return;
    const { error } = await supabase.from('pagos_alumno').delete().eq('id', p.id);
    if (error) return notificar(`No se pudo eliminar: ${error.message}`);
    if (editId === p.id) { setEditId(null); setForm(formVacio()); }
    notificar('Pago eliminado.');
    cargar();
  };

  return (
    <div className="space-y-6 text-[#0F172A]">
      {toast}
      <Encabezado
        titulo="Pagos"
        subtitulo={esAdmin ? 'Registra los pagos por transferencia, efectivo o tarjeta. Los padres solo consultan su historial.' : 'Consulta el historial de pagos y su estado (pagado, pendiente o atrasado).'}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { t: 'Pagado', c: '#166534', bg: 'bg-[#F0FDF4]', g: 'from-[#22C55E] to-[#15803D]', d: 'M22 11.08V12a10 10 0 1 1-5.93-9.14 M22 4 12 14.01l-3-3' },
          { t: 'Pendiente', c: '#92400E', bg: 'bg-[#FFFBEB]', g: 'from-[#FBBF24] to-[#D97706]', d: 'M12 6v6l4 2 M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z' },
          { t: 'Atrasado', c: '#991B1B', bg: 'bg-[#FEF2F2]', g: 'from-[#F87171] to-[#DC2626]', d: 'M12 9v4 M12 17h.01 M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z' },
        ].map((k) => (
          <div key={k.t} className={`cobot-card group flex items-center justify-between rounded-2xl border border-[#E5E9F2] ${k.bg} p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg`}>
            <div>
              <p className="text-xs font-semibold text-[#475569]">{k.t}</p>
              <p className="text-2xl font-extrabold" style={{ color: k.c }}>{dinero(total(k.t))}</p>
            </div>
            <span className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${k.g} text-white shadow transition group-hover:scale-110`}>
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={k.d} /></svg>
            </span>
          </div>
        ))}
      </div>

      {esAdmin && (
        <form onSubmit={guardar} className={`${CARD} space-y-4`}>
          <h3 className="text-base font-semibold">{editId !== null ? 'Editar pago' : 'Registrar pago'}</h3>

          <div>
            <label className={LABEL}>1. ¿Cómo pagó?</label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {Object.entries(METODOS).map(([nombre, m]) => {
                const on = form.metodo === nombre;
                return (
                  <button
                    key={nombre}
                    type="button"
                    onClick={() => setForm({ ...form, metodo: nombre, extra: {}, referencia: '' })}
                    className={`rounded-xl border-2 p-3.5 text-left transition ${on ? 'border-[#0057FF] bg-[#EAF1FF] shadow' : 'border-[#E2E8F0] bg-white hover:border-[#93C5FD]'}`}
                  >
                    <p className="text-lg">{m.icono}</p>
                    <p className={`font-bold ${on ? 'text-[#0057FF]' : ''}`}>{nombre}</p>
                    <p className="text-xs text-[#475569]">{m.descripcion}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className={LABEL}>2. Datos generales</label>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className={LABEL}>Alumno *</label>
                <select className={INPUT} required value={form.alumno} onChange={(e) => setForm({ ...form, alumno: e.target.value })}>
                  <option value="">Selecciona</option>
                  {alumnos.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                </select>
              </div>
              <div>
                <label className={LABEL}>Papá / Tutor</label>
                <input className={INPUT} value={form.tutor} onChange={(e) => setForm({ ...form, tutor: e.target.value })} placeholder="Quien paga" />
              </div>
              <div>
                <label className={LABEL}>Concepto</label>
                <select className={INPUT} value={form.concepto} onChange={(e) => setForm({ ...form, concepto: e.target.value, monto: MONTO_SUGERIDO[e.target.value] ? String(MONTO_SUGERIDO[e.target.value]) : form.monto })}>
                  {[...new Set([form.concepto, ...CONCEPTOS])].map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className={LABEL}>Monto (MXN) *</label>
                <input type="number" min="1" step="0.01" required className={INPUT} value={form.monto} onChange={(e) => setForm({ ...form, monto: e.target.value })} placeholder="Ej. 850" />
                {form.concepto === 'Mensualidad' && (
                  <details className="mt-1 text-[11px] text-[#475569]">
                    <summary className="cursor-pointer font-semibold text-[#0057FF]">Ver tarifas por rama y nivel</summary>
                    {Object.entries(PRECIOS).map(([rama, n]) => (
                      <p key={rama}>{rama}: Spark ${n.Spark} · Builder ${n.Builder} · Master ${n.Master}</p>
                    ))}
                  </details>
                )}
              </div>
              <div>
                <label className={LABEL}>Fecha de pago</label>
                <input type="date" className={INPUT} value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} />
              </div>
              <div>
                <label className={LABEL}>Estado</label>
                <select className={INPUT} value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })}>
                  {ESTADOS.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className={LABEL}>3. Datos de {form.metodo.toLowerCase()}</label>
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#BFDBFE] bg-[#F0F9FF] p-4 md:grid-cols-3">
              <div>
                <label className={LABEL}>{M.refLabel}</label>
                <input className={INPUT} value={form.referencia} onChange={(e) => setForm({ ...form, referencia: e.target.value })} placeholder={form.metodo === 'Efectivo' ? 'Opcional (se genera solo)' : ''} />
              </div>
              {M.campos.map((c) => (
                <div key={c.k}>
                  <label className={LABEL}>{c.label}</label>
                  {c.opciones ? (
                    <select className={INPUT} value={form.extra[c.k] || c.opciones[0]} onChange={(e) => setForm({ ...form, extra: { ...form.extra, [c.k]: e.target.value } })}>
                      {c.opciones.map((o) => <option key={o}>{o}</option>)}
                    </select>
                  ) : (
                    <input className={INPUT} maxLength={c.max} value={form.extra[c.k] || ''} placeholder={c.ph} onChange={(e) => setForm({ ...form, extra: { ...form.extra, [c.k]: e.target.value } })} />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <button type="submit" className={BTN}>{editId !== null ? 'Guardar cambios' : `Guardar pago (${form.metodo})`}</button>
            {editId !== null && <button type="button" className={BTN_SEC} onClick={() => { setEditId(null); setForm(formVacio()); }}>Cancelar edición</button>}
          </div>
        </form>
      )}

      <div className={`${CARD} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold">Historial de pagos ({visibles.length})</h3>
          <div className="flex flex-wrap gap-2">
            {esAdmin && <input className={`${INPUT} !w-48`} placeholder="Buscar alumno…" value={busca} onChange={(e) => setBusca(e.target.value)} />}
            {esAdmin && (
              <>
                <select className={`${INPUT} !w-auto`} value={fMetodo} onChange={(e) => setFMetodo(e.target.value)}>
                  <option value="todos">Todos los métodos</option>
                  {Object.keys(METODOS).map((m) => <option key={m}>{m}</option>)}
                </select>
                <select className={`${INPUT} !w-auto`} value={fEstado} onChange={(e) => setFEstado(e.target.value)}>
                  <option value="todos">Todos los estados</option>
                  {ESTADOS.map((s) => <option key={s}>{s}</option>)}
                </select>
              </>
            )}
          </div>
        </div>
        {visibles.length === 0 && <Vacio>No hay pagos para mostrar.</Vacio>}
        {visibles.map((p) => {
          const d = leerDetalle(p.detalle);
          const extras = Object.entries(d).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(' · ');
          return (
            <div
              key={p.id}
              className={`flex flex-col justify-between gap-3 rounded-2xl border border-[#E2E8F0] border-l-4 bg-white p-4 text-xs shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:flex-row sm:items-center ${
                p.estado === 'Pagado' ? 'border-l-[#22C55E]' : p.estado === 'Atrasado' ? 'border-l-[#EF4444]' : 'border-l-[#F59E0B]'
              }`}
            >
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EAF1FF] text-xl">{METODOS[p.metodo]?.icono}</span>
                <div className="space-y-0.5">
                  <p className="text-sm font-bold">{p.alumno} · <span className="text-[#0057FF]">{dinero(p.monto)} MXN</span></p>
                  <p className="text-[#334155]"><b>{p.metodo}</b> · {p.concepto} · Tutor: {p.tutor}</p>
                  <p className="text-[#475569]">Fecha: {p.fecha} · Ref: {p.referencia || '—'}{extras ? ` · ${extras}` : ''}</p>
                </div>
              </div>
              {esAdmin ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <select className={`rounded-full px-3 py-1.5 text-xs font-bold ${COLOR[p.estado] || COLOR.Pendiente}`} value={p.estado} onChange={(e) => cambiarEstado(p, e.target.value)}>
                    {ESTADOS.map((s) => <option key={s}>{s}</option>)}
                  </select>
                  <button type="button" className={MINI_EDIT} onClick={() => editar(p)}>Editar</button>
                  <button type="button" className={MINI_DEL} onClick={() => eliminar(p)}>Eliminar</button>
                </div>
              ) : (
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${COLOR[p.estado] || COLOR.Pendiente}`}>{p.estado}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
