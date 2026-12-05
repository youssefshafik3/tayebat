import type { Metadata } from "next";
import { Cairo, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { FeedbackProvider } from "@/components/ui/FeedbackBanner";
import { ThemeLanguageProvider } from "@/components/providers/ThemeLanguageProvider";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-cairo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Tayebat · Local Business Delivery & Fulfillment",
  description:
    "Local Business Delivery and Fulfillment Management System connecting customers, partners, riders, and platform administrators.",
  icons: {
    icon: "/assets/Logos-Icons/App Logo/Tayebat Bowl Logo.png",
    shortcut: "/assets/Logos-Icons/App Logo/Tayebat Bowl Logo.png",
    apple: "/assets/Logos-Icons/App Logo/Tayebat Bowl Logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`dark ${plusJakarta.variable} ${cairo.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('tayebat_theme');if(t==='light'){document.documentElement.setAttribute('data-theme','light');document.documentElement.classList.remove('dark');}var l=localStorage.getItem('tayebat_lang');if(l==='ar'){document.documentElement.setAttribute('lang','ar');document.documentElement.setAttribute('dir','rtl');}}catch(e){}`,
          }}
        />
      </head>
      <body>
        <ThemeLanguageProvider>
          <FeedbackProvider>{children}</FeedbackProvider>
        </ThemeLanguageProvider>
      </body>
    </html>
  );
}
