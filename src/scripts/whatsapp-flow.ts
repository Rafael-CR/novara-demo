/**
 * Envío de mensajes por WhatsApp.
 *  - Producción: abre wa.me con el número del negocio.
 *  - Demo: muestra el mensaje en una ventana de simulación con opción de copiarlo y,
 *    si se configuró PUBLIC_DEMO_WHATSAPP, de probarlo en un WhatsApp real.
 */
import { storeConfig } from '../config/store.config';
import { IS_DEMO, DEMO_WHATSAPP } from '../config/env';
import { whatsappLink } from '../lib/whatsapp';
import { openDialog, copyText, toast } from './runtime';

export interface SendOptions {
  title?: string;
  intro?: string;
  /** Acciones extra en la simulación (ej. "Simular pedido enviado"). */
  actions?: { label: string; href?: string; onClick?: () => void; primary?: boolean }[];
  /** En producción, adónde ir después de abrir WhatsApp. */
  afterSendHref?: string;
}

export function sendWhatsApp(text: string, opts: SendOptions = {}) {
  if (!IS_DEMO) {
    window.open(whatsappLink(storeConfig.contact.whatsapp, text), '_blank', 'noopener');
    if (opts.afterSendHref) setTimeout(() => (window.location.href = opts.afterSendHref!), 400);
    return;
  }
  const dialog = openDialog('wa-modal');
  if (!dialog) return;
  dialog.querySelector<HTMLElement>('[data-wa-title]')!.textContent = opts.title ?? 'Simulación de WhatsApp';
  dialog.querySelector<HTMLElement>('[data-wa-intro]')!.textContent =
    opts.intro ?? `En la tienda real este mensaje se abriría en WhatsApp dirigido a ${storeConfig.brand.name}.`;
  dialog.querySelector<HTMLElement>('[data-wa-message]')!.textContent = text;

  const tryLink = dialog.querySelector<HTMLAnchorElement>('[data-wa-try]')!;
  if (DEMO_WHATSAPP) {
    tryLink.hidden = false;
    tryLink.href = whatsappLink(DEMO_WHATSAPP, text);
  } else {
    tryLink.hidden = true;
  }

  const copyBtn = dialog.querySelector<HTMLButtonElement>('[data-wa-copy]')!;
  copyBtn.onclick = async () => {
    const ok = await copyText(text);
    toast(ok ? 'Mensaje copiado al portapapeles' : 'No se pudo copiar el mensaje', ok ? 'success' : 'error');
  };

  const extra = dialog.querySelector<HTMLElement>('[data-wa-actions]')!;
  extra.replaceChildren(
    ...(opts.actions ?? []).map((a) => {
      const el = a.href ? document.createElement('a') : document.createElement('button');
      el.className = `btn ${a.primary ? 'btn--primary' : 'btn--outline'}`;
      el.textContent = a.label;
      if (a.href) (el as HTMLAnchorElement).href = a.href;
      else (el as HTMLButtonElement).type = 'button';
      if (a.onClick) el.addEventListener('click', a.onClick);
      return el;
    }),
  );
}
