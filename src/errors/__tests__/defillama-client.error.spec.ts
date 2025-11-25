import { HttpStatus, HttpException } from "@nestjs/common";
import DeFiLlamaClientError from "src/errors/defillama-client.error";

describe("DeFiLlamaClientError", () => {
	describe("constructor", () => {
		it("должен создать экземпляр ошибки с сообщением", () => {
			const error = new DeFiLlamaClientError("Test error");

			expect(error).toBeInstanceOf(Error);
			expect(error).toBeInstanceOf(DeFiLlamaClientError);
			expect(error.message).toBe("Test error");
			expect(error.name).toBe("DeFiLlamaClientError");
		});

		it("должен создать экземпляр ошибки с дефолтным статус кодом", () => {
			const error = new DeFiLlamaClientError("Test error");

			expect(error.statusCode).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
		});

		it("должен создать экземпляр ошибки с кастомным статус кодом", () => {
			const error = new DeFiLlamaClientError("Test error", HttpStatus.BAD_REQUEST);

			expect(error.statusCode).toBe(HttpStatus.BAD_REQUEST);
		});

		it("должен создать экземпляр ошибки с оригинальной ошибкой", () => {
			const originalError = new Error("Original error");
			const error = new DeFiLlamaClientError("Test error", HttpStatus.BAD_REQUEST, originalError);

			expect(error.originalError).toBe(originalError);
		});

		it("должен иметь правильный stack trace", () => {
			const error = new DeFiLlamaClientError("Test error");

			expect(error.stack).toBeDefined();
			expect(error.stack).toContain("DeFiLlamaClientError");
		});
	});

	describe("fromError", () => {
		it("должен вернуть тот же экземпляр если передан DeFiLlamaClientError", () => {
			const originalError = new DeFiLlamaClientError("Test error", HttpStatus.BAD_REQUEST);
			const result = DeFiLlamaClientError.fromError(originalError);

			expect(result).toBe(originalError);
		});

		it("должен преобразовать HttpException в DeFiLlamaClientError", () => {
			const httpException = new HttpException("HTTP error", HttpStatus.NOT_FOUND);
			const result = DeFiLlamaClientError.fromError(httpException);

			expect(result).toBeInstanceOf(DeFiLlamaClientError);
			expect(result.message).toBe("HTTP error");
			expect(result.statusCode).toBe(HttpStatus.NOT_FOUND);
		});

		it("должен использовать defaultMessage для HttpException без сообщения", () => {
			const httpException = new HttpException("", HttpStatus.NOT_FOUND);
			const result = DeFiLlamaClientError.fromError(httpException, "Default message");

			expect(result).toBeInstanceOf(DeFiLlamaClientError);
			expect(result.message).toBe("Default message");
			expect(result.statusCode).toBe(HttpStatus.NOT_FOUND);
		});

		it("должен использовать дефолтное сообщение для HttpException без сообщения и defaultMessage", () => {
			const httpException = new HttpException("", HttpStatus.NOT_FOUND);
			const result = DeFiLlamaClientError.fromError(httpException);

			expect(result).toBeInstanceOf(DeFiLlamaClientError);
			expect(result.message).toBe("DeFiLlama API error");
			expect(result.statusCode).toBe(HttpStatus.NOT_FOUND);
		});

		it("должен преобразовать Error в DeFiLlamaClientError", () => {
			const error = new Error("Test error");
			const result = DeFiLlamaClientError.fromError(error);

			expect(result).toBeInstanceOf(DeFiLlamaClientError);
			expect(result.message).toBe("Test error");
			expect(result.statusCode).toBe(HttpStatus.BAD_GATEWAY);
			expect(result.originalError).toBe(error);
		});

		it("должен использовать defaultMessage для Error без сообщения", () => {
			const error = new Error("");
			const result = DeFiLlamaClientError.fromError(error, "Default message");

			expect(result).toBeInstanceOf(DeFiLlamaClientError);
			expect(result.message).toBe("Default message");
			expect(result.statusCode).toBe(HttpStatus.BAD_GATEWAY);
			expect(result.originalError).toBe(error);
		});

		it("должен использовать дефолтное сообщение для Error без сообщения и defaultMessage", () => {
			const error = new Error("");
			const result = DeFiLlamaClientError.fromError(error);

			expect(result).toBeInstanceOf(DeFiLlamaClientError);
			expect(result.message).toBe("DeFiLlama API error");
			expect(result.statusCode).toBe(HttpStatus.BAD_GATEWAY);
			expect(result.originalError).toBe(error);
		});

		it("должен преобразовать unknown в DeFiLlamaClientError", () => {
			const unknownError = "String error";
			const result = DeFiLlamaClientError.fromError(unknownError);

			expect(result).toBeInstanceOf(DeFiLlamaClientError);
			expect(result.message).toBe("String error");
			expect(result.statusCode).toBe(HttpStatus.BAD_GATEWAY);
		});

		it("должен использовать defaultMessage для unknown", () => {
			const unknownError = "String error";
			const result = DeFiLlamaClientError.fromError(unknownError, "Default message");

			expect(result).toBeInstanceOf(DeFiLlamaClientError);
			expect(result.message).toBe("Default message");
			expect(result.statusCode).toBe(HttpStatus.BAD_GATEWAY);
		});

		it("должен использовать дефолтное сообщение для unknown без defaultMessage", () => {
			const unknownError = null;
			const result = DeFiLlamaClientError.fromError(unknownError);

			expect(result).toBeInstanceOf(DeFiLlamaClientError);
			expect(result.message).toBe("DeFiLlama API error");
			expect(result.statusCode).toBe(HttpStatus.BAD_GATEWAY);
		});

		it("должен обработать число как unknown", () => {
			const numberError = 404;
			const result = DeFiLlamaClientError.fromError(numberError);

			expect(result).toBeInstanceOf(DeFiLlamaClientError);
			expect(result.message).toBe("404");
			expect(result.statusCode).toBe(HttpStatus.BAD_GATEWAY);
		});

		it("должен обработать объект как unknown", () => {
			const objectError = { code: 500, message: "Server error" };
			const result = DeFiLlamaClientError.fromError(objectError);

			expect(result).toBeInstanceOf(DeFiLlamaClientError);
			expect(result.message).toBe("[object Object]");
			expect(result.statusCode).toBe(HttpStatus.BAD_GATEWAY);
		});

		it("должен обработать undefined как unknown", () => {
			const result = DeFiLlamaClientError.fromError(undefined, "Custom message");

			expect(result).toBeInstanceOf(DeFiLlamaClientError);
			expect(result.message).toBe("Custom message");
			expect(result.statusCode).toBe(HttpStatus.BAD_GATEWAY);
		});

		it("должен обработать null как unknown", () => {
			const result = DeFiLlamaClientError.fromError(null, "Custom message");

			expect(result).toBeInstanceOf(DeFiLlamaClientError);
			expect(result.message).toBe("Custom message");
			expect(result.statusCode).toBe(HttpStatus.BAD_GATEWAY);
		});

		it("должен обработать unknown без defaultMessage когда error не null/undefined", () => {
			const unknownError = { toString: () => "" };
			const result = DeFiLlamaClientError.fromError(unknownError);

			expect(result).toBeInstanceOf(DeFiLlamaClientError);
			expect(result.message).toBe("DeFiLlama API error");
			expect(result.statusCode).toBe(HttpStatus.BAD_GATEWAY);
		});
	});
});
