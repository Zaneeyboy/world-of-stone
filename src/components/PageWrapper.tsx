interface PageWrapperProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * The page's main area. It eases in with CSS, so the content is in the first paint
 * (no waiting for JavaScript before anything shows) and the skip link can land on it.
 */
export default function PageWrapper({ children, className = 'min-h-screen pt-24' }: PageWrapperProps) {
  return (
    <main id='main-content' tabIndex={-1} className={`page-enter focus:outline-none ${className}`}>
      {children}
    </main>
  );
}
