/** Solicitud de cotización y cita: resumen, datos de la cita y envío por WhatsApp. */
import { cartStore, cartSummary, currentPackage } from './runtime';
import { sendWhatsApp } from './whatsapp-flow';
import { setupAppointmentForm, readAppointment } from './appointment';
import { summaryHtml, missingNotice, unavailableNotice, emptyCartHtml, loadErrorHtml, compactItemsHtml } from './cart-view';
import { buildOrderMessage } from '../lib/whatsapp';
import { shippingCost } from '../lib/cart';
import { depositAmount } from '../lib/price';
import { storeConfig } from '../config/store.config';
import { url } from '../lib/url';

const root = document.querySelector<HTMLElement>('[data-checkout]');
if (root) init(root);

function init(root: HTMLElement) {
  const itemsEl = root.querySelector<HTMLElement>('[data-checkout-items]')!;
  const summaryEl = root.querySelector<HTMLElement>('[data-checkout-summary]')!;
  const sendBtn = root.querySelector<HTMLButtonElement>('[data-send-order]')!;
  const form = root.querySelector<HTMLFormElement>('[data-checkout-form]')!;
  const formError = form.querySelector<HTMLElement>('[data-form-error]');
  setupAppointmentForm(form);

  const render = async () => {
    if (!cartStore.get().length) {
      root.innerHTML = `<div class="checkout__empty">${emptyCartHtml()}</div>`;
      return;
    }
    try {
      const s = await cartSummary();
      if (!s.items.length) {
        root.innerHTML = `<div class="checkout__empty">${missingNotice(s)}${emptyCartHtml()}</div>`;
        return;
      }
      itemsEl.innerHTML = missingNotice(s) + unavailableNotice(s) + compactItemsHtml(s);
      summaryEl.innerHTML = summaryHtml(s);
      sendBtn.disabled = false;
    } catch {
      itemsEl.innerHTML = loadErrorHtml();
      sendBtn.disabled = true;
    }
  };

  sendBtn.addEventListener('click', async () => {
    const details = readAppointment(form, formError);
    if (!details) return;
    const s = await cartSummary();
    const pkg = currentPackage();
    const ship = shippingCost(s.total, storeConfig.shipping);
    const dep = storeConfig.pricing.depositPercent;
    const text = buildOrderMessage(s.items, s.total, {
      storeName: storeConfig.brand.legalName,
      greeting: storeConfig.messages.orderGreeting,
      closing: storeConfig.messages.orderClosing,
      currency: storeConfig.currency,
      shipping: ship,
      labels: { color: storeConfig.labels.color, size: storeConfig.labels.size },
      details,
      deposit: pkg === 2 && dep != null ? { percent: dep, amount: depositAmount(s.total + (ship ?? 0), dep) } : null,
    });
    sendWhatsApp(text, {
      title: 'Solicitud preparada (simulación de WhatsApp)',
      intro:
        pkg === 2
          ? 'En el atelier real este mensaje llega por WhatsApp. Al confirmar presupuesto y cita, el atelier te envía un link de pago para el anticipo.'
          : 'En el atelier real este mensaje llega por WhatsApp para confirmar presupuesto y agendar tu cita.',
      afterSendHref: url('/gracias/?tipo=whatsapp'),
      actions: [
        { label: 'Simular solicitud enviada', href: url('/gracias/?tipo=whatsapp'), primary: pkg === 1 },
        ...(pkg === 2 ? [{ label: 'Simular link de anticipo del atelier', href: url('/pago-simulado/?origen=carrito'), primary: true }] : []),
      ],
    });
  });

  cartStore.subscribe(render);
  render();
}
