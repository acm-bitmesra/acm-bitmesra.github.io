import { getAuthorizedMember } from "@/lib/auth/session";
import { getAdminProctoringGallery } from "@/db/queries/cyber-warrior";
import { CyberWarriorNav, CyberWarriorTabs } from "@/components/admin/cyber-warrior/cyber-warrior-nav";
import { ProctoringGallery } from "@/components/admin/cyber-warrior/proctoring-gallery";
import { Lock } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CyberWarriorProctoringPage() {
  const context = await getAuthorizedMember();
  if (!context) {
    return (
      <div className="rounded-xl border border-red-900/60 bg-red-950/20 p-8 text-center space-y-3 font-mono">
        <Lock className="h-8 w-8 text-red-500 mx-auto" />
        <h2 className="text-lg font-bold text-white">Administrator Access Required</h2>
      </div>
    );
  }

  const { snapshots, events } = await getAdminProctoringGallery();

  return (
    <div className="space-y-6">
      <CyberWarriorNav />
      <CyberWarriorTabs />
      <ProctoringGallery initialSnapshots={snapshots} initialEvents={events} />
    </div>
  );
}

