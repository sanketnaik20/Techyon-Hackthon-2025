import { type VariantProps } from "class-variance-authority";
import { ArrowRightIcon, LinkIcon } from "lucide-react";
import { ReactNode } from "react";

// Assuming siteConfig is in your project config
export const siteConfig = {
  getStartedUrl: "/dashboard",
  links: {
    github: "https://github.com/your-repo/url-shortener",
  },
};

// Assuming these are your project's utility and UI component paths
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import Glow from "@/components/ui/glow";

// Inlined Github SVG component to remove dependency
const Github = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 16 16"
    fill="currentColor"
    className={cn("size-4", className)}
    aria-hidden="true"
  >
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
  </svg>
);


interface HeroButtonProps {
  href: string;
  text: string;
  variant?: VariantProps<typeof buttonVariants>["variant"];
  icon?: ReactNode;
  iconRight?: ReactNode;
}

interface HeroProps {
  title?: string;
  description?: string;
  mockup?: ReactNode | false;
  badge?: ReactNode | false;
  buttons?: HeroButtonProps[] | false;
  className?: string;
}

/**
 * A hero section component tailored for a URL shortener application.
 * It features a prominent title, a descriptive subtitle, call-to-action buttons,
 * and a mockup of the URL shortening input form.
 */
export default function UrlShortenerHero({
  title = "Shorten, Share, and Track Your Links",
  description = "A simple, fast, and free URL shortener to transform your long, ugly links into memorable and shareable short URLs. Get started in seconds.",
  mockup = (
    // Mockup of the URL shortener input form
    <div className="flex w-full max-w-lg flex-col items-center justify-center gap-4 rounded-lg bg-background p-4 sm:p-6">
      <div className="flex w-full items-center space-x-2 rounded-lg bg-background p-2 ring-1 ring-inset ring-muted">
        <LinkIcon className="ml-2 size-5 flex-shrink-0 text-muted-foreground" />
        <input
          type="text"
          placeholder="https://enter-your-very-long-url.com/here"
          className="flex h-10 w-full rounded-md border-none bg-transparent px-3 py-2 text-sm text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed"
          disabled // It's a mockup, so disable interaction
        />
        <Button variant="default" size="sm" className="shrink-0" disabled>
          Shorten
          <ArrowRightIcon className="ml-2 size-4" />
        </Button>
      </div>
      <div className="flex w-full items-center space-x-2 rounded-lg bg-background p-2 ring-1 ring-inset ring-muted">
         <span className="ml-2 text-sm font-medium text-foreground">
          yourshort.url/
         </span>
        <input
          type="text"
          placeholder="custom-alias (optional)"
          className="flex h-10 w-full rounded-md border-none bg-transparent px-3 py-2 text-sm text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed"
          disabled // It's a mockup, so disable interaction
        />
      </div>
    </div>
  ),
  badge = (
    <Badge variant="outline" className="animate-appear">
      <a href={siteConfig.links.github} className="flex items-center gap-1">
        Free and Open Source on GitHub!
        <ArrowRightIcon className="size-3" />
      </a>
    </Badge>
  ),
  buttons = [
    {
      href: siteConfig.getStartedUrl,
      text: "Get Started for Free",
      variant: "default",
      iconRight: <ArrowRightIcon className="ml-2 size-4" />,
    },
    {
      href: siteConfig.links.github,
      text: "Star on GitHub",
      variant: "glow",
      icon: <Github className="mr-2" />,
    },
  ],
  className,
}: HeroProps) {
  return (
    <section
    className={cn(
      "relative fade-bottom overflow-hidden pb-0 sm:pb-0 md:pb-0",
      className,
    )}
    >
    <Glow variant="above" />
      <div className="max-w-container mx-auto flex flex-col gap-12 pt-16 sm:gap-24">
        <div className="flex flex-col items-center gap-6 text-center sm:gap-12">
          {badge !== false && badge}
          <h1 className="animate-appear from-foreground to-foreground dark:to-muted-foreground relative z-10 inline-block bg-linear-to-r bg-clip-text text-4xl font-semibold leading-tight text-balance text-transparent drop-shadow-2xl sm:text-6xl sm:leading-tight md:text-7xl md:leading-tight">
            {title}
          </h1>
          <p className="text-md animate-appear text-muted-foreground relative z-10 max-w-[740px] font-medium text-balance opacity-0 delay-100 sm:text-xl">
            {description}
          </p>
          {buttons !== false && buttons.length > 0 && (
            <div className="animate-appear relative z-10 flex flex-wrap justify-center gap-4 opacity-0 delay-300">
              {buttons.map((button, index) => (
                <Button
                  key={index}
                  variant={button.variant || "default"}
                  size="lg"
                  asChild
                >
                  <a href={button.href}>
                    {button.icon}
                    {button.text}
                    {button.iconRight}
                  </a>
                </Button>
              ))}
            </div>
          )}
          {mockup !== false && (
            <div className="relative w-full pt-12">
              <div
                className="animate-appear mx-auto w-full max-w-3xl rounded-xl border bg-background/80 p-2 opacity-0 delay-700 backdrop-blur-sm"
              >
                  <div className="rounded-lg border bg-background/90">
                     {mockup}
                  </div>
              </div>

              {/* Glow effect replacement */}
              <div className="animate-appear-zoom absolute inset-x-0 top-1/2 -z-10 h-1/2 w-full bg-primary/10 opacity-0 blur-3xl delay-1000" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

