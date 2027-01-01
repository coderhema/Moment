import { PhotoExplorer } from "@/components/moment/photo-explorer";

export default function GalleryPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-(--page-max) flex-col gap-6 bg-page px-4 py-6 sm:px-8">
      <PhotoExplorer />
    </main>
  );
}
