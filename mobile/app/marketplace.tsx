import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { useDebounce } from "@/hooks/useDebounce";
import {
  fetchPublicTemplates,
  forkTemplate,
  type MobileTemplate,
} from "@/api/templates";
import { Colors, Spacing, Radius, Typography } from "@/constants/theme";

const CATEGORIES = [
  "All",
  "e-commerce",
  "social",
  "news",
  "research",
  "finance",
  "general",
];

function StarRating({ value }: { value: number | null }) {
  if (value === null) return <Text style={styles.noRating}>No ratings</Text>;
  const stars = Math.round(value);
  return (
    <View style={styles.stars}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Ionicons
          key={i}
          name={i <= stars ? "star" : "star-outline"}
          size={11}
          color={i <= stars ? "#fbbf24" : Colors.textMuted}
        />
      ))}
      <Text style={styles.ratingNum}>{value.toFixed(1)}</Text>
    </View>
  );
}

function TemplateCard({
  item,
  onFork,
  forking,
  index,
}: {
  item: MobileTemplate;
  onFork: (id: string) => void;
  forking: boolean;
  index: number;
}) {
  const CATEGORY_COLORS: Record<string, string> = {
    "e-commerce": "#3b82f6",
    social: "#a855f7",
    news: "#f59e0b",
    research: "#10b981",
    finance: "#22d3ee",
    general: "#94a3b8",
  };

  return (
    <Animated.View entering={FadeInDown.delay(index * 40).springify()}>
      <View style={styles.card}>
        {/* Header */}
        <View style={styles.cardTop}>
          <View style={styles.cardTitleRow}>
            <Text style={styles.cardName} numberOfLines={1}>
              {item.name}
            </Text>
            <View
              style={[
                styles.categoryBadge,
                {
                  backgroundColor:
                    (CATEGORY_COLORS[item.category] ?? "#94a3b8") + "22",
                },
              ]}
            >
              <Text
                style={[
                  styles.categoryText,
                  {
                    color:
                      CATEGORY_COLORS[item.category] ?? Colors.textMuted,
                  },
                ]}
              >
                {item.category}
              </Text>
            </View>
          </View>
          <StarRating value={item.averageRating} />
        </View>

        {item.description ? (
          <Text style={styles.cardDesc} numberOfLines={2}>
            {item.description}
          </Text>
        ) : null}

        {/* Footer */}
        <View style={styles.cardFooter}>
          <View style={styles.metaTags}>
            <View style={styles.metaTag}>
              <Ionicons name="git-network-outline" size={11} color={Colors.textMuted} />
              <Text style={styles.metaTagText}>{item.nodeCount} nodes</Text>
            </View>
            <View style={styles.metaTag}>
              <Ionicons name="copy-outline" size={11} color={Colors.textMuted} />
              <Text style={styles.metaTagText}>{item.usageCount} uses</Text>
            </View>
          </View>

          <Pressable
            style={[styles.forkBtn, forking && styles.forkBtnDisabled]}
            onPress={() => onFork(item.id)}
            disabled={forking}
          >
            {forking ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Ionicons name="git-branch-outline" size={13} color="#fff" />
                <Text style={styles.forkBtnText}>Use Template</Text>
              </>
            )}
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}

