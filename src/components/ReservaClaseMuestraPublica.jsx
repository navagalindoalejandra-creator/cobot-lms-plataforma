import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import { linkWhatsApp, useContactoCobot } from './contactoCobot';

const PROGRAMAS = ['Tecnología & IA', 'Idiomas', 'Diseño Digital', 'Pensamiento Estratégico'];

const formatoFecha = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(y, m - 1, d).toLocaleDateString('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export default function ReservaClaseMuestraPublica({ onVolverLogin }) {
  const contacto = useContactoCobot();
  const [slots, setSlots] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [programa, setPrograma] = useState('');
  const [slotId, setSlotId] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [listo, setListo] = useState(null);
  const [form, setForm] = useState({ alumno: '', edad: '', tutor: '', telefono: '', correo: '' });

  const cargar = async () => {
    setCargando(true);
    const { data, error: err } = await supabase.rpc('horarios_muestra_disponibles');
    if (err) setError('No se pudieron cargar los horarios. Intenta de nuevo en unos minutos.');
    setSlots(data || []);
    setCargando(false);
  };

  useEffect(() => {
    cargar();
  }, []);

  const filtrados = useMemo(
    () => slots.filter((s) => !programa || s.programa === programa),
    [slots, programa]
  );

  const porFecha = useMemo(() => {
    const g = {};
    filtrados.forEach((s) => {
      (g[s.fecha] = g[s.fecha] || []).push(s);
    });
    return Object.entries(g);
  }, [filtrados]);

  const elegido = slots.find((s) => String(s.id) === String(slotId));
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    if (!elegido) {
      setError('Elige primero un horario disponible.');
      return;
    }
    setEnviando(true);
    const { error: err } = await supabase.rpc('reservar_clase_muestra', {
      p_horario_id: elegido.id,
      p_alumno: form.alumno.trim(),
      p_edad: Number(form.edad) || null,
      p_tutor: form.tutor.trim(),
      p_telefono: form.telefono.trim(),
      p_correo: form.correo.trim(),
    });
    setEnviando(false);
    if (err) {
      setError(
        err.message.includes('lleno')
          ? 'Ese horario se acaba de llenar. Elige otro, por favor.'
          : 'No se pudo guardar tu reserva. Intenta de nuevo.'
      );
      cargar();
      setSlotId('');
      return;
    }
    setListo(elegido);
  };

  const campo =
    'w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#0057FF] focus:ring-2 focus:ring-[#0057FF]/20';

  return (
    <div className="min-h-screen bg-[#F4F6FB] text-[#0F172A]">
      <header className="bg-[#0B1B3F] px-6 py-5 text-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="rounded-2xl bg-white px-3 py-1.5 shadow-md shadow-black/20"><img src="/logo-cobot.png" alt="Cobot Academy" className="h-14 w-auto" draggable="false" /></span>
            <p className="hidden text-xs text-[#9FB3D9] sm:block">Tecnología & IA · Idiomas · Diseño Digital · Pensamiento Estratégico</p>
          </div>
          {onVolverLogin && (
            <button
              type="button"
              onClick={onVolverLogin}
              className="rounded-lg border border-white/30 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
            >
              Acceso a la plataforma
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
        {listo ? (
          <div className="rounded-2xl border border-[#BBF7D0] bg-white p-8 text-center shadow-sm">
            <p className="text-3xl">✅</p>
            <h1 className="mt-2 text-2xl font-bold">¡Tu clase muestra quedó reservada!</h1>
            <p className="mt-2 text-sm text-[#334155]">
              {listo.programa} · {formatoFecha(listo.fecha)} · {listo.hora}
            </p>
            <p className="mt-4 text-sm text-[#64748B]">
              Nos pondremos en contacto contigo para confirmar los detalles. Si necesitas reagendar o
              cancelar, avísanos con al menos 24 horas de anticipación.
            </p>
            {linkWhatsApp(contacto.whatsapp, `Hola, reservé una clase muestra (${listo.programa}, ${formatoFecha(listo.fecha)}, ${listo.hora}) y necesito reagendarla.`) && (
              <a
                href={linkWhatsApp(contacto.whatsapp, `Hola, reservé una clase muestra (${listo.programa}, ${formatoFecha(listo.fecha)}, ${listo.hora}) y necesito reagendarla.`)}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-block rounded-lg border border-[#86EFAC] bg-[#F0FDF4] px-4 py-2 text-xs font-bold text-[#166534] hover:bg-[#DCFCE7]"
              >
                Reagendar por WhatsApp
              </a>
            )}
            {contacto.correo && <p className="mt-3 text-xs text-[#64748B]">También puedes escribirnos a {contacto.correo}</p>}
          </div>
        ) : (
          <>
            <div>
              <h1 className="text-2xl font-extrabold">Agenda tu clase muestra</h1>
              <p className="mt-1 text-sm text-[#475569]">
                Elige el programa y un horario disponible. Es gratis y sin compromiso.
              </p>
            </div>

            <section className="rounded-2xl border border-[#E5E9F2] bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold">1. Elige programa y horario</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {['', ...PROGRAMAS].map((p) => (
                  <button
                    key={p || 'todos'}
                    type="button"
                    onClick={() => {
                      setPrograma(p);
                      setSlotId('');
                    }}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold ${
                      programa === p
                        ? 'bg-[#0057FF] text-white'
                        : 'border border-[#CBD5E1] bg-white text-[#334155]'
                    }`}
                  >
                    {p || 'Todos'}
                  </button>
                ))}
              </div>

              <div className="mt-4 space-y-4">
                {cargando && <p className="text-sm text-[#64748B]">Cargando horarios…</p>}
                {!cargando && porFecha.length === 0 && (
                  <div className="rounded-xl bg-[#F8FAFC] p-4 text-sm text-[#64748B]">
                    <p>Por ahora no hay horarios disponibles{programa ? ` para ${programa}` : ''}. Vuelve a revisar pronto o pide tu clase por WhatsApp.</p>
                    {linkWhatsApp(contacto.whatsapp, `Hola, quiero agendar una clase muestra${programa ? ` de ${programa}` : ''}. ¿Qué horarios tienen disponibles?`) && (
                      <a
                        href={linkWhatsApp(contacto.whatsapp, `Hola, quiero agendar una clase muestra${programa ? ` de ${programa}` : ''}. ¿Qué horarios tienen disponibles?`)}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-block rounded-lg border border-[#86EFAC] bg-[#F0FDF4] px-4 py-2 text-xs font-bold text-[#166534] hover:bg-[#DCFCE7]"
                      >
                        Escribir por WhatsApp
                      </a>
                    )}
                  </div>
                )}
                {porFecha.map(([fecha, lista]) => (
                  <div key={fecha}>
                    <p className="text-sm font-bold text-[#0F172A]">{formatoFecha(fecha)}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {lista.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSlotId(s.id)}
                          className={`rounded-xl border px-3 py-2 text-left text-xs ${
                            String(slotId) === String(s.id)
                              ? 'border-[#0057FF] bg-[#EAF1FF] font-bold text-[#0057FF]'
                              : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#0057FF]'
                          }`}
                        >
                          <span className="block text-sm font-semibold">{s.hora}</span>
                          <span className="block">
                            {s.programa} · {s.profesor}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <form
              onSubmit={enviar}
              className="space-y-4 rounded-2xl border border-[#E5E9F2] bg-white p-6 shadow-sm"
            >
              <h2 className="text-base font-bold">2. Datos del alumno y tutor</h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <input className={campo} required placeholder="Nombre del alumno *" value={form.alumno} onChange={set('alumno')} />
                <input className={campo} type="number" min="3" max="99" placeholder="Edad" value={form.edad} onChange={set('edad')} />
                <input className={campo} required placeholder="Nombre del tutor *" value={form.tutor} onChange={set('tutor')} />
                <input className={campo} required placeholder="Teléfono de contacto *" value={form.telefono} onChange={set('telefono')} />
                <input className={`${campo} md:col-span-2`} type="email" required placeholder="Correo electrónico *" value={form.correo} onChange={set('correo')} />
              </div>

              {elegido && (
                <p className="rounded-xl bg-[#EAF1FF] px-4 py-2 text-sm text-[#0041C4]">
                  Horario elegido: <b>{elegido.programa}</b> · {formatoFecha(elegido.fecha)} · {elegido.hora}
                </p>
              )}
              {error && (
                <p className="rounded-xl bg-[#FEE2E2] px-4 py-2 text-sm font-semibold text-[#991B1B]">{error}</p>
              )}

              <button
                type="submit"
                disabled={enviando || !slotId}
                className="rounded-xl bg-[#0057FF] px-6 py-3 text-sm font-bold text-white hover:bg-[#0041C4] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {enviando ? 'Guardando…' : 'Reservar mi clase muestra'}
              </button>
            </form>
          </>
        )}
      </main>
    </div>
  );
}
