import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { NOMBRES_RAMAS } from './catalogoCobot';
import { BTN, CARD, Encabezado, INPUT, LABEL, MINI, MINI_DEL, Vacio, confirmar, useToast } from './ui';

export const ESTADOS_CLASE_MUESTRA = ['Pendiente', 'Confirmada', 'Realizada', 'Cancelada', 'Reprogramada', 'No asistió'];
const COLOR = {
  Pendiente: 'bg-[#FEF3C7] text-[#92400E]',
  Confirmada: 'bg-[#E0F2FE] text-[#0057FF]',
  Realizada: 'bg-[#DCFCE7] text-[#166534]',
  Cancelada: 'bg-[#FEE2E2] text-[#991B1B]',
  Reprogramada: 'bg-[#EDE9FE] text-[#5B21B6]',
  'No asistió': 'bg-[#F1F5F9] text-[#475569]',
};
const HORAS = [];
for (let h = 7; h <= 21; h++) {
  HORAS.push(`${String(h).padStart(2, '0')}:00`);
  if (h < 21) HORAS.push(`${String(h).padStart(2, '0')}:30`);
}
const slotVacio = () => ({ fecha: '', inicio: '10:00', fin: '11:00', programa: NOMBRES_RAMAS[0], profesor: 'Por asignar', cupo: 1 });
const claseVacia = () => ({ horario_id: '', alumno: '', edad: '', tutor: '', telefono: '', correo: '' });

