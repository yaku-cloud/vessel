import { RippleLink } from '@/components/ui/RippleLink';

export default function Page() {
  return (
    <main
      style={{
        display: 'grid',
        placeItems: 'center',
        height: '100vh',
        gap: 24,
        background: 'var(--ink)',
        color: 'var(--bone)',
      }}
    >
      <h1 style={{ fontSize: 64, letterSpacing: '-0.03em' }}>Scent, made visible.</h1>
      <RippleLink
        href="#"
        style={{
          padding: '14px 28px',
          borderRadius: 999,
          border: '1px solid var(--bone)',
          textDecoration: 'none',
          color: 'var(--bone)',
        }}
      >
        Enter the collection
      </RippleLink>
    </main>
  );
}
