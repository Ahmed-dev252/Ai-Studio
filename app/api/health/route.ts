
import { connection } from "next/server";
import { connectDB } from "@/lib/db/mongodb";

export async function GET() {
  // Ensure the database check runs at request time.
  await connection();

  try {
    await connectDB();

    return Response.json({
      success: true,
      status: "ok",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("MongoDB connection error:", error);

    return Response.json(
      {
        success: false,
        message: "Service temporarily unavailable.",
        status: "disconnected",
      },
      { status: 503 }
    );
  }
}
