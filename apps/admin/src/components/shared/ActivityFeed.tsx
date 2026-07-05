import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { surfaceRowHover, textDescriptionXs, textHeading } from "@/lib/contrast-classes";
import { Car, CreditCard, Headphones, MapPin } from "lucide-react";

const typeIcons = {
  ride: MapPin,
  driver: Car,
  payment: CreditCard,
  support: Headphones,
} as const;

export function ActivityFeed({
  items,
  className,
}: {
  items: Array<{ id: string; type: string; text: string; time: string }>;
  className?: string;
}) {
  return (
    <ScrollArea className={cn("h-[320px]", className)}>
      <div className="space-y-0.5 pr-4">
        {items.map((item) => {
          const Icon =
            typeIcons[item.type as keyof typeof typeIcons] ?? MapPin;
          return (
            <div
              key={item.id}
              className={cn("flex gap-3 rounded-md p-3", surfaceRowHover)}
            >
              <div className="mt-0.5 h-fit rounded-md bg-[var(--color-surface-container-low)] p-2 dark:bg-[var(--color-surface-container-high)]">
                <Icon className={cn("h-3.5 w-3.5", textDescriptionXs)} />
              </div>
              <div className="min-w-0 flex-1">
                <p className={cn("text-sm leading-snug", textHeading)}>{item.text}</p>
                <p className={cn("mt-1", textDescriptionXs)}>{item.time}</p>
              </div>
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
}
