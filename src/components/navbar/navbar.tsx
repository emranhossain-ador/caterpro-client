"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LayoutDashboard, LogOut, Menu } from "lucide-react";
import { toast } from "react-toastify";
import { Avatar, Logo, ThemeToggle } from "@/components/shared/common";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useStore } from "@/hooks/use-store";
import { HOME_FOR } from "@/lib/constants";
import { cn } from "@/lib/utils";

const LINKS = [["/", "Home"], ["/packages", "Catering Services"], ["/about", "About Us"], ["/contact", "Contact"]];

export function ProfileMenu() {
  const { user, signOut } = useStore();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      toast.success("Signed out");
      router.replace("/");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  if (!user) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label="Account menu" className="rounded-full"><Avatar name={user.name} src={user.avatar} /></DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel><span className="block text-sm font-semibold text-foreground">{user.name}</span>{user.email}</DropdownMenuLabel>
        <DropdownMenuItem asChild><Link href={HOME_FOR[user.role]}><LayoutDashboard /> Dashboard</Link></DropdownMenuItem>
        <DropdownMenuItem disabled={signingOut} onSelect={() => void handleSignOut()}>
          <LogOut /> {signingOut ? "Signing out…" : "Log out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Navbar() {
  const path = usePathname();
  const { user } = useStore();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <header className={cn("sticky top-0 z-40 border-b transition-all duration-300", scrolled ? "bg-background/85 shadow-sm backdrop-blur-lg" : "border-transparent bg-background")}>
      <div className={cn("container-page flex items-center justify-between gap-3 transition-all", scrolled ? "h-16" : "h-20")}>
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
              className={cn("border-b-2 py-1 text-sm transition-colors", active(href) ? "border-gold font-medium" : "border-transparent text-muted-foreground hover:text-foreground")}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          {user ? <ProfileMenu /> : (
            <div className="hidden gap-1.5 sm:flex">
              <Button asChild variant="ghost"><Link href="/login">Login</Link></Button>
              <Button asChild><Link href="/register">Register</Link></Button>
            </div>
          )}
          <Dialog>
            <DialogTrigger asChild><Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu"><Menu /></Button></DialogTrigger>
            <DialogContent side="right" title="Menu">
              <nav aria-label="Mobile" className="flex flex-col gap-1">
                {[...LINKS, ...(user ? [[HOME_FOR[user.role], "Dashboard"]] : [["/login", "Login"], ["/register", "Register"]])].map(([href, label]) => (
                  <DialogClose key={href} asChild>
                    <Link href={href} className={cn("rounded-xl px-3 py-2.5", active(href) ? "bg-muted font-medium" : "hover:bg-muted")}>{label}</Link>
                  </DialogClose>
                ))}
              </nav>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </header>
  );
}
