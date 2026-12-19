export function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <header className="mb-5">
      <h1 className="text-2xl font-black">{title}</h1>
      {description && <p className="text-muted mt-1 text-sm">{description}</p>}
    </header>
  );
}

export function StatusBadge({
  active,
  on = 'Aktif',
  off = 'Nonaktif',
}: {
  active: boolean;
  on?: string;
  off?: string;
}) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${active ? 'bg-green-100 text-green-800' : 'bg-soft text-muted'}`}
    >
      {active ? on : off}
    </span>
  );
}
