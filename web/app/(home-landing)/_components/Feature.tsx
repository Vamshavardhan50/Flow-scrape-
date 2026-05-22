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
      icon: <GlobeIcon className="h-5 w-5 stroke-emerald-300" />,
      hoverChipClassName:
        "group-hover/feature:border-emerald-300/60 group-hover/feature:text-emerald-200",
    },
    {
      title: "Page to HTML",
      description:
        "Extracts the complete HTML content of the current page for detailed analysis and processing.",
      icon: <CodeIcon className="h-5 w-5 stroke-sky-300" />,
      hoverChipClassName:
        "group-hover/feature:border-sky-300/60 group-hover/feature:text-sky-200",
    },
    {
      title: "Extract text from element",
      description:
        "Retrieves the text content from a specified HTML element using a given CSS selector.",
      icon: <TextIcon className="h-5 w-5 stroke-sky-300" />,
      hoverChipClassName:
        "group-hover/feature:border-sky-300/60 group-hover/feature:text-sky-200",
    },
    {
      title: "Fill input",
      description:
        "Automatically fills a specified input field with a desired value, emulating user input.",
      icon: <Edit3Icon className="h-5 w-5 stroke-amber-300" />,
      hoverChipClassName:
        "group-hover/feature:border-amber-300/60 group-hover/feature:text-amber-200",
    },
    {
      title: "Click Element",
      description:
        "Simulates a click action on a specified HTML element, triggering any associated events or navigation.",
      icon: <MousePointerClick className="h-5 w-5 stroke-amber-300" />,
      hoverChipClassName:
        "group-hover/feature:border-amber-300/60 group-hover/feature:text-amber-200",
    },
    {
      title: "Scroll to element",
      description:
        "Scrolls to a specified element on the page, emulating user behavior for dynamic content loading.",
      icon: <MouseIcon className="h-5 w-5 stroke-amber-300" />,
      hoverChipClassName:
        "group-hover/feature:border-amber-300/60 group-hover/feature:text-amber-200",
    },
    {
      title: "Wait for element",
      description:
        "Pauses the workflow until a specified element becomes visible or hidden on the page.",
      icon: <EyeIcon className="h-5 w-5 stroke-emerald-300" />,
      hoverChipClassName:
        "group-hover/feature:border-emerald-300/60 group-hover/feature:text-emerald-200",
    },
    {
      title: "Deliver via webhook",
      description:
        "Sends the scraped data to an external API endpoint through a POST request for further processing or storage.",
      icon: <SendIcon className="h-5 w-5 stroke-sky-300" />,
      hoverChipClassName:
        "group-hover/feature:border-sky-300/60 group-hover/feature:text-sky-200",
    },
    {
      title: "Extract data via AI",
      description:
        "Uses AI to parse HTML content and extract structured data based on a custom prompt, returning JSON output.",
      icon: <BrainIcon className="h-5 w-5 stroke-emerald-300" />,
      hoverChipClassName:
        "group-hover/feature:border-emerald-300/60 group-hover/feature:text-emerald-200",
    },
    {
      title: "Read JSON",
      description:
        "Reads and retrieves a specific key or property from a JSON object for use in workflows.",
      icon: <FileJson2Icon className="h-5 w-5 stroke-amber-300" />,
      hoverChipClassName:
        "group-hover/feature:border-amber-300/60 group-hover/feature:text-amber-200",
    },
    {
      title: "Build JSON",
      description:
        "Adds or updates data within an existing JSON object or creates a new one with the specified properties.",
      icon: <DatabaseIcon className="h-5 w-5 stroke-amber-300" />,
      hoverChipClassName:
        "group-hover/feature:border-amber-300/60 group-hover/feature:text-amber-200",
    },
    {
      title: "Navigate to URL",
      description:
        "Navigates to a specified URL, loading the desired web page for scraping or interaction.",
      icon: <Link2Icon className="h-5 w-5 stroke-sky-300" />,
      hoverChipClassName:
        "group-hover/feature:border-sky-300/60 group-hover/feature:text-sky-200",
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
    <div className="group/feature relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-slate-900/70 to-slate-950/80 p-6 transition hover:border-emerald-300/40">
      <div className="absolute -right-20 -top-24 h-40 w-40 rounded-full bg-emerald-400/10 blur-2xl opacity-0 transition group-hover/feature:opacity-100" />
      <div className="relative z-10 flex items-center gap-3">
        <div
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-200 transition",
            hoverChipClassName,
          )}
        >
          {icon}
        </div>
        <h3 className="text-base font-semibold text-white">{title}</h3>
      </div>
      <p className="mt-4 text-sm text-slate-300">{description}</p>
    </div>
  );
};
