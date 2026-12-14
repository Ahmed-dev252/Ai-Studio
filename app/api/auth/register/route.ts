
export async function POST() {
  return Response.json(
    { success: false, message: "Public registration is disabled. Ask an administrator to create your account." },
    { status: 403, headers: { "Cache-Control": "no-store" } },
  );
}
