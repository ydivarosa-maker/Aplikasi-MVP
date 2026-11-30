import "./globals.css";

export const metadata = {
  title: "Safiranaila Batik — Katalog & Pemesanan",
  description:
    "Katalog dan pemesanan batik cap Safiranaila khas Pamekasan dengan kalkulator cuaca dan DP 50%.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="antialiased bg-[#FAF6F0] text-[#3B2312]"
      >
        {children}
      </body>
    </html>
  );
}
