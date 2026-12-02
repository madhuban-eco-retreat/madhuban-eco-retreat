"use client";

import { useEffect } from "react";
import { trackOnce } from "@/lib/analytics";

/** Fires GA4 `purchase` once per booking per browser session. No personal data. */
export default function TrackPurchase({ transactionId, value, itemId, itemName }) {
  useEffect(() => {
    trackOnce(transactionId, "purchase", {
      transaction_id: transactionId,
      value,
      currency: "INR",
      items: [{ item_id: itemId, item_name: itemName }],
    });
  }, [transactionId, value, itemId, itemName]);
  return null;
}
