import { storeConfig, type PackageId } from '../config/store.config';
import { IS_DEMO } from '../config/env';

/**
 * Funcionalidades por paquete.
 *  - Paquete 1: catálogo + pedidos por WhatsApp.
 *  - Paquete 2: todo lo anterior + links de pago externos.
 *
 * En producción el paquete es fijo (storeConfig.package) y lo que no aplica ni siquiera se
 * renderiza. En la demo se renderizan ambos y el selector alterna con `html[data-package]`.
 */
export const PACKAGE_STORAGE_KEY = 'store:package';

export function buildPackage(): PackageId {
  return storeConfig.package;
}

/** ¿Se deben incluir en el HTML los elementos del paquete 2? */
export const renderPaymentLinks = IS_DEMO || storeConfig.package === 2;

export const features = storeConfig.features;
