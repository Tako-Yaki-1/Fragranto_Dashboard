import { cormorant, montserrat } from "@/lib/fonts";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets the phone bar pad itself past the home indicator and rounded corners.
  viewportFit: "cover" as const,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4eee5" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0b0d" },
  ],
};

export const metadata = {
  title: "Fragranto Prestige",
  description: "Stock and sales dashboard",
  appleWebApp: {
    capable: true,
    title: "Fragranto",
    statusBarStyle: "black-translucent" as const,
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${cormorant.variable} ${montserrat.variable}`}
    >
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
