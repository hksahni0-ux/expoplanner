import Image from "next/image"

export default function Logo({ className = "" }: { className?: string }) {
  return (
    <Image
      src="/images/expoplannerblue.png"
      alt="Expo Planner"
      width={120}
      height={120}
      className={`object-contain ${className}`}
      priority
    />
  )
}