export default function MarketplaceScreen() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const debouncedSearch = useDebounce(search, 400);
  const [forkingId, setForkingId] = useState<string | null>(null);

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["mobile-templates", debouncedSearch, category],
    queryFn: () =>
      fetchPublicTemplates({
        search: debouncedSearch || undefined,
        category: category === "All" ? undefined : category,
        limit: 30,
      }),
    staleTime: 60_000,
  });

  const forkMutation = useMutation({
    mutationFn: forkTemplate,
    onMutate: (id) => setForkingId(id),
    onSettled: () => setForkingId(null),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["workflows"] });
      Alert.alert(
        "Template forked!",
        "The workflow has been added to your drafts. Open the web dashboard to edit and publish it.",
        [{ text: "OK" }],
      );
    },
    onError: (e: Error) => Alert.alert("Fork failed", e.message),
  });

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Template Marketplace</Text>
        <Text style={styles.subtitle}>
          {data?.total ?? 0} community templates
        </Text>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={16} color={Colors.textMuted} />
          <TextInput
            placeholder="Search templates…"
            placeholderTextColor={Colors.textMuted}
            value={search}
            onChangeText={setSearch}
            style={styles.searchInput}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")} hitSlop={8}>
              <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
            </Pressable>
          )}
        </View>
      </View>

      {/* Category pills */}
      <FlatList
        data={CATEGORIES}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(c: string) => c}
        contentContainerStyle={styles.catRow}
        renderItem={({ item: cat }: { item: string }) => {
          const active = cat === category;
          return (
            <Pressable
              style={[styles.catPill, active && styles.catPillActive]}
              onPress={() => setCategory(cat)}
            >
              <Text
                style={[styles.catText, active && styles.catTextActive]}
              >
                {cat}
              </Text>
            </Pressable>
          );
        }}
      />

      {/* Templates list */}
      <FlatList
        data={data?.templates ?? []}
        keyExtractor={(t: MobileTemplate) => t.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={Colors.primary}
          />
        }
        renderItem={({ item, index }: { item: MobileTemplate; index: number }) => (
          <TemplateCard
            item={item}
            index={index}
            onFork={(id) => forkMutation.mutate(id)}
            forking={forkingId === item.id}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons
              name="storefront-outline"
              size={40}
              color={Colors.textMuted}
            />
            <Text style={styles.emptyText}>
              {isLoading ? "Loading templates…" : "No templates found"}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  header: { paddingHorizontal: Spacing.md, paddingTop: Spacing.sm },
  title: { fontSize: 22, fontWeight: "700", color: Colors.text },
  subtitle: {
    fontSize: Typography.micro.fontSize,
    color: Colors.textMuted,
    marginTop: 2,
    marginBottom: Spacing.sm,
  },

  searchRow: { paddingHorizontal: Spacing.md, marginBottom: Spacing.sm },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: Typography.body.fontSize,
    color: Colors.text,
    padding: 0,
  },

  catRow: { paddingHorizontal: Spacing.md, gap: 8, paddingBottom: Spacing.sm },
  catPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  catPillActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  catText: { fontSize: Typography.caption.fontSize, color: Colors.textMuted, fontWeight: "500" },
  catTextActive: { color: "#fff" },

  list: { paddingHorizontal: Spacing.md, paddingBottom: 40, gap: Spacing.sm },

  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardTop: { gap: 4 },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  cardName: {
    flex: 1,
    fontSize: Typography.body.fontSize,
    fontWeight: "700",
    color: Colors.text,
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  categoryText: { fontSize: 10, fontWeight: "600", textTransform: "capitalize" },
  stars: { flexDirection: "row", alignItems: "center", gap: 2, marginTop: 2 },
  ratingNum: { fontSize: 10, color: "#fbbf24", marginLeft: 4 },
  noRating: { fontSize: 10, color: Colors.textMuted, marginTop: 2 },

  cardDesc: {
    fontSize: Typography.caption.fontSize,
    color: Colors.textMuted,
    marginTop: 6,
    lineHeight: 18,
  },

  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  metaTags: { flexDirection: "row", gap: 10 },
  metaTag: { flexDirection: "row", alignItems: "center", gap: 3 },
  metaTagText: { fontSize: 11, color: Colors.textMuted },

  forkBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.md,
  },
  forkBtnDisabled: { opacity: 0.6 },
  forkBtnText: { fontSize: Typography.caption.fontSize, color: "#fff", fontWeight: "600" },

  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    gap: 12,
  },
  emptyText: { fontSize: Typography.body.fontSize, color: Colors.textMuted },
});
