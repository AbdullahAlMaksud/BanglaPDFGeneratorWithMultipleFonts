import type { ComponentPropsWithoutRef, ReactElement } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function ToolHint({ label, children }: { label: string; children: ReactElement }) {
  return (
    <Tooltip delayDuration={350}>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent className="tool-hint" side="bottom" sideOffset={5} collisionPadding={10}>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

type ToolButtonProps = ComponentPropsWithoutRef<"button"> & {
  "aria-label": string;
  hint?: string;
};

export function ToolButton({ hint, ...props }: ToolButtonProps) {
  return (
    <ToolHint label={hint ?? props["aria-label"]}>
      <button type="button" {...props} />
    </ToolHint>
  );
}
