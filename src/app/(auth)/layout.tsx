import { Logo, ThemeToggle } from "@/components/shared/common";
import { SafeImage } from "@/components/shared/safe-image";
import { IMG } from "@/lib/images";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 min-h-dvh lg:grid-cols-2">
      <aside className="relative hidden lg:block">
        <SafeImage src={IMG.weddingTable} alt="Set reception table" sizes="50vw" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#101b18] via-[#101b18]/40 to-transparent" />
        <p className="heading absolute right-10 bottom-12 left-10 text-4xl text-white">Good food, well planned, remembered for years.</p>
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="flex items-center justify-between p-5"><Logo /><ThemeToggle /></header>
        <main id="main" className="m-auto w-full max-w-md px-5 pb-12">{children}</main>
      </div>
    </div>
  );
}
