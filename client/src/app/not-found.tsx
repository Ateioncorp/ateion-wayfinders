import Link from "next/link";
import { StateMessage } from "@/components/shared/StateMessage";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <StateMessage
      title="We couldn't find that page"
      description="It may have moved, or the link may be wrong."
      action={
        <Link href="/" className={buttonVariants()}>
          Back to home
        </Link>
      }
    />
  );
}
