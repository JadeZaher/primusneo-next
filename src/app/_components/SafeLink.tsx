import type { ReactNode } from 'react';
import Link from 'next/link';
import { resolveSafeLink } from '@/lib/safe-href';

export function SafeLink({
  href,
  className,
  children,
}: {
  href: unknown;
  className?: string;
  children: ReactNode;
}) {
  const resolved = resolveSafeLink(href);
  if (!resolved) {
    return <span>{children}</span>;
  }
  if (resolved.kind === 'relative') {
    return (
      <Link href={resolved.href} className={className}>
        {children}
      </Link>
    );
  }
  if (resolved.kind === 'mailto') {
    return (
      <a href={resolved.href} className={className}>
        {children}
      </a>
    );
  }
  return (
    <a
      href={resolved.href}
      className={className}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </a>
  );
}
