import { db } from "./db";
import { users, committees, resolutions } from "@shared/schema";
import { hashPassword } from "./auth";

async function hashPassword(password: string) {
  const { scrypt, randomBytes } = await import("crypto");
  const { promisify } = await import("util");
  const scryptAsync = promisify(scrypt);
  
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function seedDatabase() {
  console.log("🌱 Seeding database with sample data...");

  try {
    // Create committees first
    const [securityCouncil, generalAssembly, ecosocCouncil, humanRights] = await db
      .insert(committees)
      .values([
        {
          name: "UN Security Council",
          description: "The Security Council has primary responsibility for the maintenance of international peace and security.",
          isActive: true
        },
        {
          name: "General Assembly",
          description: "The General Assembly is the main deliberative, policymaking and representative organ of the UN.",
          isActive: true
        },
        {
          name: "Economic and Social Council",
          description: "ECOSOC coordinates economic and social work of the UN and its specialized agencies.",
          isActive: true
        },
        {
          name: "Human Rights Council",
          description: "The Human Rights Council addresses situations of human rights violations and makes recommendations.",
          isActive: true
        }
      ])
      .returning();

    console.log("✅ Created committees");

    // Create users with different roles
    const adminPassword = await hashPassword("admin123");
    const chairPassword = await hashPassword("chair123");
    const delegatePassword = await hashPassword("del123");

    await db.insert(users).values([
      // Admin user
      {
        username: "admin",
        email: "admin@muntech.org",
        password: adminPassword,
        role: "admin",
        committeeId: null,
        country: null
      },
      // Chair users
      {
        username: "chair1",
        email: "chair1@muntech.org", 
        password: chairPassword,
        role: "chair",
        committeeId: securityCouncil.id,
        country: null
      },
      {
        username: "chair2",
        email: "chair2@muntech.org",
        password: chairPassword,
        role: "chair", 
        committeeId: generalAssembly.id,
        country: null
      },
      // Delegate users
      {
        username: "delegate1",
        email: "delegate1@muntech.org",
        password: delegatePassword,
        role: "delegate",
        committeeId: securityCouncil.id,
        country: "United States"
      },
      {
        username: "delegate2", 
        email: "delegate2@muntech.org",
        password: delegatePassword,
        role: "delegate",
        committeeId: securityCouncil.id,
        country: "United Kingdom"
      },
      {
        username: "delegate3",
        email: "delegate3@muntech.org",
        password: delegatePassword,
        role: "delegate",
        committeeId: generalAssembly.id,
        country: "France"
      },
      {
        username: "delegate4",
        email: "delegate4@muntech.org",
        password: delegatePassword,
        role: "delegate",
        committeeId: generalAssembly.id,
        country: "Germany"
      }
    ]);

    console.log("✅ Created test users");

    // Get delegate user IDs for sample resolutions
    const [delegate1] = await db.select().from(users).where(eq(users.username, "delegate1"));
    const [delegate2] = await db.select().from(users).where(eq(users.username, "delegate2"));

    // Create sample resolutions
    await db.insert(resolutions).values([
      {
        title: "Resolution on Climate Change Action",
        submitterId: delegate1.id,
        committeeId: securityCouncil.id,
        content: "The Security Council, recognizing the urgent need for collective action on climate change, hereby resolves to implement comprehensive measures for sustainable development and environmental protection...",
        status: "pending",
        isUrgent: true,
        documentFileName: "climate_resolution.docx"
      },
      {
        title: "Resolution on Cybersecurity Cooperation",
        submitterId: delegate2.id,
        committeeId: securityCouncil.id,
        content: "The Security Council, acknowledging the growing threats in cyberspace, resolves to enhance international cooperation in cybersecurity through information sharing and joint response mechanisms...",
        status: "under_review",
        isUrgent: false,
        chairComments: "Please provide more specific implementation details."
      },
      {
        title: "Resolution on Humanitarian Aid Distribution",
        submitterId: delegate1.id,
        committeeId: securityCouncil.id,
        content: "The Security Council, concerned about the efficient distribution of humanitarian aid in conflict zones, resolves to establish new protocols for safe and effective aid delivery...",
        status: "approved",
        isUrgent: false,
        chairComments: "Excellent proposal with clear implementation guidelines."
      }
    ]);

    console.log("✅ Created sample resolutions");
    console.log("🎉 Database seeding completed successfully!");
    console.log("");
    console.log("📋 Test Account Details:");
    console.log("Admin: admin / admin123");
    console.log("Chair: chair1 / chair123 (Security Council)");
    console.log("Chair: chair2 / chair123 (General Assembly)");
    console.log("Delegate: delegate1 / del123 (US, Security Council)");
    console.log("Delegate: delegate2 / del123 (UK, Security Council)");
    console.log("Delegate: delegate3 / del123 (France, General Assembly)");

  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  }
}

// Import missing dependency
import { eq } from "drizzle-orm";

// Run seeding when this file is executed directly
seedDatabase()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

export { seedDatabase };