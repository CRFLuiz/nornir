import { describe, it, expect } from "vitest";
import { AppError, NotFoundError, ValidationError, UnauthorizedError } from "./errorHandler";

describe("Error Handler", () => {
  it("AppError should have correct properties", () => {
    const error = new AppError(400, "Bad request", "BAD_REQUEST");
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe("Bad request");
    expect(error.code).toBe("BAD_REQUEST");
    expect(error.name).toBe("AppError");
  });

  it("NotFoundError should have 404 status", () => {
    const error = new NotFoundError("User");
    expect(error.statusCode).toBe(404);
    expect(error.message).toBe("User not found");
    expect(error.code).toBe("NOT_FOUND");
  });

  it("ValidationError should have 400 status", () => {
    const error = new ValidationError("Invalid input");
    expect(error.statusCode).toBe(400);
    expect(error.code).toBe("VALIDATION_ERROR");
  });

  it("UnauthorizedError should have 401 status", () => {
    const error = new UnauthorizedError();
    expect(error.statusCode).toBe(401);
    expect(error.code).toBe("UNAUTHORIZED");
  });
});