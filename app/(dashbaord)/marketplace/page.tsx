"use client";

import {
  forkTemplate,
  getPublicTemplates,
  searchTemplates,
} from "@/actions/templates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CopyIcon,
  GitForkIcon,
  Loader2Icon,
  SearchIcon,
  ShoppingBagIcon,
  StarIcon,
} from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

const CATEGORIES = [
  "all",
  "e-commerce",
  "real-estate",
  "jobs",
  "news",
  "social",
  "finance",
  "general",
];

type Template = Awaited<ReturnType<typeof getPublicTemplates>>[number];

function TemplateCard({
  template,
  onFork,
  isForkPending,
}: {
  template: Template;
  onFork: (id: string) => void;
  isForkPending: boolean;
}) {
  return (
    <Card className="hover:border-primary/50 transition-colors">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base leading-snug">
            {template.name}
          </CardTitle>
          <Badge variant="outline" className="text-xs flex-shrink-0 capitalize">
            {template.category}
          </Badge>
        </div>
        <CardDescription className="text-xs line-clamp-2 mt-1">
          {template.description || "No description"}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="flex items-center justify-between text-xs text-muted-foreground mb-3">
          <span className="flex items-center gap-1">
            <GitForkIcon className="w-3 h-3" />
            {template.forkCount} forks
          </span>
          <span className="flex items-center gap-1">
            <StarIcon className="w-3 h-3" />
            {template._count.ratings} ratings
          </span>
          <span>
            {formatDistanceToNow(new Date(template.createdAt), {
              addSuffix: true,
            })}
          </span>
        </div>
        <Button
          className="w-full gap-2"
          size="sm"
          onClick={() => onFork(template.id)}
          disabled={isForkPending}
        >
          {isForkPending ? (
            <Loader2Icon className="w-3 h-3 animate-spin" />
          ) : (
            <CopyIcon className="w-3 h-3" />
          )}
          Use Template
        </Button>
      </CardContent>
    </Card>
  );
}

export default function MarketplacePage() {
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [forkingId, setForkingId] = useState<string | null>(null);
  const qc = useQueryClient();
  const router = useRouter();

  const templatesQuery = useQuery({
    queryKey: ["templates", category, searchQuery],
    queryFn: () =>
      searchQuery
        ? searchTemplates(searchQuery, category)
        : getPublicTemplates(category),
  });

  const forkMutation = useMutation({
    mutationFn: forkTemplate,
    onMutate: (id) => setForkingId(id),
    onSuccess: ({ workflowId }) => {
      toast.success("Template forked! Opening editor...", { id: "fork" });
      qc.invalidateQueries({ queryKey: ["templates"] });
      setForkingId(null);
      router.push(`/workflow/editor/${workflowId}`);
    },
    onError: (e: Error) => {
      toast.error(e.message ?? "Fork failed", { id: "fork" });
      setForkingId(null);
    },
  });

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearchQuery(search);
  }

  const templates = templatesQuery.data ?? [];

  return (
    <div className="flex flex-1 flex-col h-full space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <ShoppingBagIcon className="w-7 h-7" />
          Marketplace
        </h1>
        <p className="text-muted-foreground">
          Browse and fork community workflow templates
        </p>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2 max-w-md">
        <Input
          placeholder="Search templates..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9"
        />
        <Button type="submit" size="sm" variant="secondary" className="gap-1">
          <SearchIcon className="w-4 h-4" />
          Search
        </Button>
      </form>

      <div className="flex gap-2 flex-wrap">
        {CATEGORIES.map((cat) => (
          <Button
            key={cat}
            variant={category === cat ? "default" : "outline"}
            size="sm"
            className="capitalize text-xs"
            onClick={() => setCategory(cat)}
          >
            {cat}
          </Button>
        ))}
      </div>

      {templatesQuery.isLoading && (
        <div className="flex items-center gap-2 text-muted-foreground py-8">
          <Loader2Icon className="animate-spin w-4 h-4" />
          Loading templates...
        </div>
      )}

      {!templatesQuery.isLoading && templates.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <ShoppingBagIcon className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No templates found.</p>
          <p className="text-sm mt-1">
            Be the first to publish a template from your workflows!
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {templates.map((template) => (
          <TemplateCard
            key={template.id}
            template={template}
            onFork={(id) => {
              toast.loading("Forking template...", { id: "fork" });
              forkMutation.mutate(id);
            }}
            isForkPending={forkingId === template.id && forkMutation.isPending}
          />
        ))}
      </div>
    </div>
  );
}
