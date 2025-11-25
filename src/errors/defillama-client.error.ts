import { HttpStatus, HttpException } from "@nestjs/common";

// Ошибка для работы с DeFiLlama API
export default class DeFiLlamaClientError extends Error {
	constructor(
		readonly message: string,
		readonly statusCode: HttpStatus = HttpStatus.INTERNAL_SERVER_ERROR,
		readonly originalError?: Error
	) {
		super(message);
		this.name = "DeFiLlamaClientError";
		Error.captureStackTrace(this, this.constructor);
	}

	// Преобразует ошибку из Error, HttpException или unknown в DeFiLlamaClientError
	static fromError(
		error: Error | HttpException | unknown,
		defaultMessage?: string
	): DeFiLlamaClientError {
		if (error instanceof DeFiLlamaClientError) {
			return error;
		}

		if (error instanceof HttpException) {
			const message =
				typeof error.message === "string" && error.message
					? error.message
					: defaultMessage || "DeFiLlama API error";
			return new DeFiLlamaClientError(message, error.getStatus());
		}

		if (error instanceof Error) {
			return new DeFiLlamaClientError(
				error.message || defaultMessage || "DeFiLlama API error",
				HttpStatus.BAD_GATEWAY,
				error
			);
		}

		// Для null и undefined используем дефолтное сообщение
		if (error === null || error === undefined) {
			return new DeFiLlamaClientError(defaultMessage || "DeFiLlama API error", HttpStatus.BAD_GATEWAY);
		}

		return new DeFiLlamaClientError(
			defaultMessage || String(error) || "DeFiLlama API error",
			HttpStatus.BAD_GATEWAY
		);
	}
}
