import { Suspense } from "react";
import OrderSuccessContent from "./OrderSuccessContent";

export default function OrderSuccessPage() {
  return (
    <Suspense
      fallback={
        <main className="padding-inline flex min-h-dvh items-center justify-center">
          <p className="text-text-muted animate-pulse text-sm">
            Preparing your order confirmation...
          </p>
        </main>
      }
    >
      <OrderSuccessContent />
    </Suspense>
  );
}
