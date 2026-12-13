import { site } from "#content";
import { Footer } from "@/src/components/Footer";
import { Header } from "@/src/components/Header";
import { SkipLink } from "@/src/components/SkipLink";

// Secondary pages (FR-G6): shared header and footer around the page's own <main id="main">.
export default function PagesLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SkipLink href="#main">{site.skipToContent}</SkipLink>
      <Header />
      {children}
      <Footer />
    </>
  );
}
