import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A titled section of the options page. */
export function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const id = title.toLowerCase().replace(/\W+/g, "-");
  return (
    <section aria-labelledby={id} className="grid gap-4">
      <div>
        <h2 id={id} className="text-xl font-medium">
          {title}
        </h2>
        {description && (
          <p className="text-muted-foreground text-sm">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}

/** A bordered list of settings rows, optionally with a small heading. */
export function SettingsGroup({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      {title && (
        <h3 className="text-muted-foreground text-sm font-medium">{title}</h3>
      )}
      <div className="bg-card divide-y rounded-md border">{children}</div>
    </div>
  );
}

/** One setting: name and explanation on the left, its control on the right. */
export function SettingsRow({
  title,
  description,
  htmlFor,
  control,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  /** Makes the name a label for this control id. */
  htmlFor?: string;
  control: ReactNode;
  className?: string;
}) {
  const Title = htmlFor ? "label" : "p";
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3",
        className
      )}
    >
      <div className="min-w-0 flex-1 basis-64">
        <Title
          htmlFor={htmlFor}
          className="text-card-foreground block text-[0.9375rem] font-medium"
        >
          {title}
        </Title>
        {description && (
          <p className="text-muted-foreground text-sm">{description}</p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">{control}</div>
    </div>
  );
}
