interface EmptyStateProps {
  title: string;
  description: string;
}

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <section
      aria-label={title}
      className="flex min-h-40 flex-col items-center justify-center px-5 py-8 text-center"
    >
      <h2 className="section-heading">{title}</h2>
      <p className="mt-3 max-w-md text-sm leading-7 text-muted">
        {description}
      </p>
    </section>
  );
}
