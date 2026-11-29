import "./globals.css";
import AutoTranslate from "@/components/autotranslate";

export const metadata = {
  title: "Quietcare",
  description: "Your parent's medicines, set up once. We call them at every meal.",
  manifest: "/manifest.json",
};

export const viewport = { width: "device-width", initialScale: 1, themeColor: "#F3F1EE" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@500;700&display=swap"
          rel="stylesheet"
        />
        <link rel="apple-touch-icon" href="/icon.svg" />
      </head>
      <body>
        <div className="app">{children}</div>
        <AutoTranslate />
      </body>
    </html>
  );
}
