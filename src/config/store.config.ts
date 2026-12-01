/**
 * Configuración de la tienda (identidad, contacto, textos y funcionalidades).
 *
 * Para un cliente nuevo: edita este archivo, `src/styles/tokens.css`, el contenido de
 * `src/content/` y las imágenes de `src/assets/`. No hace falta tocar componentes ni lógica.
 */

export type PackageId = 1 | 2;
export type FilterGroup = 'category' | 'color' | 'size' | 'price' | 'availability' | 'new' | 'sale';

export interface StoreConfig {
  brand: {
    name: string;
    legalName: string;
    tagline: string;
    description: string;
    /** Ruta relativa a src/assets/ de un logo (opcional). Si no existe, se usa el nombre como wordmark. */
    logo?: string;
  };
  locale: string;
  lang: string;
  currency: string;
  contact: {
    whatsapp: string; // formato internacional sin + (ej. 5215512345678)
    whatsappDisplay: string;
    phone: string;
    phoneDisplay: string;
    email: string;
    address?: string;
    mapUrl?: string;
    hours: { days: string; time: string }[];
  };
  social: { name: string; url: string; icon: 'instagram' | 'facebook' | 'tiktok' | 'pinterest' | 'x' }[];
  announcements: string[];
  benefits: { icon: 'shield' | 'chat' | 'truck' | 'refresh' | 'star' | 'ruler' | 'clock'; title: string; text: string }[];
  paymentMethods: string[];
  shipping: {
    /** Costo fijo de envío. `null` = lo confirma el vendedor. */
    flatRate: number | null;
    freeShippingFrom: number | null;
    methods: string[];
  };
  /** Paquete comercial activo en producción. En la demo el visitante puede cambiarlo. */
  package: PackageId;
  paymentProvider: 'mercadopago' | 'stripe' | 'otro';
  pricing: {
    /** 'from': precios de referencia ("Desde $X"); 'fixed': precio final por prenda. */
    mode: 'from' | 'fixed';
    /** Porcentaje de anticipo que cobra el link de pago (paquete 2). `null` = pago total. */
    depositPercent: number | null;
  };
  /** Citas en el atelier (toma de medidas, pruebas, asesoría). `null` desactiva la función. */
  appointments: {
    types: string[];
    modalities: string[];
    slots: string[];
    /** Días mínimos de anticipación para elegir fecha. */
    minDaysAhead: number;
  } | null;
  /** Tiempo de confección que se muestra en la ficha cuando la pieza está disponible. */
  leadTime: string | null;
  features: {
    favorites: boolean;
    whatsappOrders: boolean;
    share: boolean;
    sizeGuide: boolean;
  };
  /** Textos de la interfaz que cambian según el giro del negocio. */
  labels: {
    item: string;
    items: string;
    color: string;
    colorPlural: string;
    size: string;
    sizeGuide: string;
    cart: string;
    addToCart: string;
    buyNow: string;
    buyNowPayment: string;
    checkout: string;
    sendOrder: string;
  };
  cart: { maxQtyPerLine: number };
  /** Orden en que se muestran las tallas en filtros y selectores. */
  sizeOrder: string[];
  catalog: { homeSectionSize: number; filters: FilterGroup[] };
  messages: { orderGreeting: string; orderClosing: string };
}

export const storeConfig: StoreConfig = {
  brand: {
    name: 'NOVARA',
    legalName: 'NOVARA Atelier',
    tagline: 'Alta costura hecha a tu medida.',
    description:
      'Atelier de alta costura y sastrería para dama. Vestidos de gala, trajes sastre y piezas a la medida confeccionadas a mano en Ciudad de México.',
  },
  locale: 'es-MX',
  lang: 'es',
  currency: 'MXN',
  contact: {
    // Datos ficticios para la demo.
    whatsapp: '5215500000000',
    whatsappDisplay: '+52 55 0000 0000',
    phone: '+525500000001',
    phoneDisplay: '55 0000 0001',
    email: 'atelier@novara.example',
    address: 'Av. Ejemplo 123, Col. Polanco, Ciudad de México (dirección ficticia)',
    mapUrl: 'https://www.openstreetmap.org/#map=15/19.4326/-99.1332',
    hours: [
      { days: 'Martes a viernes', time: '11:00 – 19:00 h (con cita)' },
      { days: 'Sábados', time: '10:00 – 15:00 h (con cita)' },
    ],
  },
  social: [
    { name: 'Instagram', url: 'https://instagram.com/', icon: 'instagram' },
    { name: 'Pinterest', url: 'https://pinterest.com/', icon: 'pinterest' },
    { name: 'Facebook', url: 'https://facebook.com/', icon: 'facebook' },
  ],
  announcements: [
    'Agenda tu cita de medidas en el atelier o a domicilio en CDMX',
    'Colección Noche 2026: vestidos de gala a la medida',
    'Confección artesanal en 3 a 6 semanas',
  ],
  benefits: [
    { icon: 'ruler', title: 'A tu medida', text: 'Cada pieza se patrona y confecciona con tus medidas exactas.' },
    { icon: 'star', title: 'Telas nobles', text: 'Sedas, lanas y crepés seleccionados de casas europeas.' },
    { icon: 'clock', title: 'Dos pruebas incluidas', text: 'Ajustamos la pieza contigo hasta que quede perfecta.' },
    { icon: 'chat', title: 'Asesoría de diseño', text: 'Te acompañamos en la elección de corte, tela y detalles.' },
    { icon: 'shield', title: 'Pago seguro', text: 'Anticipo por plataforma de pago reconocida; nunca pedimos datos de tarjeta.' },
  ],
  paymentMethods: ['Tarjeta de crédito o débito', 'Transferencia bancaria', 'Mercado Pago'],
  shipping: {
    flatRate: null,
    freeShippingFrom: null,
    methods: ['Entrega en el atelier', 'Entrega a domicilio en CDMX', 'Envío asegurado a todo México'],
  },
  package: 2,
  paymentProvider: 'mercadopago',
  pricing: { mode: 'from', depositPercent: 50 },
  appointments: {
    types: ['Toma de medidas', 'Asesoría de diseño', 'Prueba de ajuste'],
    modalities: ['En el atelier', 'A domicilio (CDMX)', 'Videollamada (asesoría)'],
    slots: ['Mañana (11:00 – 14:00)', 'Tarde (14:00 – 19:00)'],
    minDaysAhead: 1,
  },
  leadTime: 'Confección a la medida: 3 a 6 semanas',
  features: {
    favorites: true,
    whatsappOrders: true,
    share: true,
    sizeGuide: true,
  },
  labels: {
    item: 'pieza',
    items: 'piezas',
    color: 'Tela',
    colorPlural: 'Telas',
    size: 'Medidas',
    sizeGuide: 'Guía de medidas',
    cart: 'Tu selección',
    addToCart: 'Agregar a mi selección',
    buyNow: 'Solicitar esta pieza',
    buyNowPayment: 'Apartar con anticipo',
    checkout: 'Solicitud de cotización y cita',
    sendOrder: 'Enviar solicitud por WhatsApp',
  },
  cart: { maxQtyPerLine: 5 },
  sizeOrder: ['A la medida', 'XS', 'S', 'M', 'L', 'XL'],
  catalog: { homeSectionSize: 4, filters: ['category', 'color', 'price', 'new', 'sale'] },
  messages: {
    orderGreeting: 'Hola, me gustaría solicitar una cotización y agendar una cita en {store}:',
    orderClosing: '¿Podrían confirmar el presupuesto y la disponibilidad para la cita?',
  },
};
