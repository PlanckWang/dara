interface StreamingCaretProps {
  className?: string;
}

function joinClasses(...classes: Array<string | undefined>) {
  return classes.filter(Boolean).join(' ');
}

export default function StreamingCaret({ className }: StreamingCaretProps) {
  return (
    <span
      aria-hidden="true"
      className={joinClasses('type-caret', className)}
    />
  );
}
