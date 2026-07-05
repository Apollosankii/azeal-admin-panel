import { cn } from "@/lib/utils";

const AZEAL_ICON = "/azeal-icon.png";

export function AdminBrandMark({
  size = 32,
  className,
  rounded = "lg",
}: {
  size?: number;
  className?: string;
  rounded?: "lg" | "xl" | "2xl" | "full" | "none";
}) {
  const roundedClass =
    rounded === "none"
      ? ""
      : rounded === "full"
        ? "rounded-full"
        : rounded === "2xl"
          ? "rounded-2xl"
          : rounded === "xl"
            ? "rounded-xl"
            : "rounded-lg";

  return (
    <img
      src={AZEAL_ICON}
      alt="AZeal"
      width={size}
      height={size}
      className={cn("object-contain shrink-0", roundedClass, className)}
      draggable={false}
    />
  );
}
