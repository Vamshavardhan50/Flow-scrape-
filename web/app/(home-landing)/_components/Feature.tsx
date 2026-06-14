import { cn } from "@/lib/utils";
import {
  BrainIcon,
  CodeIcon,
  DatabaseIcon,
  Edit3Icon,
  EyeIcon,
  FileJson2Icon,
  GlobeIcon,
  Link2Icon,
  MouseIcon,
  MousePointerClick,
  SendIcon,
  TextIcon,
} from "lucide-react";

export function FeaturesSection() {
  const features = [
    {
      title: "Launch browser",
      description:
        "Initiates a browser instance to begin the web scraping process, enabling interaction with web pages.",
      icon: <GlobeIcon className="h-5 w-5 stroke-primary" />,
      hoverChipClassName:
        "group-hover/feature:border-border group-hover/feature:text-foreground",
    },
    {
      title: "Page to HTML",
      description:
        "Extracts the complete HTML content of the current page for detailed analysis and processing.",
      icon: <CodeIcon className="h-5 w-5 stroke-primary" />,
      hoverChipClassName:
        "group-hover/feature:border-border group-hover/feature:text-foreground",
    },
    {
      title: "Extract text from element",
      description:
        "Retrieves the text content from a specified HTML element using a given CSS selector.",
      icon: <TextIcon className="h-5 w-5 stroke-primary" />,
      hoverChipClassName:
        "group-hover/feature:border-border group-hover/feature:text-foreground",
    },
    {
      title: "Fill input",
      description:
        "Automatically fills a specified input field with a desired value, emulating user input.",
      icon: <Edit3Icon className="h-5 w-5 stroke-primary" />,
      hoverChipClassName:
        "group-hover/feature:border-border group-hover/feature:text-foreground",
    },
    {
      title: "Click Element",
      description:
        "Simulates a click action on a specified HTML element, triggering any associated events or navigation.",
      icon: <MousePointerClick className="h-5 w-5 stroke-primary" />,
      hoverChipClassName:
        "group-hover/feature:border-border group-hover/feature:text-foreground",
    },
    {
      title: "Scroll to element",
      description:
        "Scrolls to a specified element on the page, emulating user behavior for dynamic content loading.",
      icon: <MouseIcon className="h-5 w-5 stroke-primary" />,
      hoverChipClassName:
        "group-hover/feature:border-border group-hover/feature:text-foreground",
    },
    {
      title: "Wait for element",
      description:
        "Pauses the workflow until a specified element becomes visible or hidden on the page.",
      icon: <EyeIcon className="h-5 w-5 stroke-primary" />,
      hoverChipClassName:
        "group-hover/feature:border-border group-hover/feature:text-foreground",
    },
    {
      title: "Deliver via webhook",
      description:
        "Sends the scraped data to an external API endpoint through a POST request for further processing or storage.",
      icon: <SendIcon className="h-5 w-5 stroke-primary" />,
      hoverChipClassName:
        "group-hover/feature:border-border group-hover/feature:text-foreground",
    },
    {
      title: "Extract data via AI",
      description:
        "Uses AI to parse HTML content and extract structured data based on a custom prompt, returning JSON output.",
      icon: <BrainIcon className="h-5 w-5 stroke-primary" />,
      hoverChipClassName:
        "group-hover/feature:border-border group-hover/feature:text-foreground",
    },
    {
      title: "Read JSON",
      description:
        "Reads and retrieves a specific key or property from a JSON object for use in workflows.",
      icon: <FileJson2Icon className="h-5 w-5 stroke-primary" />,
      hoverChipClassName:
        "group-hover/feature:border-border group-hover/feature:text-foreground",
    },
    {
      title: "Build JSON",
      description:
        "Adds or updates data within an existing JSON object or creates a new one with the specified properties.",
      icon: <DatabaseIcon className="h-5 w-5 stroke-primary" />,
      hoverChipClassName:
        "group-hover/feature:border-border group-hover/feature:text-foreground",
    },
    {
      title: "Navigate to URL",
      description:
        "Navigates to a specified URL, loading the desired web page for scraping or interaction.",
      icon: <Link2Icon className="h-5 w-5 stroke-primary" />,
      hoverChipClassName:
        "group-hover/feature:border-border group-hover/feature:text-foreground",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4 relative z-10 py-10 max-w-7xl mx-auto">
      {features.map((feature) => (
        <Feature
          key={feature.title}
          {...feature}
          hoverChipClassName={feature.hoverChipClassName as string}
        />
      ))}
    </div>
  );
}

const Feature = ({
  title,
  description,
  icon,
  hoverChipClassName,
}: {
  title: string;
  description: string;
  icon: React.ReactNode;
  hoverChipClassName?: string;
}) => {
  return (
    <div className="group/feature animate-fade-up relative overflow-hidden rounded-2xl border border-border bg-gradient-to-b from-background to-muted/10 p-6 shadow-[0_12px_28px_rgba(120,94,70,0.1)] transition hover:-translate-y-1 hover:border-border hover:shadow-[0_16px_36px_rgba(120,94,70,0.13)]">
      <div className="absolute -right-20 -top-24 h-40 w-40 rounded-full bg-muted/30/65 blur-2xl opacity-0 transition group-hover/feature:opacity-100" />
      <div className="relative z-10 flex items-center gap-3">
        <div
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-full border border-border bg-muted/30 text-foreground transition",
            hoverChipClassName,
          )}
        >
          {icon}
        </div>
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
      </div>
      <p className="mt-4 text-sm text-foreground">{description}</p>
    </div>
  );
};
