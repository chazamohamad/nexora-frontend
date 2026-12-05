import axios from "axios";

// One place to turn any API error into a user-friendly message
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    if (!error.response) return "Cannot connect to the server. Please try again.";

    const status = error.response.status;
    const serverMessage = error.response.data?.message;

    if (status === 401) return "Your session expired. Please sign in again.";
    if (status === 403) return serverMessage ?? "You don't have permission to do this.";
    if (status === 404) return serverMessage ?? "This item no longer exists.";
    return serverMessage ?? "Something went wrong. Please try again.";
  }
  return "Something went wrong. Please try again.";
}