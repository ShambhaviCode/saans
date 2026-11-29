import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Saans · Smog-season air coach",
  description:
    "Live air quality for your city, the cleanest hours of the day, and a plan for your family: low-emission routines, indoor air fixes and the impact of each choice.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f2ec" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1318" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <a href="#main" className="sr-only-focusable absolute left-4 top-4 z-50 rounded-md bg-card px-4 py-2 text-ink shadow">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
