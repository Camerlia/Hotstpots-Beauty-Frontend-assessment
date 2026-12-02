import { Suspense } from "react";
import Catalog from "@/components/catalog";

export default function ServicesPage() {
  return (
    <>
      <h1 className="mb-6 font-display text-3xl font-bold">Services</h1>
      <Suspense fallback={<p role="status" className="text-muted">Loading services...</p>}>
        <Catalog />
      </Suspense>
    </>
  );
}
