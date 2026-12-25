import Link from "next/link"
import { Users, Calendar, ClipboardList, List, Handshake } from "lucide-react"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ICONS: Record<string, React.ElementType<any>> = {
  Users,
  Calendar,
  ClipboardList,
  List,
  Handshake,
}

interface Props {
  slug: string
  name: string
  description: string
  icon: string
  color: string
  order: number
}

export default function ModuleCard({ slug, name, description, icon, color }: Props) {
  const Icon = ICONS[icon] ?? ClipboardList

  return (
    <Link href={`/module/${slug}`} className="group block">
      <div className="relative bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-lg hover:-translate-y-1 transition-all duration-200 cursor-pointer overflow-hidden">
        {/* accent bar */}
        <div
          className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
          style={{ backgroundColor: color }}
        />

        <div className="flex items-start gap-4 mt-2">
          {/* icon bubble */}
          <div
            className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: `${color}18` }}
          >
            <Icon size={22} strokeWidth={1.8} color={color} />
          </div>

          <div className="min-w-0">
            <h3 className="font-bold text-[#1B2D5B] text-base leading-tight group-hover:text-[#2E7AF0] transition-colors">
              {name}
            </h3>
            <p className="text-gray-500 text-xs mt-1 leading-relaxed line-clamp-2">
              {description}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end mt-4">
          <span
            className="text-xs font-semibold px-3 py-1 rounded-full"
            style={{ backgroundColor: `${color}15`, color }}
          >
            Open →
          </span>
        </div>
      </div>
    </Link>
  )
}
