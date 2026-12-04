/**
 * The real root layout, with <html lang>, is app/[lang]/layout.tsx: the language comes from the
 * URL. This one only passes through, so app/not-found.tsx can render for paths outside it.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
