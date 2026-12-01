/**
 * Estado persistente en el navegador (localStorage) con notificación de cambios.
 * - Sincroniza entre pestañas con el evento `storage`.
 * - Si localStorage no está disponible (modo privado estricto), funciona en memoria.
 * - Si en el futuro se agrega un backend, solo cambia este módulo (o se agrega un
 *   "adapter" remoto) y los componentes siguen igual.
 */
type Listener<T> = (value: T) => void;

export interface PersistentStore<T> {
  get(): T;
  set(value: T): void;
  update(fn: (value: T) => T): void;
  subscribe(fn: Listener<T>): () => void;
}

const PREFIX = 'novara:';

function safeStorage(): Storage | null {
  try {
    const s = window.localStorage;
    const k = `${PREFIX}__test`;
    s.setItem(k, '1');
    s.removeItem(k);
    return s;
  } catch {
    return null;
  }
}

export function createStore<T>(key: string, initial: T, sanitize: (raw: unknown) => T): PersistentStore<T> {
  const storageKey = PREFIX + key;
  const storage = typeof window !== 'undefined' ? safeStorage() : null;
  const listeners = new Set<Listener<T>>();

  const read = (): T => {
    if (!storage) return initial;
    try {
      const raw = storage.getItem(storageKey);
      return raw == null ? initial : sanitize(JSON.parse(raw));
    } catch {
      return initial;
    }
  };

  let value = read();
  const emit = () => listeners.forEach((l) => l(value));

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key === storageKey) {
        value = read();
        emit();
      }
    });
  }

  return {
    get: () => value,
    set(next) {
      value = next;
      try {
        storage?.setItem(storageKey, JSON.stringify(next));
      } catch {
        /* cuota llena o bloqueado: se mantiene en memoria */
      }
      emit();
    },
    update(fn) {
      this.set(fn(value));
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
