import { describe, it, expect } from 'vitest';
import { summarize } from '../../src/lib/cart';
import { buildOrderMessage, whatsappLink } from '../../src/lib/whatsapp';
import { ply, pan } from './fixtures';

describe('whatsapp', () => {
  it('genera el mensaje con el formato del requerimiento', () => {
    const s = summarize(
      [
        { productId: 'ply001', color: 'beige', size: 'M', qty: 2 },
        { productId: 'pan001', color: 'negro', size: '32', qty: 1 },
      ],
      new Map([ply, pan].map((p) => [p.id, p])),
    );
    const msg = buildOrderMessage(s.items, s.total, {
      storeName: 'NOVARA',
      greeting: 'Hola, me gustaría realizar el siguiente pedido en {store}:',
      closing: '¿Podrían confirmar disponibilidad y costo de envío?',
    });
    expect(msg).toBe(`Hola, me gustaría realizar el siguiente pedido en NOVARA:

Producto: Playera Oversize Essential
Código: PLY001
Talla: M
Color: Beige
Cantidad: 2
Precio unitario: $349 MXN
Subtotal: $698 MXN

Producto: Pantalón Cargo Urban
Código: PAN001
Talla: 32
Color: Negro
Cantidad: 1
Precio unitario: $599 MXN
Subtotal: $599 MXN

Total estimado: $1,297 MXN.

¿Podrían confirmar disponibilidad y costo de envío?`);
  });

  it('construye el enlace wa.me codificado', () => {
    expect(whatsappLink('+52 1 55 1234 5678', 'Hola ¿qué tal?')).toBe('https://wa.me/5215512345678?text=Hola%20%C2%BFqu%C3%A9%20tal%3F');
  });
});
