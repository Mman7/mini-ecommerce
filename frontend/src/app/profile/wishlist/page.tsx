import { Suspense } from "react";
import WishlistContent from "./WishlistContent";

export default function WishlistPage() {
  return (
    <Suspense
      fallback={
        <main className="padding-inline min-h-dvh py-24">
          <p className="text-text-muted animate-pulse text-sm">
            Loading your wishlist...
          </p>
        </main>
      }
    >
      <WishlistContent />
    </Suspense>
  );
}
