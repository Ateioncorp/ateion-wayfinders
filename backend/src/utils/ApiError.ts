/** An error whose message is safe to show to the user. Anything else becomes a generic 500. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}
