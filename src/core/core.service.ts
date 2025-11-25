import { LoggerService } from "@makebelieve21213-packages/logger";
import { Injectable, HttpStatus, HttpException } from "@nestjs/common";
import DeFiLlamaClientError from "src/errors/defillama-client.error";

// Базовый сервис для работы с API
@Injectable()
export default abstract class CoreService {
	constructor(
		protected readonly baseUrl: string,
		protected readonly timeout: number,
		protected readonly logger: LoggerService
	) {}

	// Выполняет HTTP запрос к API с обработкой ошибок и таймаутом
	protected async makeRequest<T>(endpoint: string, params?: Record<string, unknown>): Promise<T> {
		const url = new URL(`${this.baseUrl}${endpoint}`);

		if (params) {
			Object.entries(params).forEach(([key, value]) => {
				if (value !== undefined && value !== null) {
					url.searchParams.append(key, String(value));
				}
			});
		}

		const controller = new AbortController();
		const timeoutId = setTimeout(() => controller.abort(), this.timeout);

		try {
			const response = await fetch(url.toString(), {
				method: "GET",
				headers: {
					"Content-Type": "application/json",
				},
				signal: controller.signal,
			});

			clearTimeout(timeoutId);

			if (!response.ok) {
				this.logger.error(`API error: ${response.status}`);
				throw new DeFiLlamaClientError(
					`API error: ${response.status}`,
					response.status >= 500 ? HttpStatus.BAD_GATEWAY : HttpStatus.BAD_REQUEST
				);
			}

			const data = (await response.json()) as T;
			return data;
		} catch (error: Error | unknown) {
			clearTimeout(timeoutId);

			if (error instanceof DeFiLlamaClientError) {
				throw error;
			}

			if (error instanceof HttpException) {
				throw DeFiLlamaClientError.fromError(error);
			}

			if (error instanceof Error && error.name === "AbortError") {
				throw new DeFiLlamaClientError("Request timeout", HttpStatus.REQUEST_TIMEOUT);
			}

			this.logger.error(
				`DeFiLlama API request failed: ${error instanceof Error ? error.message : String(error)}`
			);

			throw new DeFiLlamaClientError(
				"Failed to fetch data from API",
				HttpStatus.BAD_GATEWAY,
				error instanceof Error ? error : undefined
			);
		}
	}
}
