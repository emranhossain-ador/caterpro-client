import { Assistant } from "@/components/chat/assistant";
import { Footer } from "@/components/footer/footer";
import { Navbar } from "@/components/navbar/navbar";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main id="main" className="min-h-[60vh]">{children}</main>
      <Footer />
      <Assistant />
    </>
  );
}
