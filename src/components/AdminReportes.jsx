import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import { descargarReportePdf } from './reportePdf';
import { BTN, BTN_SEC, CARD, Encabezado, INPUT, LABEL, MINI_DEL, MINI_EDIT, MINI_VER, Vacio, confirmar, useToast } from './ui';

const ESTADOS = ['Pendiente', 'Entregado', 'Revisado'];
const COLOR = {
  Pendiente: 'bg-[#FEF3C7] text-[#92400E]',
  Entregado: 'bg-[#E0F2FE] text-[#0057FF]',
  Revisado: 'bg-[#DCFCE7] text-[#166534]',
};
const formVacio = () => ({
  alumno: '', periodo: '', calificacion: '', estado: 'Pendiente',
  fortalezas: '', areasOportunidad: '', recomendaciones: '', observaciones: '',
});

export default function AdminReportes() {
  const [reportes, setReportes] = useState([]);
  const [alumnos, setAlumnos] = useState([]);
  const [form, setForm] = useState(formVacio());
  const [editId, setEditId] = useState(null);
  const [verId, setVerId] = useState(null);
  const [fEstado, setFEstado] = useState('todos');
  const [busca, setBusca] = useState('');
  const [mostrarForm, setMostrarForm] = useState(false);
  const [notificar, toast] = useToast();

  const cargar = async () => {
    const [r, a] = await Promise.all([
      supabase.from('reportes_alumno').select('*').order('id', { ascending: false }),
      supabase.from('alumnos').select('id, nombre').order('nombre'),
    ]);
    setReportes(r.data || []);
    setAlumnos(a.data || []);
  };
  useEffect(() => { cargar(); }, []);

  const visibles = useMemo(() => {
    const t = busca.trim().toLowerCase();
    return reportes.filter(
      (r) => (fEstado === 'todos' || r.estado === fEstado) && (!t || (r.alumno || '').toLowerCase().includes(t))
    );
  }, [reportes, fEstado, busca]);

  const cerrar = () => { setEditId(null); setForm(formVacio()); setMostrarForm(false); };

  const guardar = async (e) => {
    e.preventDefault();
    if (!form.alumno) return notificar('Selecciona un alumno.', 'error');
    const alum = alumnos.find((a) => a.nombre === form.alumno);
    const fila = {
      alumno_id: alum ? String(alum.id) : null,
      alumno: form.alumno,
      periodo: form.periodo,
      calificacion: form.calificacion,
      estado: form.estado,
      fortalezas: form.fortalezas,
      areasOportunidad: form.areasOportunidad,
      recomendaciones: form.recomendaciones,
      observaciones: form.observaciones,
    };
    const { error } =
      editId !== null
        ? await supabase.from('reportes_alumno').update(fila).eq('id', editId)
        : await supabase.from('reportes_alumno').insert([fila]);
    if (error) return notificar(`No se pudo guardar el reporte: ${error.message}`);
    notificar(editId !== null ? 'Reporte actualizado.' : 'Reporte guardado.');
    cerrar();
    cargar();
  };

  const editar = (r) => {
    setEditId(r.id);
    setMostrarForm(true);
    setForm({
      alumno: r.alumno || '', periodo: r.periodo || '', calificacion: r.calificacion || '',
      estado: r.estado || 'Pendiente', fortalezas: r.fortalezas || '',
      areasOportunidad: r.areasOportunidad || '', recomendaciones: r.recomendaciones || '',
      observaciones: r.observaciones || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cambiarEstado = async (r, estado) => {
    const { error } = await supabase.from('reportes_alumno').update({ estado }).eq('id', r.id);
    if (error) return notificar(`No se pudo actualizar: ${error.message}`);
    setReportes((p) => p.map((x) => (x.id === r.id ? { ...x, estado } : x)));
  };

  const eliminar = async (r) => {
    const ok = await confirmar({
      titulo: '¿Eliminar este reporte?',
      mensaje: `Reporte de ${r.alumno}${r.periodo ? ` (${r.periodo})` : ''}. El alumno y su tutor dejarán de verlo.`,
    });
    if (!ok) return;
    const { error } = await supabase.from('reportes_alumno').delete().eq('id', r.id);
    if (error) return notificar(`No se pudo eliminar: ${error.message}`);
    if (editId === r.id) cerrar();
    notificar('Reporte eliminado.');
    cargar();
  };

  const campo = (k, label, filas = 2) => (
    <div>
      <label className={LABEL}>{label}</label>
      <textarea rows={filas} className={INPUT} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
    </div>
  );

  return (
    <div className="space-y-6 text-[#0F172A]">
      {toast}
      <Encabezado
        titulo="Reportes de Alumnos"
        subtitulo="Los profesores elaboran los reportes desde su panel; la administración los revisa, los puede corregir, capturar uno manualmente o eliminarlo."
      >
        <button type="button" className={BTN} onClick={() => { setEditId(null); setForm(formVacio()); setMostrarForm((v) => !v); }}>
          {mostrarForm && editId === null ? 'Cerrar formulario' : '+ Capturar reporte'}
        </button>
      </Encabezado>

      {mostrarForm && (
        <form onSubmit={guardar} className={`${CARD} space-y-4`}>
          <h3 className="text-base font-semibold">{editId !== null ? 'Editar reporte' : 'Nuevo reporte'}</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div>
              <label className={LABEL}>Alumno *</label>
              <select className={INPUT} required value={form.alumno} onChange={(e) => setForm({ ...form, alumno: e.target.value })}>
                <option value="">Selecciona</option>
                {alumnos.map((a) => <option key={a.id} value={a.nombre}>{a.nombre}</option>)}
              </select>
            </div>
            <div>
              <label className={LABEL}>Periodo</label>
              <input className={INPUT} value={form.periodo} onChange={(e) => setForm({ ...form, periodo: e.target.value })} placeholder="Ej. Noviembre 2026" />
            </div>
            <div>
              <label className={LABEL}>Calificación</label>
              <input className={INPUT} value={form.calificacion} onChange={(e) => setForm({ ...form, calificacion: e.target.value })} placeholder="Ej. 9.5" />
            </div>
            <div>
              <label className={LABEL}>Estado</label>
              <select className={INPUT} value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })}>
                {ESTADOS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {campo('fortalezas', 'Fortalezas')}
            {campo('areasOportunidad', 'Áreas de oportunidad')}
            {campo('recomendaciones', 'Recomendaciones')}
            {campo('observaciones', 'Observaciones')}
          </div>
          <div className="flex gap-2">
            <button type="submit" className={BTN}>{editId !== null ? 'Guardar cambios' : 'Guardar reporte'}</button>
            <button type="button" className={BTN_SEC} onClick={cerrar}>Cancelar</button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <input className={`${INPUT} !w-64`} placeholder="Buscar alumno…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <select className={`${INPUT} !w-auto`} value={fEstado} onChange={(e) => setFEstado(e.target.value)}>
          <option value="todos">Todos los estados</option>
          {ESTADOS.map((s) => <option key={s}>{s}</option>)}
        </select>
        <span className="text-xs text-[#64748B]">{visibles.length} reporte(s)</span>
      </div>

      <div className={`${CARD} space-y-3`}>
        {visibles.length === 0 && <Vacio>No hay reportes para mostrar.</Vacio>}
        {visibles.map((r) => (
          <div key={r.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-bold">{r.alumno} <span className="font-normal text-[#64748B]">· {r.periodo || 'Sin periodo'}</span></p>
                <p className="text-xs text-[#334155]">Calificación: {r.calificacion || '—'}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${COLOR[r.estado] || COLOR.Pendiente}`}
                  value={r.estado}
                  onChange={(e) => cambiarEstado(r, e.target.value)}
                >
                  {ESTADOS.map((s) => <option key={s}>{s}</option>)}
                </select>
                <button type="button" className={MINI_VER} onClick={() => setVerId(verId === r.id ? null : r.id)}>
                  {verId === r.id ? 'Ocultar' : 'Ver detalle'}
                </button>
                <button type="button" className={MINI_EDIT} onClick={() => editar(r)}>Editar</button>
                <button type="button" className={MINI_VER} onClick={() => descargarReportePdf(r)}>Descargar PDF</button>
                <button type="button" className={MINI_DEL} onClick={() => eliminar(r)}>Eliminar</button>
              </div>
            </div>
            {verId === r.id && (
              <div className="mt-3 grid gap-2 border-t border-[#E2E8F0] pt-3 text-xs text-[#334155] md:grid-cols-2">
                <p><b>Fortalezas:</b> {r.fortalezas || '—'}</p>
                <p><b>Áreas de oportunidad:</b> {r.areasOportunidad || '—'}</p>
                <p><b>Recomendaciones:</b> {r.recomendaciones || '—'}</p>
                <p><b>Observaciones:</b> {r.observaciones || '—'}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
