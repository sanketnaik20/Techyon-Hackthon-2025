import { ReactNode } from "react";

// Assuming these UI components exist in your project as per the example
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

// A simple Section component placeholder if you don't have one
const Section = ({ children, className }: { children: ReactNode, className?: string }) => (
  <section className={className}>{children}</section>
);


interface FAQItemProps {
  question: string;
  answer: ReactNode;
  value?: string;
}

interface FAQProps {
  title?: string;
  items?: FAQItemProps[] | false;
  className?: string;
}

export default function FAQ({
  title = "Frequently Asked Questions",
  items = [
    {
      question: "How does this URL shortener work?",
      answer: (
        <>
          <p className="text-muted-foreground mb-4 max-w-[640px] text-balance">
            It's simple! You paste a long URL into our input box, and we generate a unique, shorter link for you. When someone clicks the short link, they are instantly redirected to the original long URL. We store the mapping between the short and long URLs in our database.
          </p>
        </>
      ),
    },
    {
      question: "Is using this service free?",
      answer: (
        <>
          <p className="text-muted-foreground mb-4 max-w-[600px]">
            Yes, the core functionality of shortening links is completely free. We also offer premium plans that include features like custom domains, advanced analytics, and password-protected links. You can learn more on our{" "}
            <a href="/pricing" className="text-foreground underline">
              pricing page
            </a>.
          </p>
        </>
      ),
    },
    {
      question: "Can I create a custom alias for my short link?",
      answer: (
        <>
          <p className="text-muted-foreground mb-4 max-w-[580px]">
            Absolutely! Our service allows you to specify a custom alias (e.g., `yourshort.url/my-brand`) to make your links more memorable and recognizable, as long as the alias is not already taken. This feature is available to all registered users.
          </p>
        </>
      ),
    },
    {
      question: 'How is my privacy and data handled?',
      answer: (
        <>
          <p className="text-muted-foreground mb-4 max-w-[580px]">
            We take your privacy seriously. We do not sell your data. We collect anonymous click data (like click counts and referrer information) to provide our analytics feature. For more detailed information, please review our{" "}
            <a href="/privacy-policy" className="text-foreground underline">
              Privacy Policy
            </a>.
          </p>
        </>
      ),
    },
    {
      question: "How long will my shortened links remain active?",
      answer: (
        <p className="text-muted-foreground mb-4 max-w-[580px]">
          Your links will remain active indefinitely, as long as they do not link to malicious, illegal, or spammy content that violates our terms of service. We reserve the right to remove any link that is reported and confirmed to be harmful.
        </p>
      ),
    },
    {
      question: "What kind of analytics can I see for my links?",
      answer: (
        <>
          <p className="text-muted-foreground mb-4 max-w-[580px]">
            For every short link you create, you can track the total number of clicks. If you sign up for an account, you can access more detailed analytics, including referral sources (where the clicks came from) and geographic data of your audience.
          </p>
        </>
      ),
    },
  ],
  className,
}: FAQProps) {
  return (
    <Section className={className}>
      <div className="max-w-container mx-auto flex flex-col items-center gap-8 py-12 md:py-20">
        <h2 className="text-center text-3xl font-semibold sm:text-5xl">
          {title}
        </h2>
        {items !== false && items.length > 0 && (
          <Accordion type="single" collapsible className="w-full max-w-[800px]">
            {items.map((item, index) => (
              <AccordionItem
                key={index}
                value={item.value || `item-${index + 1}`}
              >
                <AccordionTrigger className="text-left">{item.question}</AccordionTrigger>
                <AccordionContent>{item.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </div>
    </Section>
  );
}

