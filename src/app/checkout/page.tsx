import { CheckoutClient } from "@/components/checkout/CheckoutClient";

export const metadata = {
  title: "Checkout",
  description: "Complete your LANEEN hardware order in NGN.",
};

export default function CheckoutPage() {
  return <CheckoutClient />;
}
