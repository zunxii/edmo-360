import Loading from "@/app/loading";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PlannerPage } from "../../workspace";

async function Campaign({ params }: PageProps<"/campaigns/[id]">) {
  const { id } = await params;
  if (id !== "new" && !z.uuid().safeParse(id).success) notFound();
  return <PlannerPage id={id} />;
}
export default function Page(props: PageProps<"/campaigns/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Campaign {...props} />
    </Suspense>
  );
}
