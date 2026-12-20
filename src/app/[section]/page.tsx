import Workspace from "@/lib/workspace";
import { notFound } from "next/navigation";
const sections = [
  "dashboard",
  "planner",
  "foods",
  "recipes",
  "groceries",
  "restaurants",
  "leftovers",
  "pantry",
  "insights",
  "settings",
];
export default async function Page({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!sections.includes(section)) notFound();
  return <Workspace section={section} />;
}
