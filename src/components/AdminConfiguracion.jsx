import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { BTN, CARD, Encabezado, INPUT, LABEL, useToast } from './ui';

// Datos de contacto de Cobot Academy: se usan en la reserva pública y al reagendar por WhatsApp.
export default function AdminConfiguracion() {
  const [notificar, toast] = useToast();
  const [form, setForm] = useState({ whatsapp: '', correo: '' });
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    supabase.rpc('contacto_cobot').then(({ data }) => {
      if (data) setForm({ whatsapp: data.whatsapp || '', correo: data.correo || '' });
    });
  }, []);

  const guardar = async (e) => {
    e.preventDefault();
    const digitos = form.whatsapp.replace(/\D/g, '');
    if (form.whatsapp.trim() && digitos.length < 10) return notificar('El WhatsApp debe tener al menos 10 dígitos.', 'error');
    if (form.correo.trim() && !/^\S+@\S+\.\S+$/.test(form.correo.trim())) return notificar('El correo no es válido.', 'error');
    setGuardando(true);
    const { error } = await supabase.rpc('guardar_contacto_cobot', { p_whatsapp: form.whatsapp, p_correo: form.correo });
    setGuardando(false);
    if (error) return notificar(`No se pudo guardar: ${error.message}`, 'error');
    notificar('Datos de contacto guardados.', 'ok');
  };

  return (
    <div className="space-y-6">
      {toast}
      <Encabezado
        titulo="Configuración"
        subtitulo="Datos de contacto de Cobot Academy. Aparecen en la reserva de clase muestra y en el botón de reagendar por WhatsApp."
      />
      <form onSubmit={guardar} className={`${CARD} space-y-4`}>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className={LABEL}>WhatsApp de Cobot (con lada)</label>
            <input className={INPUT} value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} placeholder="Ej. 55 1234 5678" />
            <p className="mt-1 text-[11px] text-[#64748B]">A este número llegan los mensajes de “Reagendar por WhatsApp”.</p>
          </div>
          <div>
            <label className={LABEL}>Correo de contacto de Cobot</label>
            <input type="email" className={INPUT} value={form.correo} onChange={(e) => setForm({ ...form, correo: e.target.value })} placeholder="contacto@cobotacademy.mx" />
            <p className="mt-1 text-[11px] text-[#64748B]">Se muestra a los papás en la página de reservas.</p>
          </div>
        </div>
        <button type="submit" disabled={guardando} className={BTN}>{guardando ? 'Guardando…' : 'Guardar datos'}</button>
      </form>
      <div className={`${CARD} text-sm text-[#334155]`}>
        <h3 className="text-base font-semibold text-[#0F172A]">Horario de atención de Cobot</h3>
        <p className="mt-2">Lunes a viernes: 2:00 p. m. a 7:00 p. m. · Sábados: 9:00 a. m. a 1:30 p. m. · Domingos: cerrado.</p>
        <p className="mt-1 text-xs text-[#64748B]">Con este horario se validan las reagendas y los horarios de clase muestra.</p>
      </div>
    </div>
  );
}
