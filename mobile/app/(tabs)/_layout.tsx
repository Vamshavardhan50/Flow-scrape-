import { Tabs } from "expo-router";
import { useAuth } from "@clerk/clerk-expo";
import { Redirect } from "expo-router";
import { StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Colors } from "@/constants/theme";
import apiClient from "@/api/client";

type IoniconsName = React.ComponentProps<typeof Ionicons>["name"];

interface TabConfig {
  name: string;
  title: string;
  icon: IoniconsName;
  activeIcon: IoniconsName;
}

const TABS: TabConfig[] = [
  { name: "index",         title: "Home",          icon: "home-outline",           activeIcon: "home"           },
  { name: "workflows",     title: "Workflows",     icon: "git-branch-outline",     activeIcon: "git-branch"     },
  { name: "analytics",     title: "Analytics",     icon: "bar-chart-outline",      activeIcon: "bar-chart"      },
  { name: "notifications", title: "Alerts",        icon: "notifications-outline",  activeIcon: "notifications"  },
  { name: "settings",      title: "Settings",      icon: "settings-outline",       activeIcon: "settings"       },
];

function useUnreadCount() {
  return useQuery({
    queryKey: ["mobile-notifications-unread-count"],
    queryFn: async () => {
      const res = await apiClient.get<{ notifications: { read: boolean }[] }>(
        "/api/mobile/notifications",
        { params: { unreadOnly: true, limit: 99 } },
      );
      return res.data.notifications.length;
    },
    refetchInterval: 30_000,
    staleTime: 20_000,
  });
}

export default function TabLayout() {
  const { isSignedIn } = useAuth();
  const { data: unreadCount } = useUnreadCount();

  if (!isSignedIn) return <Redirect href="/(auth)/sign-in" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
          marginBottom: 4,
        },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarBadge:
              tab.name === "notifications" && unreadCount && unreadCount > 0
                ? unreadCount > 99 ? "99+" : unreadCount
                : undefined,
            tabBarBadgeStyle: styles.badge,
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons
                name={focused ? tab.activeIcon : tab.icon}
                size={size}
                color={color}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.bgCard,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 6,
    height: 62,
  },
  badge: {
    backgroundColor: "#ef4444",
    fontSize: 9,
    fontWeight: "700",
    minWidth: 16,
    height: 16,
  },
});
