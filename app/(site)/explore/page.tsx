import type { Metadata } from "next";
import ExploreClient from "@/components/map/ExploreClient";

export const metadata: Metadata = { title: "Find shops" };

export default function ExplorePage() {
  return <ExploreClient />;
}
