import { Suspense } from "react";
import { getNotifications } from "@/actions/notifications";
import NotificationsClient from "./_components/NotificationsClient";
import { Skeleton } from "@/components/ui/skeleton";
import NotificationPreferencesCard from "./_components/NotificationPreferencesCard";

async function NotificationsPageContent() {
  const notifications = await getNotifications();
  return <NotificationsClient initialNotifications={notifications} />;
}

export default function NotificationsPage() {
  return (
    <div className="flex flex-1 flex-col h-full gap-6">
      <div className="flex flex-col">
        <h1 className="text-3xl font-bold">Notifications</h1>
        <p className="text-muted-foreground">
          Workflow alerts and system messages
        </p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2">
          <Suspense fallback={<Skeleton className="h-64 w-full" />}>
            <NotificationsPageContent />
          </Suspense>
        </div>
        <div>
          <NotificationPreferencesCard />
        </div>
      </div>
    </div>
  );
}
