import { ReactNode } from "react";

// A simple Section component placeholder
const Section = ({ children, className }: { children: ReactNode, className?: string }) => (
  <section className={`py-12 md:py-20 ${className}`}>{children}</section>
);

// A simple Logo placeholder component to display company names
const Logo = ({ name }: { name: string }) => (
  <div className="flex items-center justify-center p-4 text-gray-500 dark:text-gray-400 grayscale hover:grayscale-0 transition-all">
      <span className="text-2xl font-semibold">{name}</span>
  </div>
);

interface CompanyLogosProps {
  title?: string;
  logos?: ReactNode[] | false;
  className?: string;
}

export default function CompanyLogos({
  title = "Trusted by teams at the world's leading companies",
  logos = [
    <Logo key="google" name="Google" />,
    <Logo key="microsoft" name="Microsoft" />,
    <Logo key="amazon" name="Amazon" />,
    <Logo key="meta" name="Meta" />,
    <Logo key="netflix" name="Netflix" />,
    <Logo key="apple" name="Apple" />,
  ],
  className,
}: CompanyLogosProps) {
  return (
    <Section className={className}>
      <div className="max-w-container mx-auto flex flex-col items-center gap-8 text-center">
        <div className="flex flex-col items-center gap-6">
          <h2 className="text-md text-muted-foreground font-semibold sm:text-xl">{title}</h2>
        </div>
        {logos !== false && logos.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4 md:gap-x-12">
            {logos}
          </div>
        )}
      </div>
    </Section>
  );
}
