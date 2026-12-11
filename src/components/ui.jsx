import { useCallback, useEffect, useRef, useState } from 'react';

/* ---------- Estilos compartidos (para que todo se vea igual) ---------- */
export const INPUT =
  'w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A] outline-none transition duration-200 focus:border-[#0057FF] focus:ring-4 focus:ring-[#0057FF]/15';
export const LABEL = 'mb-1 block text-xs font-semibold text-[#0F172A]';
export const CARD = 'cobot-card rounded-2xl border border-[#E5E9F2] bg-white p-6 shadow-sm transition-shadow duration-200 hover:shadow-md';
export const BTN =
  'rounded-xl bg-gradient-to-r from-[#0057FF] to-[#2F7BFF] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#0057FF]/30 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none';
export const BTN_SEC =
  'rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] transition duration-200 hover:-translate-y-0.5 hover:border-[#0057FF] hover:text-[#0057FF] hover:shadow-md';
export const MINI_VER =
  'rounded-lg border border-[#0057FF]/30 bg-[#E0F2FE] px-2.5 py-1.5 text-xs font-semibold text-[#0057FF] hover:bg-[#BAE6FD]';
export const MINI_EDIT =
  'rounded-lg border border-[#FDE68A] bg-[#FEF3C7] px-2.5 py-1.5 text-xs font-semibold text-[#92400E] hover:bg-[#FDE68A]';
export const MINI_DEL =
  'rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-2.5 py-1.5 text-xs font-semibold text-[#991B1B] hover:bg-[#FECACA]';
export const MINI =
  'rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] disabled:opacity-40';

export const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

export const iniciales = (nombre = '') =>
  nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '?';

// Si alguien pega "drive.google.com/..." sin https://, el navegador lo tomaba como ruta interna y "no abría"
export const urlSegura = (u) => {
  const t = String(u || '').trim();
  if (!t) return '';
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
};

export function Encabezado({ titulo, subtitulo, children }) {
  return (
    <div className="cobot-card relative flex flex-col justify-between gap-3 overflow-hidden rounded-3xl bg-gradient-to-r from-[#0A1B45] via-[#0B3AA8] to-[#0057FF] p-6 text-white shadow-lg shadow-[#0057FF]/20 sm:flex-row sm:items-center md:px-8">
      <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-white/10" />
      <div className="pointer-events-none absolute -bottom-20 right-32 h-44 w-44 rounded-full bg-[#38BDF8]/20" />
      <div className="relative">
        <h2 style={{ color: '#FFFFFF' }} className="text-xl font-extrabold md:text-2xl">{titulo}</h2>
        {subtitulo && <p className="mt-1 max-w-3xl text-sm text-[#C7D6F7]">{subtitulo}</p>}
      </div>
      {children && <div className="relative shrink-0 rounded-2xl bg-white p-1.5 shadow-md">{children}</div>}
    </div>
  );
}

export function Vacio({ children }) {
  return <p className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-center text-sm text-[#64748B]">{children}</p>;
}

/* ---------- Avisos (aparecen abajo a la derecha) ---------- */
export function useToast() {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  const notificar = useCallback((texto, tipo) => {
    const t = tipo || (/^(no se pudo|error)/i.test(texto) ? 'error' : 'ok');
    setToast({ texto, tipo: t });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3800);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const elemento = toast ? (
    <div
      role="status"
      className={`fixed bottom-6 right-6 z-50 max-w-sm rounded-xl border px-4 py-3 text-sm font-bold shadow-lg ${
        toast.tipo === 'ok'
          ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
          : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
      }`}
    >
      {toast.texto}
    </div>
  ) : null;

  return [notificar, elemento];
}

/* ---------- Alerta de confirmación bonita ----------
   Uso:   if (!(await confirmar({ titulo: '¿Eliminar…?', mensaje: '…' }))) return;
   Debe existir un <ConfirmHost /> en App.jsx (una sola vez). */
let abrirDialogo = null;

export const confirmar = (opciones) =>
  new Promise((resolve) => {
    if (!abrirDialogo) {
      resolve(window.confirm(opciones.mensaje || opciones.titulo || '¿Continuar?'));
      return;
    }
    abrirDialogo({ ...opciones, resolve });
  });

export function ConfirmHost() {
  const [estado, setEstado] = useState(null);
  const botonCancelar = useRef(null);

  useEffect(() => {
    abrirDialogo = setEstado;
    return () => {
      abrirDialogo = null;
    };
  }, []);

  const cerrar = useCallback(
    (valor) => {
      if (estado) estado.resolve(valor);
      setEstado(null);
    },
    [estado]
  );

  useEffect(() => {
    if (!estado) return undefined;
    botonCancelar.current?.focus();
    const alTeclear = (e) => {
      if (e.key === 'Escape') cerrar(false);
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [estado, cerrar]);

  if (!estado) return null;

  const peligro = estado.tono !== 'normal';

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0F172A]/50 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) cerrar(false);
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-titulo"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start gap-4">
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
              peligro ? 'bg-[#FEE2E2] text-[#DC2626]' : 'bg-[#E0F2FE] text-[#0057FF]'
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {peligro ? (
                <>
                  <path d="M3 6h18" />
                  <path d="M8 6V4h8v2" />
                  <path d="M19 6l-1 14H6L5 6" />
                  <path d="M10 11v6M14 11v6" />
                </>
              ) : (
                <>
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 8v5M12 16h.01" />
                </>
              )}
            </svg>
          </span>
          <div>
            <h3 id="confirm-titulo" className="text-lg font-bold text-[#0F172A]">
              {estado.titulo || '¿Estás segura?'}
            </h3>
            {estado.mensaje && <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">{estado.mensaje}</p>}
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            ref={botonCancelar}
            type="button"
            onClick={() => cerrar(false)}
            className="rounded-xl border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            {estado.cancelar || 'Cancelar'}
          </button>
          <button
            type="button"
            onClick={() => cerrar(true)}
            className={`rounded-xl px-5 py-2.5 text-sm font-bold text-white ${
              peligro ? 'bg-[#DC2626] hover:bg-[#B91C1C]' : 'bg-[#0057FF] hover:bg-[#0041C4]'
            }`}
          >
            {estado.aceptar || (peligro ? 'Sí, eliminar' : 'Aceptar')}
          </button>
        </div>
      </div>
    </div>
  );
}
