/** Path relatif di DB -> URL publik. Prod: Nginx menyajikan /uploads dari UPLOAD_DIR. */
export function mediaUrl(relativePath: string): string {
  return `/uploads/${relativePath.replace(/^\/+/, '')}`;
}
