export function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

/** wa.me butuh nomor internasional tanpa '+' dan tanpa spasi. */
export function whatsappLink(number: string, message?: string): string {
  const digits = number.replace(/\D/g, '');
  const text = message?.trim() ? `?text=${encodeURIComponent(message.trim())}` : '';
  return `https://wa.me/${digits}${text}`;
}

export function telHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return `tel:${cleaned}`;
}
