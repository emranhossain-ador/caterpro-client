import Link from "next/link";
import { ArrowRight, BadgeCheck, CalendarCheck, CreditCard, PartyPopper, ReceiptText, Search, Send, ShieldCheck, SlidersHorizontal, Star } from "lucide-react";
import { Newsletter } from "@/components/footer/newsletter";
import { FeaturedPackages } from "@/components/packages/featured-packages";
import { Avatar } from "@/components/shared/common";
import { Reveal } from "@/components/shared/motion";
import { SafeImage } from "@/components/shared/safe-image";
import { Button } from "@/components/ui/button";
import { IMG } from "@/lib/images";
import { getCategories, getPublicCateringPackages, type Category, type PublicCateringPackage } from "@/lib/api";
import { GALLERY, TESTIMONIALS } from "@/data/mock-content";

type PopularCategoriesResult = {
  items: Array<Category & { packageCount: number }>;
  error: string;
};

const loadPopularCategories = async (): Promise<PopularCategoriesResult> => {
  let categories: Category[];
  try {
    categories = (await getCategories()).filter((category) => category.isActive !== false);
  } catch (error) {
    console.error("Homepage popular categories: category API request failed", error);
    return {
      items: [],
      error: "The catering catalog API could not be reached. Check the Production NEXT_PUBLIC_API_URL in Vercel; it must point to the deployed API, not localhost.",
    };
  }

  const results = await Promise.all(categories.map(async (category) => {
    try {
      const packages = await getPublicCateringPackages({ categoryId: category._id, pageSize: 1 });
      return { ...category, packageCount: packages.total, failed: false };
    } catch (error) {
      console.error(`Homepage popular categories: package count failed for ${category.slug}`, error);
      return { ...category, packageCount: 0, failed: true };
    }
  }));
  const failedCount = results.filter((category) => category.failed).length;
  if (categories.length > 0 && failedCount === categories.length) {
    return {
      items: [],
      error: "Categories loaded, but the API could not retrieve published packages. Check the production API URL and API logs.",
    };
  }

  return {
    items: results
      .filter((category) => category.packageCount > 0)
      .sort((a, b) => b.packageCount - a.packageCount || a.name.localeCompare(b.name))
      .slice(0, 6),
    error: "",
  };
};

const categoryFallbackImage = (category: Category) => {
  const key = `${category.slug} ${category.name}`.toLowerCase();
  if (key.includes("wedding")) return IMG.wedding;
  if (key.includes("corporate") || key.includes("conference")) return IMG.conference;
  if (key.includes("birthday") || key.includes("cake")) return IMG.birthday;
  if (key.includes("outdoor")) return IMG.outdoor;
  if (key.includes("family")) return IMG.family;
  return IMG.banquet;
};

type HomepageGalleryItem = { src: string; label: string; wide?: boolean; href?: string };

const loadHomepageGallery = async (): Promise<HomepageGalleryItem[]> => {
  try {
    const [listing, categories] = await Promise.all([
      getPublicCateringPackages({ pageSize: 50 }),
      getCategories(),
    ]);
    const categoryNameById = new Map(categories.map((category) => [category._id, category.name]));
    const seenImages = new Set<string>();
    const liveItems: HomepageGalleryItem[] = [];

    for (const pkg of listing.items) {
      const categoryName = typeof pkg.categoryId === "string"
        ? categoryNameById.get(pkg.categoryId)
        : pkg.categoryId.name;
      for (const source of pkg.images ?? []) {
        const src = source.trim();
        if (!src || seenImages.has(src)) continue;
        seenImages.add(src);
        liveItems.push({
          src,
          label: categoryName ? `${pkg.name} · ${categoryName}` : pkg.name,
          href: `/packages/${pkg.slug}`,
        });
        if (liveItems.length === 5) break;
      }
      if (liveItems.length === 5) break;
    }

    const fallbackItems = GALLERY
      .filter((item) => !seenImages.has(item.src))
      .map(({ src, label, wide }) => ({ src, label, wide }));
    return [...liveItems, ...fallbackItems].slice(0, 5).map((item, index) => ({
      ...item,
      wide: index === 0 || index === 4,
    }));
  } catch {
    return GALLERY.map((item) => ({ ...item }));
  }
};

const STEPS = [
  [Search, "Explore Packages", "Compare menus, minimum guests and price per person."],
  [Send, "Submit Event Requirements", "Share your date, venue and guest count."],
  [CalendarCheck, "Confirm Your Booking", "Your caterer reviews and accepts the request."],
  [PartyPopper, "Enjoy Your Event", "Follow progress, then pay after completion."],
] as const;
const WHY = [
  [BadgeCheck, "Verified Catering Partners", "Managers are authorised by a CaterPro admin."],
  [SlidersHorizontal, "Flexible Catering Packages", "From 15-guest dinners to 250-guest weddings."],
  [ReceiptText, "Transparent Pricing", "A fixed price per person, with no negotiation."],
  [CalendarCheck, "Easy Booking Management", "Requests, status and history in one dashboard."],
  [CreditCard, "Secure Online Payments", "Pay through a payment gateway once your event is complete."],
] as const;

