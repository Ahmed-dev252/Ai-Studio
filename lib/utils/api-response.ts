
export function notImplemented(feature: string): Response {
  return Response.json(
    {
      success: false,
      message: `${feature} has not been implemented yet.`,
      status: "not_implemented",
    },
    {
      status: 501,
    }
  );
}
