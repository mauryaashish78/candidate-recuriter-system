import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface StatCardProps {
  label: string
  value: number | string
  icon?: React.ReactNode
  trend?: {
    value: number
    label: string
  }
  color?: "default" | "primary" | "success" | "warning" | "danger" | "info"
  className?: string
}

const colorVariants = {
  default: {
    bg: "bg-slate-50",
    text: "text-slate-700",
    border: "border-slate-200",
    iconBg: "bg-slate-100",
  },
  primary: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
    iconBg: "bg-blue-100",
  },
  success: {
    bg: "bg-green-50",
    text: "text-green-700",
    border: "border-green-200",
    iconBg: "bg-green-100",
  },
  warning: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    iconBg: "bg-amber-100",
  },
  danger: {
    bg: "bg-red-50",
    text: "text-red-700",
    border: "border-red-200",
    iconBg: "bg-red-100",
  },
  info: {
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    border: "border-indigo-200",
    iconBg: "bg-indigo-100",
  },
}

export function StatCard({
  label,
  value,
  icon,
  trend,
  color = "default",
  className,
}: StatCardProps) {
  const colors = colorVariants[color]

  return (
    <Card className={cn("border shadow-sm hover:shadow-md transition-shadow duration-200", colors.border, className)}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-muted-foreground truncate">
              {label}
            </p>
            <p className={cn("text-3xl font-bold mt-2", colors.text)}>
              {value}
            </p>
            {trend && (
              <div className="flex items-center gap-1 mt-2">
                <span
                  className={cn(
                    "text-xs font-medium",
                    trend.value >= 0 ? "text-green-600" : "text-red-600"
                  )}
                >
                  {trend.value >= 0 ? "+" : ""}
                  {trend.value}%
                </span>
                <span className="text-xs text-muted-foreground">
                  {trend.label}
                </span>
              </div>
            )}
          </div>
          {icon && (
            <div className={cn("p-3 rounded-xl", colors.iconBg)}>{icon}</div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}