// src/app/layout.tsx
import "./globals.css";
import { Providers } from "@/store/Providers";

export const metadata = {
  title: "Annotation Activity Console",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-white text-gray-900">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
