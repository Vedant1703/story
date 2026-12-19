import type { Metadata } from "next";
import { site } from "#content";
import { pageMetadata } from "@/src/lib/siteMetadata";
import { JsonLd } from "@/src/components/JsonLd";
import { StoreHydration } from "@/src/store/StoreHydration";
import { fontVariables } from "@/src/styles/fonts";
import "@/src/styles/globals.css";

// Site-wide defaults (NFR-S1). Pages set their own title, description and canonical; relative
// URLs resolve against site.url. Per-page Open Graph images arrive in T6.5.
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  applicationName: site.name,
  authors: [{ name: site.person.name, url: site.url }],
  ...pageMetadata({ title: site.title, description: site.description }),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <JsonLd />
        {children}
        <StoreHydration />
      </body>
    </html>
  );
}
