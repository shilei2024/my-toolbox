import { headers } from "next/headers";
import type { Metadata } from "next";
import { SiteHeaderGate } from "@/components/site-header";
import { resolvePublicOrigin } from "@/lib/seo";
import { mainSiteUrl } from "@/lib/site-links";
import "./globals.css";
import "./mavis.css";
import "./studio.css";

export const metadata: Metadata = {
  metadataBase: resolvePublicOrigin(),
  title: {
    default: "Mavis Gallery",
    template: "%s · Mavis Gallery",
  },
  description: "浏览 Mavis 社区公开且通过审核的 AI 图像作品。",
  applicationName: "Mavis Gallery",
  creator: "Mavis",
  publisher: "Mavis",
  formatDetection: { email: false, address: false, telephone: false },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  openGraph: {
    type: "website",
    locale: "zh_CN",
    siteName: "Mavis Gallery",
    title: "Mavis Gallery",
    description: "浏览 Mavis 社区公开且通过审核的 AI 图像作品。",
    url: "/gallery",
  },
  twitter: {
    card: "summary_large_image",
    title: "Mavis Gallery",
    description: "浏览 Mavis 社区公开且通过审核的 AI 图像作品。",
  },
};

// Only validated display preferences enter the DOM. The header takes over on hydration.
const appearance = `try {
  const root = document.documentElement;
  const saved = localStorage.getItem("mavis-ui-v2-theme");
  const old = localStorage.getItem("my-toolbox-theme");
  const mode = ["dark","light","system"].includes(saved) ? saved :
    old === "obsidian" ? "dark" : ["github","bright"].includes(old) ? "light" : "system";
  const rail = localStorage.getItem("mavis-ui-v2-sidebar");
  if (mode !== "system") root.dataset.initialTheme = mode;
  if (rail === "collapsed" || rail === "expanded") root.dataset.initialRail = rail;
} catch {}`;

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const nonce = (await headers()).get("x-nonce");
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>{nonce && <script nonce={nonce} dangerouslySetInnerHTML={{ __html: appearance }} />}</head>
      <body>
        <SiteHeaderGate mainSiteUrl={mainSiteUrl()} />
        {children}
      </body>
    </html>
  );
}
