export function errorHandler(error, _request, response, next) {
  console.error("API request failed:", error.message);
  if (response.headersSent) {
    next(error);
    return;
  }
  if (error.code === "SUPABASE_CONFIG_ERROR") {
    response.status(500).json({ error: error.message });
    return;
  }
  response.status(503).json({
    error: "A backend service is unavailable. Check server configuration and database or storage setup.",
  });
}
