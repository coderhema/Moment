import { Suspense } from "react";
import { PhotographerDashboard } from "@/components/moment/photographer-dashboard";

export default function Home() {
  return <Suspense><PhotographerDashboard /></Suspense>;
}
