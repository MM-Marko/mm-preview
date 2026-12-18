// Only used when this folder runs on its own. On the main site, keep the site's own layout (with GTM).
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body style={{ margin: 0 }}>{children}</body></html>);
}
