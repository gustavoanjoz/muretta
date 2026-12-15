import { phoneDigits } from './masks';

/** O que a pessoa digitou no campo "E-mail ou celular" (igual ao Contact do SwiftUI). */
export type Contact = { kind: 'email'; value: string } | { kind: 'phone'; value: string };

export function parseContact(raw: string): Contact | null {
  const text = raw.trim();
  if (text.includes('@')) {
    const parts = text.toLowerCase().split('@');
    if (parts.length !== 2 || !parts[0] || !parts[1].includes('.')) return null;
    return { kind: 'email', value: text.toLowerCase() };
  }
  const digits = phoneDigits(text);
  return digits.length === 10 || digits.length === 11 ? { kind: 'phone', value: digits } : null;
}

/** "11987654321" → "(11) 98765-4321" */
export function formatPhone(raw: string): string {
  const d = phoneDigits(raw);
  if (d.length !== 10 && d.length !== 11) return raw;
  const split = d.length === 11 ? 7 : 6;
  return `(${d.slice(0, 2)}) ${d.slice(2, split)}-${d.slice(split)}`;
}

/**
 * ⚠️ SÓ PARA TESTE (pedido do Gustavo): "admin" / 123456 entra na conta de teste do servidor
 * (admin@example.com, seeds/0006). Apagar antes de abrir para clientes, junto com a conta no D1.
 */
export const TEST_ADMIN = { user: 'admin', serverEmail: 'admin@example.com' };

export function testAdminIdentifier(typed: string): string | null {
  return typed.trim().toLowerCase() === TEST_ADMIN.user ? TEST_ADMIN.serverEmail : null;
}
