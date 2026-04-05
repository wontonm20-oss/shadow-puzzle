import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Shadow Puzzle | 影絵パズル",
  description: "見えない3D物体の影だけを手がかりに正体を当てる脳トレパズルゲーム",
  openGraph: {
    title: "Shadow Puzzle | 影絵パズル",
    description: "見えない3D物体の影だけを手がかりに正体を当てる脳トレパズルゲーム",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" className="h-full">
      <body className="h-full bg-[#0d0d2b] text-white">{children}</body>
    </html>
  );
}
