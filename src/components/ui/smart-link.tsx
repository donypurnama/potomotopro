import Link from 'next/link';
import { isExternalUrl } from '@/lib/links';

type Props = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { href: string };

/** Link internal pakai next/link; eksternal buka tab baru dengan rel aman. */
export function SmartLink({ href, children, ...rest }: Props) {
  if (isExternalUrl(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} {...rest}>
      {children}
    </Link>
  );
}
