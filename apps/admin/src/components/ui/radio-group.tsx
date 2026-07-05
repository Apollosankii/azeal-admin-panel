import * as React from "react";
import { cn } from "@/lib/utils";

interface RadioGroupContextValue {
  value: string;
  onValueChange: (value: string) => void;
}

const RadioGroupContext = React.createContext<RadioGroupContextValue | null>(null);

function useRadioGroup() {
  const ctx = React.useContext(RadioGroupContext);
  if (!ctx) throw new Error("RadioGroupItem must be used within a RadioGroup");
  return ctx;
}

export interface RadioGroupProps {
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
  children: React.ReactNode;
}

export function RadioGroup({ value, onValueChange, className, children }: RadioGroupProps) {
  return (
    <RadioGroupContext.Provider value={{ value, onValueChange }}>
      <div role="radiogroup" className={cn("flex flex-col gap-2", className)}>
        {children}
      </div>
    </RadioGroupContext.Provider>
  );
}

export interface RadioGroupItemProps {
  value: string;
  id?: string;
  className?: string;
  disabled?: boolean;
}

export function RadioGroupItem({ value, id, className, disabled }: RadioGroupItemProps) {
  const ctx = useRadioGroup();
  const checked = ctx.value === value;

  return (
    <button
      role="radio"
      aria-checked={checked}
      id={id}
      disabled={disabled}
      onClick={() => !disabled && ctx.onValueChange(value)}
      className={cn(
        "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
        checked
          ? "border-[var(--color-primary)] bg-[var(--color-primary)]"
          : "border-[var(--color-outline)]",
        disabled && "cursor-not-allowed opacity-50",
        className
      )}
    >
      {checked && (
        <div className="h-1.5 w-1.5 rounded-full bg-[var(--color-on-primary)]" />
      )}
    </button>
  );
}
