import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import { confirmar, urlSegura } from './ui';

const mesActual = () => new Date().toISOString().slice(0, 7);

const nombreMes = (m) => {
  if (!m) return 'Sin mes';
  const [y, mm] = m.split('-').map(Number);
  const t = new Date(y, mm - 1, 1).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

const formVacio = () => ({ titulo: '', mes: mesActual(), grupo: '', drive_url: '', notas: '' });

export default function Planeaciones({ rol = 'Profesor' }) {
  const esAdmin = rol === 'Administración';
  const [lista, setLista] = useState([]);
  const [grupos, setGrupos] = useState([]);
  const [miNombre, setMiNombre] = useState('');
  const [form, setForm] = useState(formVacio());
  const [editandoId, setEditandoId] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [filtroMes, setFiltroMes] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState(null);

  const notificar = (tipo, texto) => {
    setAviso({ tipo, texto });
    setTimeout(() => setAviso(null), 3500);
  };

  const cargar = async () => {
    setCargando(true);
    const [{ data: pl, error }, { data: gr }] = await Promise.all([
      supabase.from('planeaciones').select('*').order('mes', { ascending: false }).order('id', { ascending: false }),
      supabase.from('grupos_clase').select('id, nombre, profesor').order('nombre'),
    ]);
    if (error) notificar('error', `No se pudieron cargar las planeaciones: ${error.message}`);
    setLista(pl || []);
    setGrupos(gr || []);
    setCargando(false);
  };

  useEffect(() => {
    cargar();
    supabase.auth.getUser().then(async ({ data }) => {
      const uid = data?.user?.id;
      if (!uid) return;
      const correo = (data.user.email || '').toLowerCase();
      const { data: profs } = await supabase.from('profesores').select('nombre, email');
      const reg = (profs || []).find((x) => (x.email || '').toLowerCase() === correo);
      const { data: perfil } = await supabase.from('perfiles').select('nombre').eq('id', uid).maybeSingle();
      setMiNombre(reg?.nombre || perfil?.nombre || data.user.email || '');
    });
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const guardar = async (e) => {
    e.preventDefault();
    if (!form.titulo.trim()) return notificar('error', 'El título es obligatorio.');
    if (!form.drive_url.trim() || !urlSegura(form.drive_url).includes('.'))
      return notificar('error', 'Pega el enlace de Google Drive de la planeación.');

    setGuardando(true);
    const fila = {
      titulo: form.titulo.trim(),
      mes: form.mes,
      grupo: form.grupo || null,
      drive_url: urlSegura(form.drive_url),
      notas: form.notas.trim() || null,
    };
    let error;
    if (editandoId) {
      ({ error } = await supabase.from('planeaciones').update(fila).eq('id', editandoId));
    } else {
      ({ error } = await supabase.from('planeaciones').insert([{ ...fila, profesor: miNombre }]));
    }
    setGuardando(false);
    if (error) return notificar('error', `No se pudo guardar: ${error.message}`);
    notificar('ok', editandoId ? 'Planeación actualizada.' : 'Planeación guardada.');
    setForm(formVacio());
    setEditandoId(null);
    cargar();
  };

  const editar = (p) => {
    setEditandoId(p.id);
    setForm({
      titulo: p.titulo || '',
      mes: p.mes || mesActual(),
      grupo: p.grupo || '',
      drive_url: p.drive_url || '',
      notas: p.notas || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const eliminar = async (p) => {
    const ok = await confirmar({
      titulo: `¿Eliminar la planeación "${p.titulo}"?`,
      mensaje: 'Solo se quita de la plataforma; el archivo en Google Drive no se borra.',
    });
    if (!ok) return;
    const { error } = await supabase.from('planeaciones').delete().eq('id', p.id);
    if (error) return notificar('error', `No se pudo eliminar: ${error.message}`);
    notificar('ok', 'Planeación eliminada.');
    cargar();
  };

  const visibles = useMemo(() => {
    const t = busqueda.toLowerCase();
    return lista.filter(
      (p) =>
        (esAdmin || !miNombre || p.profesor === miNombre) &&
        (!filtroMes || p.mes === filtroMes) &&
        (!t ||
          (p.titulo || '').toLowerCase().includes(t) ||
          (p.grupo || '').toLowerCase().includes(t) ||
          (p.profesor || '').toLowerCase().includes(t))
    );
  }, [lista, busqueda, filtroMes, miNombre, esAdmin]);

  const meses = useMemo(() => [...new Set(lista.map((p) => p.mes).filter(Boolean))].sort().reverse(), [lista]);

  const campo =
    'w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#0057FF] focus:ring-2 focus:ring-[#0057FF]/20';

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

      <div className="rounded-xl border border-[#E5E9F2] bg-white p-6">
        <h2 className="text-xl font-semibold">Planeaciones</h2>
        <p className="mt-1 text-sm text-[#334155]">
          {esAdmin
            ? 'Consulta las planeaciones que cada profesor comparte mediante Google Drive.'
            : 'Registra tus planeaciones del mes con el enlace a tu carpeta o documento de Google Drive.'}
        </p>
      </div>

      {!esAdmin && (
      <form onSubmit={guardar} className="space-y-4 rounded-xl border border-[#E5E9F2] bg-white p-6">
        <h3 className="text-base font-semibold">
          {editandoId ? 'Editar planeación' : 'Nueva planeación'}
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-semibold">Título *</label>
            <input className={campo} value={form.titulo} onChange={set('titulo')} placeholder="Ej. Planeación Robótica · Sensores" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Mes</label>
            <input className={campo} type="month" value={form.mes} onChange={set('mes')} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Grupo</label>
            <select className={campo} value={form.grupo} onChange={set('grupo')}>
              <option value="">General</option>
              {grupos.filter((g) => esAdmin || !miNombre || g.profesor === miNombre).map((g) => (
                <option key={g.id} value={g.nombre}>{g.nombre}</option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-semibold">Enlace de Google Drive *</label>
            <input className={campo} value={form.drive_url} onChange={set('drive_url')} placeholder="https://drive.google.com/..." />
          </div>
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-semibold">Notas (opcional)</label>
            <input className={campo} value={form.notas} onChange={set('notas')} placeholder="Objetivo o comentario breve" />
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={guardando}
            className="rounded-xl bg-[#0057FF] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0041C4] disabled:opacity-50"
          >
            {guardando ? 'Guardando…' : editandoId ? 'Guardar cambios' : 'Guardar planeación'}
          </button>
          {editandoId && (
            <button
              type="button"
              onClick={() => { setEditandoId(null); setForm(formVacio()); }}
              className="rounded-xl border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-semibold"
            >
              Cancelar
            </button>
          )}
        </div>
      </form>
      )}

      <div className="space-y-3 rounded-xl border border-[#E5E9F2] bg-white p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-base font-semibold">
            {esAdmin ? 'Planeaciones de los profesores' : 'Mis planeaciones'} ({visibles.length})
          </h3>
          <div className="flex gap-2">
            <select className={`${campo} !w-auto`} value={filtroMes} onChange={(e) => setFiltroMes(e.target.value)}>
              <option value="">Todos los meses</option>
              {meses.map((m) => (
                <option key={m} value={m}>{nombreMes(m)}</option>
              ))}
            </select>
            <input
              className={`${campo} !w-48`}
              placeholder="Buscar…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
        </div>

        {cargando && <p className="text-sm text-[#64748B]">Cargando…</p>}
        {!cargando && visibles.length === 0 && (
          <p className="rounded-xl bg-[#F8FAFC] p-4 text-sm text-[#64748B]">Aún no hay planeaciones registradas.</p>
        )}

        {visibles.map((p) => (
          <div
            key={p.id}
            className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm lg:flex-row lg:items-center"
          >
            <div className="space-y-0.5">
              <p className="font-bold">{p.titulo}</p>
              <p className="text-xs text-[#475569]">
                {nombreMes(p.mes)} · {p.grupo || 'General'}
                {esAdmin ? ` · Profesor: ${p.profesor || 'Sin nombre'}` : ''}
              </p>
              {p.notas && <p className="text-xs text-[#334155]">{p.notas}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={urlSegura(p.drive_url)}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-[#0057FF]/30 bg-[#E0F2FE] px-3 py-1.5 text-xs font-bold text-[#0057FF] hover:bg-[#BAE6FD]"
              >
                Abrir en Google Drive ↗
              </a>
              {!esAdmin && (
              <button
                type="button"
                onClick={() => editar(p)}
                className="rounded-lg border border-[#FDE68A] bg-[#FEF3C7] px-3 py-1.5 text-xs font-semibold text-[#92400E]"
              >
                Editar
              </button>
              )}
              <button
                type="button"
                onClick={() => eliminar(p)}
                className="rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-3 py-1.5 text-xs font-semibold text-[#991B1B]"
              >
                Eliminar
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
