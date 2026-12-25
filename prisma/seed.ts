import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"

// Import module definitions inline to avoid tsconfig issues
const MODULES = [
  {
    slug: "platform-access",
    name: "Platform Access",
    order: 1,
    headers: ["Platform Name", "URL", "User ID", "Password"],
    colWidths: [220, 260, 180, 180],
  },
  {
    slug: "expo-dates",
    name: "Expo Schedule",
    order: 2,
    headers: [
      "Event Name", "Start Date", "End Date", "Venue Name",
      "City", "Country", "Hall / Pavilion", "Setup Date",
      "Teardown Date", "Capacity", "Status", "Notes",
    ],
    colWidths: [200, 120, 120, 200, 130, 100, 130, 120, 120, 100, 100, 200],
  },
  {
    slug: "expo-plan",
    name: "Expo Plan",
    order: 3,
    headers: [
      "Task ID", "Phase", "Task Name", "Owner", "Start Date",
      "Due Date", "Status", "Priority", "Dependencies",
      "% Complete", "Budget", "Actual Cost", "Notes",
    ],
    colWidths: [80, 120, 220, 140, 110, 110, 100, 90, 130, 100, 100, 110, 200],
  },
  {
    slug: "event-listing",
    name: "Expo Listing",
    order: 4,
    headers: [
      "Exhibition Name", "Listing Platform", "Submission Date",
      "Go-Live Date", "Category", "Keywords", "Listing URL",
      "Status", "Contact", "Cost", "Notes",
    ],
    colWidths: [200, 160, 130, 130, 130, 160, 200, 100, 160, 100, 200],
  },
  {
    slug: "partners-suppliers",
    name: "Expo Partners",
    order: 5,
    headers: [
      "Company Name", "Type", "Contact Person", "Email", "Phone",
      "Service / Product", "Contract Status", "Contract Value",
      "Payment Terms", "SLA", "Notes", "Rating",
    ],
    colWidths: [200, 120, 160, 200, 130, 160, 130, 130, 130, 100, 200, 80],
  },
]

function buildDefaultCellData(headers: string[]) {
  return headers.map((text: string, colIndex: number) => ({
    r: 0,
    c: colIndex,
    v: {
      v: text,
      m: text,
      ct: { fa: "@", t: "s" },
      bl: 1,
      bg: "#1B2D5B",
      fc: "#FFFFFF",
    },
  }))
}

function buildDefaultConfig(colWidths: number[]) {
  const columnlen: Record<string, number> = {}
  colWidths.forEach((w: number, i: number) => { columnlen[String(i)] = w })
  return { columnlen, rowlen: { "0": 40 }, merge: {}, borderInfo: [] }
}

function buildDefaultSheetData(mod: typeof MODULES[0]) {
  return [
    {
      name: "Sheet1",
      status: 1,
      order: 0,
      hide: 0,
      row: 100,
      column: mod.headers.length,
      celldata: buildDefaultCellData(mod.headers),
      config: buildDefaultConfig(mod.colWidths),
      defaultRowHeight: 25,
      defaultColWidth: 120,
    },
  ]
}

const prisma = new PrismaClient()

async function main() {
  console.log("Seeding database…")

  // Admin user
  const hashedPassword = await bcrypt.hash("ExpoAdmin2026!", 12)
  await prisma.user.upsert({
    where: { email: "admin@expoplanner.com" },
    update: {},
    create: {
      email: "admin@expoplanner.com",
      name: "Admin",
      password: hashedPassword,
      role: "ADMIN",
    },
  })
  console.log("✓ Admin user: admin@expoplanner.com / ExpoAdmin2026!")

  // Modules + default sheets
  for (const mod of MODULES) {
    const dbModule = await prisma.module.upsert({
      where: { slug: mod.slug },
      update: { name: mod.name, order: mod.order },
      create: { slug: mod.slug, name: mod.name, order: mod.order },
    })

    const existing = await prisma.sheet.findFirst({
      where: { moduleId: dbModule.id, name: "Sheet1" },
    })

    if (!existing) {
      await prisma.sheet.create({
        data: {
          moduleId: dbModule.id,
          name: "Sheet1",
          order: 0,
          data: buildDefaultSheetData(mod),
        },
      })
    } else {
      // Force-reset all sheets so row/column/hide fields and headers are applied
      await prisma.sheet.update({
        where: { id: existing.id },
        data: { data: buildDefaultSheetData(mod) },
      })
    }

    console.log(`✓ Module: ${mod.name}`)
  }

  console.log("\nDone! Login credentials:")
  console.log("  Email:    admin@expoplanner.com")
  console.log("  Password: ExpoAdmin2026!")
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
