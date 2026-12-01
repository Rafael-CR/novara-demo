/** Lectura y validación de los campos de cita (compartido por /pedido/ y /cita/). */
import { storeConfig } from '../config/store.config';

const clean = (v: FormDataEntryValue | null, max: number) =>
  String(v ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);

const toIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fmt = (iso: string) =>
  iso ? new Intl.DateTimeFormat(storeConfig.locale, { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`)) : '';

/** Prepara el formulario: fechas mínimas y contador de notas. */
export function setupAppointmentForm(form: HTMLFormElement) {
  const today = new Date();
  form.querySelectorAll<HTMLInputElement>('input[type="date"]').forEach((i) => {
    const min = new Date(today);
    min.setDate(min.getDate() + Number(i.dataset.minDays ?? 0));
    i.min = toIso(min);
  });
  const notes = form.querySelector<HTMLTextAreaElement>('textarea[name="notes"]');
  const count = form.querySelector<HTMLElement>('[data-notes-count]');
  notes?.addEventListener('input', () => count && (count.textContent = `${notes.value.length} / ${notes.maxLength}`));
}

/** Valida y devuelve los datos como pares [etiqueta, valor] para el mensaje; null si hay error. */
export function readAppointment(form: HTMLFormElement, errorEl: HTMLElement | null): [string, string][] | null {
  const fd = new FormData(form);
  const name = clean(fd.get('name'), 60);
  const date = clean(fd.get('date'), 10);
  const eventDate = clean(fd.get('eventDate'), 10);
  const fail = (msg: string, field: string) => {
    if (errorEl) {
      errorEl.textContent = msg;
      errorEl.hidden = false;
    }
    const input = form.querySelector<HTMLElement>(`[name="${field}"]`);
    input?.setAttribute('aria-invalid', 'true');
    input?.focus();
    return null;
  };
  form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
  if (errorEl) errorEl.hidden = true;
  if (name && !/^[\p{L}\s.'-]{2,}$/u.test(name)) return fail('El nombre solo puede contener letras y espacios.', 'name');
  const dateInput = form.querySelector<HTMLInputElement>('input[name="date"]');
  if (date && dateInput?.min && date < dateInput.min) return fail('Elige una fecha a partir de mañana.', 'date');
  if (date && eventDate && eventDate < date) return fail('La fecha del evento no puede ser anterior a la cita.', 'eventDate');
  return [
    ['Nombre', name],
    ['Tipo de cita', clean(fd.get('appointmentType'), 60)],
    ['Modalidad', clean(fd.get('modality'), 60)],
    ['Fecha preferida', fmt(date)],
    ['Horario', clean(fd.get('slot'), 60)],
    ['Fecha del evento', fmt(eventDate)],
    ['Notas', clean(fd.get('notes'), 300)],
  ];
}
