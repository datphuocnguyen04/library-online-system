import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google"; // Import font chuẩn
import "./globals.css";

// Font cho nội dung chính (dễ đọc)
const inter = Inter({ 
  subsets: ["latin"],
  variable: "--font-sans",
});

// Font cho tiêu đề (sang trọng, giống báo chí/đại học)
const playfair = Playfair_Display({ 
  subsets: ["latin"],
  variable: "--font-serif",
});

export const metadata: Metadata = {
  title: "Troy University Library System",
  description: "Access millions of books and digital resources.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body 
        className={`${inter.variable} ${playfair.variable} font-sans antialiased min-h-screen flex flex-col`}
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}