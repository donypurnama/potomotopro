/**
 * Di produksi cookie memakai prefiks `__Host-`: browser hanya menerimanya bila Secure, Path=/,
 * dan tanpa atribut Domain, sehingga subdomain/HTTP tidak dapat menimpa sesi.
 * Aman diimpor dari proxy (tanpa dependensi Node).
 */
export function sessionCookieName(): string {
  return process.env.NODE_ENV === 'production' ? '__Host-ptp_session' : 'ptp_session';
}