export default function AdminClasesMuestra() {
  const [slots, setSlots] = useState([]);
  const [clases, setClases] = useState([]);
  const [profesores, setProfesores] = useState([]);
  const [fSlot, setFSlot] = useState(slotVacio());
  const [fClase, setFClase] = useState(claseVacia());
  const [fEstado, setFEstado] = useState('todos');
  const [notificar, toast] = useToast();

  const cargar = async () => {
    const [s, c, p] = await Promise.all([
      supabase.from('clase_muestra_horarios').select('*').order('fecha').order('hora'),
      supabase.from('clases_muestra').select('*').order('fecha', { ascending: false }),
      supabase.from('profesores').select('id, nombre').order('nombre'),
    ]);
    setSlots(s.data || []);
    setClases(c.data || []);
    setProfesores(p.data || []);
  };
  useEffect(() => { cargar(); }, []);

  const reservasDe = (id) => clases.filter((c) => c.horario_id === id && c.estado !== 'Cancelada').length;
  const enlace = `${window.location.origin}/?reserva-clase-muestra=1`;

  const agregarSlot = async (e) => {
    e.preventDefault();
    if (!fSlot.fecha) return;
    if (fSlot.fin <= fSlot.inicio) return notificar('La hora de fin debe ser posterior a la de inicio.', 'error');
    const horaTxt = `${fSlot.inicio} - ${fSlot.fin}`;
    const { data: choque } = await supabase.rpc('validar_horario_muestra', { p_fecha: fSlot.fecha, p_hora: horaTxt, p_profesor: fSlot.profesor });
    if (choque) return notificar(`No se puede publicar ese horario: ${choque}`, 'error');
    const { error } = await supabase.from('clase_muestra_horarios').insert([
      { fecha: fSlot.fecha, hora: `${fSlot.inicio} - ${fSlot.fin}`, programa: fSlot.programa, profesor: fSlot.profesor, cupo: Number(fSlot.cupo) || 1 },
    ]);
    if (error) return notificar(`No se pudo guardar el horario: ${error.message}`);
    notificar('Horario publicado en el enlace de reservas.');
    setFSlot({ ...slotVacio(), fecha: fSlot.fecha });
    cargar();
  };

  const alternarSlot = async (s) => {
    const { error } = await supabase.from('clase_muestra_horarios').update({ activo: !s.activo }).eq('id', s.id);
    if (error) return notificar(`No se pudo actualizar: ${error.message}`);
    cargar();
  };

  const eliminarSlot = async (s) => {
    const ok = await confirmar({
      titulo: '¿Eliminar este horario de clase muestra?',
      mensaje: `${s.fecha} · ${s.hora}. Las reservas ya hechas se conservan, pero dejarán de estar ligadas a este horario.`,
    });
    if (!ok) return;
    const { error } = await supabase.from('clase_muestra_horarios').delete().eq('id', s.id);
    if (error) return notificar(`No se pudo eliminar: ${error.message}`);
    notificar('Horario eliminado.');
    cargar();
  };

  const agregarReserva = async (e) => {
    e.preventDefault();
    const s = slots.find((x) => String(x.id) === String(fClase.horario_id));
    if (!s) return notificar('Elige un horario.', 'error');
    const { error } = await supabase.from('clases_muestra').insert([
      {
        horario_id: s.id, alumno: fClase.alumno.trim(), edad: Number(fClase.edad) || null, tutor: fClase.tutor.trim(),
        telefono: fClase.telefono.trim(), correo: fClase.correo.trim(), programa: s.programa, fecha: s.fecha,
        hora: s.hora, profesor: s.profesor, estado: 'Confirmada',
      },
    ]);
    if (error) return notificar(`No se pudo registrar la reserva: ${error.message}`);
    notificar('Reserva registrada.');
    setFClase(claseVacia());
    cargar();
  };

  const actualizar = async (c, campo, valor) => {
    const { error } = await supabase.from('clases_muestra').update({ [campo]: valor }).eq('id', c.id);
    if (error) return notificar(`No se pudo actualizar: ${error.message}`);
    setClases((p) => p.map((x) => (x.id === c.id ? { ...x, [campo]: valor } : x)));
  };

  const eliminarReserva = async (c) => {
    const ok = await confirmar({
      titulo: '¿Eliminar esta reserva?',
      mensaje: `${c.alumno} · ${c.fecha} ${c.hora}. Si solo se canceló, mejor cambia su estado a "Cancelada" para conservar el historial.`,
    });
    if (!ok) return;
    const { error } = await supabase.from('clases_muestra').delete().eq('id', c.id);
    if (error) return notificar(`No se pudo eliminar: ${error.message}`);
    notificar('Reserva eliminada.');
    cargar();
  };

  const copiar = async () => {
    try { await navigator.clipboard.writeText(enlace); notificar('Enlace copiado.'); } catch { notificar(`Copia este enlace: ${enlace}`); }
  };

  const visibles = clases.filter((c) => fEstado === 'todos' || c.estado === fEstado);

  return (
    <div className="space-y-6 text-[#0F172A]">
      {toast}
      <Encabezado titulo="Clases Muestra" subtitulo="1) Publica horarios disponibles · 2) Los prospectos reservan con el enlace · 3) Aquí asignas profesor y cambias el estado.">
        <button type="button" className={BTN} onClick={copiar}>Copiar enlace público</button>
      </Encabezado>

      <form onSubmit={agregarSlot} className={`${CARD} space-y-4`}>
        <h3 className="text-base font-semibold">Publicar horario disponible</h3>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-7">
          <div className="col-span-2 lg:col-span-1">
            <label className={LABEL}>Fecha *</label>
            <input type="date" required className={INPUT} value={fSlot.fecha} onChange={(e) => setFSlot({ ...fSlot, fecha: e.target.value })} />
          </div>
          <div>
            <label className={LABEL}>Inicio</label>
            <select className={INPUT} value={fSlot.inicio} onChange={(e) => setFSlot({ ...fSlot, inicio: e.target.value })}>{HORAS.map((h) => <option key={h}>{h}</option>)}</select>
          </div>
          <div>
            <label className={LABEL}>Fin</label>
            <select className={INPUT} value={fSlot.fin} onChange={(e) => setFSlot({ ...fSlot, fin: e.target.value })}>{HORAS.map((h) => <option key={h}>{h}</option>)}</select>
          </div>
          <div>
            <label className={LABEL}>Programa</label>
            <select className={INPUT} value={fSlot.programa} onChange={(e) => setFSlot({ ...fSlot, programa: e.target.value })}>
              {NOMBRES_RAMAS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className={LABEL}>Profesor</label>
            <select className={INPUT} value={fSlot.profesor} onChange={(e) => setFSlot({ ...fSlot, profesor: e.target.value })}>
              <option>Por asignar</option>
              {profesores.map((p) => <option key={p.id}>{p.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className={LABEL}>Cupo</label>
            <input type="number" min="1" max="20" className={INPUT} value={fSlot.cupo} onChange={(e) => setFSlot({ ...fSlot, cupo: e.target.value })} />
          </div>
          <div className="flex items-end"><button type="submit" className={BTN}>Publicar</button></div>
        </div>
      </form>

      <div className={`${CARD} overflow-x-auto`}>
        <h3 className="mb-3 text-base font-semibold">Horarios publicados</h3>
        {slots.length === 0 ? <Vacio>Aún no hay horarios publicados.</Vacio> : (
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#475569]">
              <th className="px-3 py-2">Fecha</th><th className="px-3 py-2">Horario</th><th className="px-3 py-2">Programa</th>
              <th className="px-3 py-2">Profesor</th><th className="px-3 py-2">Reservas</th><th className="px-3 py-2">Visible</th><th className="px-3 py-2 text-right">Acciones</th>
            </tr></thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {slots.map((s) => (
                <tr key={s.id}>
                  <td className="px-3 py-2.5 font-semibold">{s.fecha}</td>
                  <td className="px-3 py-2.5">{s.hora}</td>
                  <td className="px-3 py-2.5 font-semibold text-[#0057FF]">{s.programa}</td>
                  <td className="px-3 py-2.5">{s.profesor}</td>
                  <td className="px-3 py-2.5">{reservasDe(s.id)} / {s.cupo}</td>
                  <td className="px-3 py-2.5">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.activo ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#F1F5F9] text-[#475569]'}`}>{s.activo ? 'Visible' : 'Pausado'}</span>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <div className="inline-flex gap-1.5">
                      <button type="button" className={MINI} onClick={() => alternarSlot(s)}>{s.activo ? 'Pausar' : 'Activar'}</button>
                      <button type="button" className={MINI_DEL} onClick={() => eliminarSlot(s)}>Eliminar</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className={`${CARD} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold">Reservas recibidas ({visibles.length})</h3>
          <select className={`${INPUT} !w-auto`} value={fEstado} onChange={(e) => setFEstado(e.target.value)}>
            <option value="todos">Todos los estados</option>
            {ESTADOS_CLASE_MUESTRA.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        {visibles.length === 0 && <Vacio>No hay reservas.</Vacio>}
        {visibles.map((c) => (
          <div key={c.id} className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm lg:flex-row lg:items-center">
            <div className="space-y-0.5">
              <p className="font-bold">{c.alumno} {c.edad ? `(${c.edad} años)` : ''} · <span className="text-[#0057FF]">{c.programa}</span></p>
              <p className="text-xs text-[#334155]">Tutor: {c.tutor}{c.telefono ? ` · Tel: ${c.telefono}` : ''}{c.correo ? ` · ${c.correo}` : ''}</p>
              <p className="text-xs text-[#475569]">{c.fecha || 'Por definir'} · {c.hora || 'Por definir'}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold" value={c.profesor || 'Por asignar'} onChange={(e) => actualizar(c, 'profesor', e.target.value)}>
                <option value="Por asignar">Profesor: Por asignar</option>
                {profesores.map((p) => <option key={p.id} value={p.nombre}>{p.nombre}</option>)}
              </select>
              <select className={`rounded-full px-3 py-1.5 text-xs font-semibold ${COLOR[c.estado] || COLOR.Pendiente}`} value={c.estado || 'Pendiente'} onChange={(e) => actualizar(c, 'estado', e.target.value)}>
                {ESTADOS_CLASE_MUESTRA.map((s) => <option key={s}>{s}</option>)}
              </select>
              <button type="button" className={MINI_DEL} onClick={() => eliminarReserva(c)}>Eliminar</button>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={agregarReserva} className={`${CARD} space-y-4`}>
        <h3 className="text-base font-semibold">Registrar una reserva manualmente (por llamada o WhatsApp)</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <select required className={INPUT} value={fClase.horario_id} onChange={(e) => setFClase({ ...fClase, horario_id: e.target.value })}>
            <option value="">Selecciona fecha y horario *</option>
            {slots.filter((s) => s.activo).map((s) => <option key={s.id} value={s.id}>{s.fecha} · {s.hora} · {s.programa}</option>)}
          </select>
          <input required className={INPUT} placeholder="Nombre del alumno *" value={fClase.alumno} onChange={(e) => setFClase({ ...fClase, alumno: e.target.value })} />
          <input type="number" min="3" max="99" className={INPUT} placeholder="Edad" value={fClase.edad} onChange={(e) => setFClase({ ...fClase, edad: e.target.value })} />
          <input required className={INPUT} placeholder="Nombre del tutor *" value={fClase.tutor} onChange={(e) => setFClase({ ...fClase, tutor: e.target.value })} />
          <input className={INPUT} placeholder="Teléfono" value={fClase.telefono} onChange={(e) => setFClase({ ...fClase, telefono: e.target.value })} />
          <input type="email" className={INPUT} placeholder="Correo electrónico" value={fClase.correo} onChange={(e) => setFClase({ ...fClase, correo: e.target.value })} />
        </div>
        <button type="submit" className={BTN}>Guardar reserva</button>
      </form>
    </div>
  );
}
