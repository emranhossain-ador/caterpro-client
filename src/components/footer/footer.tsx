import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/shared/common";
import { getCategories } from "@/lib/api";
import { CONTACT } from "@/lib/constants";
import { Newsletter } from "./newsletter";

const SOCIAL: [string, string, string][] = [
  ["X", "https://x.com", "M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23zm-1.16 17.52h1.83L7.08 4.13H5.12z"],
  ["Facebook", "https://facebook.com", "M14 8.5V6.8c0-.8.5-1 1-1h2V2.2L14.2 2C11 2 10 4 10 6.5v2H7V12h3v10h4V12h2.8l.5-3.5z"],
  ["Instagram", "https://instagram.com", "M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3zm5 3.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM17.5 5.3a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z"],
];

export async function Footer() {
  const categories = await getCategories()
    .then((items) => items.filter((category) => category.isActive))
    .catch(() => []);
  const column = (title: string, links: string[][]) => (
    <nav aria-label={title}>
      <h2 className="mb-3 text-sm font-semibold">{title}</h2>
      <ul className="space-y-2 text-sm text-muted-foreground">
        {links.map(([href, label]) => <li key={label}><Link href={href} className="hover:text-foreground">{label}</Link></li>)}
      </ul>
    </nav>
  );
  return (
    <footer className="mt-24 border-t bg-cream">
      <div className="container-page grid grid-cols-1 gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-4 text-sm text-muted-foreground">Book trusted caterers for weddings, offices and family tables, with one clear price per person.</p>
          <div className="mt-4 flex gap-2">
            {SOCIAL.map(([label, href, d]) => (
              <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={`CaterPro on ${label}`} className="grid size-9 place-items-center rounded-full border hover:bg-muted">
                <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden><path d={d} /></svg>
              </a>
            ))}
          </div>
        </div>
        {column("Quick links", [["/", "Home"], ["/packages", "Packages"], ["/about", "About Us"], ["/contact", "Contact"]])}
        {column("Services", categories.map((category) => [`/packages?category=${encodeURIComponent(category.slug)}`, category.name]))}
        <div>
          <h2 className="mb-3 text-sm font-semibold">Contact</h2>
          <ul className="space-y-2.5 text-sm text-muted-foreground [&_li]:flex [&_li]:gap-2 [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0">
            <li><MapPin />{CONTACT.address}</li>
            <li><Phone /><a href={`tel:${CONTACT.phone.replace(/[^+\d]/g, "")}`}>{CONTACT.phone}</a></li>
            <li><Mail /><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></li>
          </ul>
        </div>
      </div>
      <div className="container-page flex flex-col gap-6 border-t py-8 md:flex-row md:items-center md:justify-between">
        <Newsletter id="footer-newsletter" />
        <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} CaterPro. All rights reserved.</p>
      </div>
    </footer>
  );
}
