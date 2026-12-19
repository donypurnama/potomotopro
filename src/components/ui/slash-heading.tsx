export function SlashHeading({
  as: Tag = 'h2',
  className = '',
  children,
}: {
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Tag className={`flex items-center gap-3 font-black uppercase italic ${className}`}>
      <i className="slash !h-5 !w-2" aria-hidden="true" />
      {children}
    </Tag>
  );
}
