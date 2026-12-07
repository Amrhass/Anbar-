import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BottomNav, TopNav } from "@/components/Nav";
import { RegisterSW } from "@/components/RegisterSW";
import { AuthProvider } from "@/lib/auth";
import { Gate } from "@/components/Gate";
import { QuickAdd } from "@/components/QuickAdd";
import { PushPrompt } from "@/components/PushPrompt";
import { FirstLogPrompt } from "@/components/FirstLogPrompt";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
  title: "عنبر | دورتك كلها في جيبك",
  description: "إدارة دورة التسمين يوم بيوم، مساعد تشخيص بالأعراض والصور، وتواصل مع طبيب بيطري، بالعربي ولمربي الدواجن في مصر.",
};

export const viewport: Viewport = { themeColor: "#2b6a3e", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-dvh">
        <AuthProvider>
          <TopNav />
          <main className="mx-auto max-w-6xl px-4 pb-32 pt-4 md:px-6 md:pb-16"><Gate>{children}</Gate></main>
          <QuickAdd />
          <PushPrompt />
          <FirstLogPrompt />
          <BottomNav />
        </AuthProvider>
        <RegisterSW />
        <Analytics />
      </body>
    </html>
  );
}
