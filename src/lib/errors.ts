/** Error yang pesannya aman ditampilkan ke admin (validasi/aturan bisnis). */
export class UserError extends Error {
  constructor(
    message: string,
    /** Nama field form bila terkait satu field. */
    public readonly field?: string,
    /** Kode flash untuk redirect (lihat components/admin/flash.tsx). */
    public readonly code: string = 'failed',
  ) {
    super(message);
    this.name = 'UserError';
  }
}
