import type { Metadata } from "next";
import { getAuthorizedMember } from "@/lib/auth/session";
import { getAllChapterGalleryItems } from "@/db/queries/gallery";
import { GalleryManager } from "@/components/admin/gallery-manager";

export const metadata: Metadata = {
  title: "Gallery Curation | ACM BIT Mesra Command Center",
};

export const dynamic = "force-dynamic";

export default async function AdminGalleryPage() {
  const context = await getAuthorizedMember();
  if (!context) return null;

  const items = await getAllChapterGalleryItems();

  return <GalleryManager initialItems={items} />;
}
