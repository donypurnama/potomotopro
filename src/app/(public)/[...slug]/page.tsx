import { notFound } from 'next/navigation';

/** URL publik yang tidak dikenal: render 404 bermerek di dalam layout publik (tanpa fitur experimental). */
export default function UnknownPublicPath() {
  notFound();
}
