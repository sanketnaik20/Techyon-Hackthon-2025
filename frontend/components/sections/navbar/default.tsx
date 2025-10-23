import { type VariantProps } from "class-variance-authority";
import { Menu, Link } from "lucide-react";
import { ReactNode, useState } from "react";

import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

// Assuming a siteConfig for the URL shortener app
export const siteConfig = {
  url: "/",
  links: {
    github: "https://github.com/your-repo/url-shortener",
    login: "/login",
    signup: "/signup",
  },
  mainNav: [
    { text: "Features", href: "#features" },
    { text: "Pricing", href: "#pricing" },
    { text: "Analytics", href: "#analytics" },
  ],
};

interface NavbarLink {
  text: string;
  href: string;
}

interface NavbarActionProps {
  text: string;
  href: string;
  variant?: VariantProps<typeof buttonVariants>["variant"];
  isButton?: boolean;
}

interface NavbarProps {
  logo?: ReactNode;
  name?: string;
  homeUrl?: string;
  links?: NavbarLink[];
  actions?: NavbarActionProps[];
  className?: string;
}

// Reusable Navbar layout components
const NavbarComponent = ({ children, className }: { children: ReactNode, className?: string }) => (
  <nav className={cn("flex items-center justify-between h-16", className)}>{children}</nav>
);
const NavbarLeft = ({ children, className }: { children: ReactNode, className?: string }) => (
  <div className={cn("flex items-center gap-6", className)}>{children}</div>
);
const NavbarRight = ({ children, className }: { children: ReactNode, className?: string }) => (
  <div className={cn("flex items-center gap-4", className)}>{children}</div>
);


export default function Navbar({
  logo = <Link className="size-6" />,
  name = "Shorty",
  homeUrl = siteConfig.url,
  links = siteConfig.mainNav,
  actions = [
    { text: "Log in", href: siteConfig.links.login, isButton: false },
    {
      text: "Sign Up Free",
      href: siteConfig.links.signup,
      isButton: true,
      variant: "default",
    },
      {
      text: "Contact Us",
      href: siteConfig.links.signup,
      isButton: true,
      variant: "glow",
    },
  ],
  className,
}: NavbarProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className={cn("sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60", className)}>
      <div className="max-w-container relative mx-auto px-4">
        <NavbarComponent>
          <NavbarLeft>
            <a
              href={homeUrl}
              className="flex items-center gap-2 text-xl font-bold"
            >
              {logo}
              {name}
            </a>
            <div className="hidden md:flex md:gap-4">
               {links.map((link, index) => (
                  <a
                    key={index}
                    href={link.href}
                    className={cn(buttonVariants({ variant: "ghost" }), "text-muted-foreground")}
                  >
                    {link.text}
                  </a>
                ))}
            </div>
          </NavbarLeft>
          <NavbarRight>
            <div className="hidden md:flex md:items-center md:gap-4">
                {actions.map((action, index) =>
                  action.isButton ? (
                    <Button
                      key={index}
                      variant={action.variant || "default"}
                      asChild
                    >
                      <a href={action.href}>{action.text}</a>
                    </Button>
                  ) : (
                    <a
                      key={index}
                      href={action.href}
                      className={cn(buttonVariants({ variant: "ghost" }), "text-muted-foreground")}
                    >
                      {action.text}
                    </a>
                  ),
                )}
            </div>
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0 md:hidden"
                >
                  <Menu className="size-5" />
                  <span className="sr-only">Toggle navigation menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="right">
                <nav className="grid gap-6 text-lg font-medium">
                  <a
                    href={homeUrl}
                    className="flex items-center gap-2 text-xl font-bold"
                     onClick={() => setIsMobileMenuOpen(false)}
                  >
                    {logo}
                    <span>{name}</span>
                  </a>
                  {[...links, ...actions.filter(a => !a.isButton)].map((link, index) => (
                    <a
                      key={index}
                      href={link.href}
                      className="text-muted-foreground hover:text-foreground"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {link.text}
                    </a>
                  ))}
                   {actions.filter(a => a.isButton).map((action, index) => (
                      <Button key={index} asChild>
                          <a href={action.href} onClick={() => setIsMobileMenuOpen(false)}>
                              {action.text}
                          </a>
                      </Button>
                   ))}
                </nav>
              </SheetContent>
            </Sheet>
          </NavbarRight>
        </NavbarComponent>
      </div>
    </header>
  );
}
