import { SiteFooterLight, SiteHeader } from "@/components/layout/site-header";

/** The home page has its own white footer; inner pages use the navy one. */
export default function HomeLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1 bg-white">
        {children}
      </main>
      <SiteFooterLight />
    </>
  );
}
