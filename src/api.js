export async function api(path, { method = "GET", body, signal } = {}) {
  const response = await fetch(`/api${path}`, {
    method,
    signal,
    credentials: "same-origin",
    headers:
      body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("Сервис временно недоступен. Попробуйте ещё раз");
  }
  if (!response.ok) {
    const error = new Error(
      result.error?.message ||
        result.data?.loginError ||
        "Не удалось выполнить запрос",
    );
    error.status = response.status;
    throw error;
  }
  return result.data;
}
