import { cn } from "@/lib/utils"

interface LoadingStateProps {
  className?: string
  message?: string
  size?: "sm" | "md" | "lg"
}

export function LoadingState({ className, message, size = "md" }: LoadingStateProps) {
  const sizeClasses = {
    sm: "w-6 h-6 border-2",
    md: "w-8 h-8 border-3",
    lg: "w-12 h-12 border-4",
  }

  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 py-12", className)}>
      <div
        className={cn(
          "border-primary border-t-transparent rounded-full animate-spin",
          sizeClasses[size]
        )}
      />
      {message && (
        <p className="text-sm text-muted-foreground animate-pulse">{message}</p>
      )}
    </div>
  )
}