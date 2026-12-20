import { ResourceEditor } from "@/features/admin/components/ResourceEditor";

export default async function Page({ params }: PageProps<"/admin/resources/[id]">) {
  return <ResourceEditor id={(await params).id} />;
}