function Heading({ eyebrow, title, action }: { eyebrow: string; title: string; action?: React.ReactNode }) {
  return (
    <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-4">
      <div><p className="eyebrow mb-2">{eyebrow}</p><h2 className="heading max-w-xl text-3xl sm:text-4xl">{title}</h2></div>
      {action}
    </Reveal>
  );
}

export default async function HomePage() {
  const [popularCategoryResult, galleryItems] = await Promise.all([
    loadPopularCategories(),
    loadHomepageGallery(),
  ]);
  const popularCategories = popularCategoryResult.items;
  return (
    <>
      <section className="bg-cream">
        <div className="container-page grid grid-cols-1 items-center gap-12 py-14 lg:grid-cols-12 lg:py-24">
          <Reveal className="lg:col-span-6">
            <p className="eyebrow mb-5">Catering and event management, in one place</p>
            <h1 className="heading text-4xl leading-[1.08] sm:text-6xl xl:text-7xl">Exceptional Catering. <em className="text-primary">Unforgettable</em> Moments.</h1>
            <p className="mt-6 max-w-lg text-lg text-muted-foreground">Choose a curated menu, book your date and follow your event from the first request to the last plate.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link href="/packages">Explore Catering Services <ArrowRight /></Link></Button>
              <Button asChild size="lg" variant="outline"><Link href="/contact?subject=partner">Become a Catering Partner</Link></Button>
            </div>
            <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground [&_li]:flex [&_li]:items-center [&_li]:gap-2 [&_svg]:size-4 [&_svg]:text-gold-ink">
              <li><ShieldCheck />Admin-authorised caterers</li><li><ReceiptText />Fixed per-person price</li><li><CreditCard />No advance payment</li>
            </ul>
          </Reveal>
          <Reveal delay={0.15} className="relative pb-10 lg:col-span-6 lg:pl-8">
            <div className="relative ml-auto aspect-[4/5] w-[88%] overflow-hidden rounded-t-[12rem] rounded-b-3xl shadow-2xl">
              <SafeImage src={IMG.banquet} alt="Catered banquet table" priority sizes="(max-width: 1024px) 90vw, 45vw" />
            </div>
            <div className="absolute bottom-0 left-0 aspect-square w-[42%] overflow-hidden rounded-3xl border-8 border-cream shadow-xl">
              <SafeImage src={IMG.plated} alt="Plated course" sizes="30vw" />
            </div>
            <div aria-hidden className="absolute top-8 left-2 size-24 rounded-full border border-gold sm:size-32" />
          </Reveal>
        </div>
      </section>

      <section className="container-page pt-24">
        <Heading
          eyebrow="Signature menus"
          title="Featured catering packages"
          action={
            <Button asChild variant="outline">
              <Link href="/packages">All Catering Packages <ArrowRight /></Link>
            </Button>
          }
        />
        <FeaturedPackages />
      </section>

      <section className="container-page pt-24">
        <Heading
          eyebrow="For every occasion"
          title="Popular catering categories"
          action={<Button asChild variant="outline"><Link href="/packages">Explore all packages <ArrowRight /></Link></Button>}
        />
        {!popularCategories.length ? (
          <div className="rounded-2xl border border-dashed px-6 py-10 text-center">
            {popularCategoryResult.error ? (
              <>
                <h3 className="font-semibold">Popular categories are temporarily unavailable</h3>
                <p className="mx-auto mt-2 max-w-2xl text-sm text-muted-foreground">{popularCategoryResult.error}</p>
                <p className="mt-2 text-xs text-muted-foreground">In Vercel, set <code>NEXT_PUBLIC_API_URL</code> in the Web project&apos;s Production environment to the public API origin (for example, <code>https://your-api-domain</code>), then redeploy the Web project. Do not include <code>/api/v1</code> at the end.</p>
                <Button asChild variant="outline" className="mt-4"><Link href="/packages">Browse packages</Link></Button>
              </>
            ) : (
              <>
                <h3 className="font-semibold">Categories are being prepared</h3>
                <p className="mt-1 text-sm text-muted-foreground">Published catering categories will appear here.</p>
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {popularCategories.map((category, index) => {
              const categoryImage = category.image?.trim() || categoryFallbackImage(category);
              const columns = popularCategories.length <= 2
                ? "lg:col-span-3"
                : popularCategories.length === 3
                  ? "lg:col-span-2"
                  : index < 2 ? "lg:col-span-3" : "lg:col-span-2";
              return (
                <Reveal key={category._id} delay={index * 0.07} className={columns}>
                  <Link href={`/packages?category=${encodeURIComponent(category.slug)}`} className="group relative block h-64 overflow-hidden rounded-2xl">
                    <SafeImage src={categoryImage} alt="" className="transition-transform duration-700 group-hover:scale-110" />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <span className="absolute inset-x-0 bottom-0 p-5 text-white">
                      <span className="heading block text-xl">{category.name}</span>
                      <span className="mt-1 block text-sm text-white/85">{category.description?.trim() || "Explore published menus for your next event."}</span>
                      <span className="mt-2 inline-flex rounded-full bg-white/15 px-2.5 py-1 text-xs text-white">{category.packageCount} {category.packageCount === 1 ? "package" : "packages"}</span>
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        )}
      </section>

      <section className="mt-24 bg-[#101b18] py-20 text-[#eef2ef]">
        <div className="container-page">
          <Reveal><p className="mb-2 text-sm font-semibold text-[#d5a85b]">Four simple steps</p><h2 className="heading mb-12 text-3xl sm:text-4xl">How CaterPro works</h2></Reveal>
          <ol className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([Icon, title, text], i) => (
              <li key={title}><Reveal delay={i * 0.12}>
                <div className="flex items-center gap-4"><span className="grid size-14 place-items-center rounded-full border border-[#d5a85b]/60 text-[#d5a85b]"><Icon className="size-6" /></span><span className="heading text-3xl text-white/25">{i + 1}</span></div>
                <h3 className="mt-5 font-semibold">{title}</h3><p className="mt-1.5 text-sm text-white/65">{text}</p>
              </Reveal></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page grid grid-cols-1 gap-10 pt-24 lg:grid-cols-[1fr_1.3fr]">
        <Reveal><p className="eyebrow mb-2">The difference</p><h2 className="heading text-3xl sm:text-4xl">Why choose CaterPro?</h2>
          <div className="relative mt-8 aspect-[4/3] overflow-hidden rounded-3xl"><SafeImage src={IMG.chef} alt="Chefs preparing food" /></div></Reveal>
        <ul className="divide-y self-center">
          {WHY.map(([Icon, title, text], i) => (
            <li key={title}><Reveal delay={i * 0.06} className="flex gap-4 py-5">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted text-primary"><Icon className="size-5" /></span>
              <div><h3 className="font-semibold">{title}</h3><p className="text-sm text-muted-foreground">{text}</p></div>
            </Reveal></li>
          ))}
        </ul>
      </section>

      <section className="container-page pt-24">
        <Heading eyebrow="Gallery" title="Tables we love to set" />
        <div className="grid grid-cols-1 auto-rows-[13rem] gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {galleryItems.map((item, index) => (
            <Reveal key={`${item.src}-${item.label}`} delay={index * 0.07} className={item.wide ? "lg:col-span-2" : ""}>
              <Link href={item.href ?? "/packages"} aria-label={`View ${item.label}`} className="block h-full">
                <figure className="group relative h-full overflow-hidden rounded-2xl">
                  <SafeImage src={item.src} alt={item.label} className="transition-transform duration-700 group-hover:scale-105" />
                  <figcaption className="absolute bottom-3 left-3 rounded-full bg-black/65 px-3 py-1 text-xs text-white">{item.label}</figcaption>
                </figure>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container-page pt-24">
        <Heading eyebrow="Sample testimonials" title="What hosts could say" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.1}>
              <figure className="flex h-full flex-col rounded-2xl border bg-card p-6">
                <div className="flex gap-0.5 text-gold" aria-label={`${t.rating} out of 5 stars`} role="img">{Array.from({ length: 5 }, (_, s) => <Star key={s} className={s < t.rating ? "size-4 fill-current" : "size-4"} />)}</div>
                <blockquote className="heading my-5 text-lg font-normal">“{t.review}”</blockquote>
                <figcaption className="mt-auto flex items-center gap-3"><Avatar name={t.name.replace("Sample: ", "")} src={t.avatar} /><span><span className="block text-sm font-medium">{t.name}</span><span className="text-xs text-muted-foreground">{t.event}</span></span></figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container-page pt-24">
        <Reveal className="grid grid-cols-1 overflow-hidden rounded-3xl bg-[#145c45] text-white md:grid-cols-2">
          <div className="p-8 sm:p-12">
            <h2 className="heading text-3xl sm:text-4xl">Grow your catering business with CaterPro</h2>
            <p className="mt-4 text-white/80">Publish packages, receive booking requests and track events and revenue from one dashboard.</p>
            <Button asChild variant="gold" size="lg" className="mt-8"><Link href="/contact?subject=partner">Apply to join <ArrowRight /></Link></Button>
          </div>
          <div className="relative min-h-60"><SafeImage src={IMG.wedding} alt="Outdoor wedding reception" /></div>
        </Reveal>
      </section>

      <section className="container-page flex flex-col items-center pt-24 text-center">
        <h2 className="heading text-3xl">Stay at the table</h2>
        <p className="mt-2 mb-6 text-muted-foreground">Join our newsletter for menu ideas and planning advice.</p>
        <Newsletter id="home-newsletter" />
      </section>
    </>
  );
}
