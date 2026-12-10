import './globals.css';
export const metadata = { title: 'TradeEthiopia TASK MANAGER' };
// viewport-fit=cover lets the layout use the safe-area insets on phones with a notch or home bar (Next.js 14+)
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };
export default function Root({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
