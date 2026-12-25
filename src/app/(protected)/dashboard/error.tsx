"use client"

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="min-h-screen bg-[#f4f6fb] flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-8 max-w-lg w-full">
        <h2 className="text-lg font-bold text-red-600 mb-2">Something went wrong</h2>
        <p className="text-sm text-gray-500 mb-4 font-mono bg-gray-50 rounded-lg p-3 break-all">
          {error.message || "An unexpected error occurred."}
        </p>
        <button
          onClick={reset}
          className="text-sm font-semibold text-white bg-[#2E7AF0] hover:bg-[#1B2D5B] px-4 py-2 rounded-lg transition"
        >
          Try again
        </button>
      </div>
    </div>
  )
}
