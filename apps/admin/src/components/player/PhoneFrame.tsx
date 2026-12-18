/** A phone-sized box (iPhone 15 logical size) so authors see roughly what fits on screen. */
export function PhoneFrame({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <section className="phone" aria-label={label}>
      {children}
    </section>
  );
}
