import { type ReactNode } from "react";
import { textDescriptionSm, textHeading } from "@/lib/contrast-classes";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="space-y-1">
        <h1 className={`text-[1.75rem] font-semibold tracking-tight ${textHeading}`}>
          {title}
        </h1>
        {description ? (
          <p className={textDescriptionSm}>{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}
