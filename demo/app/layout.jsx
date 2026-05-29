import './globals.css';

export const metadata = {
  title: 'Yappy（唠唠）· AI 口语陪练 Demo',
  description: 'AI 多语种口语陪练 — 英语对练可运行 Demo（回合制）',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
