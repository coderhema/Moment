import { Suspense } from "react";
import { PhotoExplorer } from "@/components/moment/photo-explorer";
export default function GalleryPage() { return <Suspense fallback={<p>Opening the gallery…</p>}><PhotoExplorer /></Suspense>; }
