export function SerpentBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#07080b]"
      style={{
        backgroundImage: [
          'radial-gradient(ellipse 65% 42% at 50% -5%, rgba(79, 139, 255, 0.11), transparent 70%)',
          'radial-gradient(ellipse 40% 32% at 88% 12%, rgba(212, 191, 146, 0.055), transparent 65%)',
        ].join(', '),
      }}
    >
      {/* Ultra-minimalist architectural grid hairlines (zero-blur GPU fast) */}
      <div
        className="absolute inset-0 opacity-[0.025]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.7) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.7) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          maskImage:
            'radial-gradient(ellipse 80% 60% at 50% 25%, black 20%, transparent 90%)',
        }}
      />
    </div>
  );
}
