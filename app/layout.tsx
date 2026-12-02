import type { Metadata } from "next";
import { site } from "#content";
import { StoreHydration } from "@/src/store/StoreHydration";
import "@/src/styles/globals.css";

export const metadata: Metadata = {
  title: site.title,
  description: site.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        {children}
        <StoreHydration />
      </body>
    </html>
  );
}
