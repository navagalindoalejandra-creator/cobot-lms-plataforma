import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

// Lee el WhatsApp y el correo de contacto de Cobot (los edita Administración > Configuración)
export function useContactoCobot() {
  const [contacto, setContacto] = useState({ whatsapp: '', correo: '' });
  useEffect(() => {
    let vivo = true;
    supabase.rpc('contacto_cobot').then(({ data }) => {
      if (vivo && data) setContacto({ whatsapp: data.whatsapp || '', correo: data.correo || '' });
    });
    return () => { vivo = false; };
  }, []);
  return contacto;
}

// Enlace de WhatsApp con mensaje listo. Si el número tiene 10 dígitos se le agrega la lada de México (52).
export function linkWhatsApp(numero, texto) {
  let d = String(numero || '').replace(/\D/g, '');
  if (!d) return null;
  if (d.length === 10) d = `52${d}`;
  return `https://wa.me/${d}?text=${encodeURIComponent(texto || '')}`;
}
