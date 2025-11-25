import { LoggerService } from "@makebelieve21213-packages/logger";
import { HttpStatus } from "@nestjs/common";
import CoreService from "src/core/core.service";
import DeFiLlamaClientError from "src/errors/defillama-client.error";

// Мокируем LoggerService
jest.mock("@makebelieve21213-packages/logger", () => ({
	LoggerService: class MockLoggerService {
		log = jest.fn();
		error = jest.fn();
		warn = jest.fn();
		debug = jest.fn();
		verbose = jest.fn();
		setContext = jest.fn();
	},
}));

// Мокируем глобальный fetch
global.fetch = jest.fn();

// Тестовый класс для тестирования абстрактного CoreService
class TestCoreService extends CoreService {
	constructor(baseUrl: string, timeout: number, logger: LoggerService) {
		super(baseUrl, timeout, logger);
	}
}

describe("CoreService", () => {
	let service: TestCoreService;
	let mockLogger: LoggerService;
	let mockFetch: jest.MockedFunction<typeof fetch>;
	const baseUrl = "https://api.example.com";
	const timeout = 5000;

	beforeEach(() => {
		mockLogger = new LoggerService({} as { serviceName: string });
		service = new TestCoreService(baseUrl, timeout, mockLogger);
		mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;
		mockFetch.mockClear();
		jest.useFakeTimers();
	});

	afterEach(() => {
		jest.useRealTimers();
		jest.clearAllMocks();
	});

	describe("constructor", () => {
		it("должен создать экземпляр сервиса с переданными параметрами", () => {
			const testService = new TestCoreService(baseUrl, timeout, mockLogger);

			expect(testService).toBeInstanceOf(CoreService);
		});
	});

	describe("makeRequest", () => {
		it("должен успешно выполнить запрос без параметров", async () => {
			const mockData = { test: "data" };
			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await (
				service as unknown as { makeRequest: <T>(endpoint: string) => Promise<T> }
			).makeRequest("/test");

			expect(result).toEqual(mockData);
			expect(mockFetch).toHaveBeenCalledWith(
				`${baseUrl}/test`,
				expect.objectContaining({
					method: "GET",
					headers: expect.objectContaining({
						"Content-Type": "application/json",
					}),
				})
			);
		});

		it("должен успешно выполнить запрос с параметрами", async () => {
			const mockData = { test: "data" };
			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await (
				service as unknown as {
					makeRequest: <T>(endpoint: string, params?: Record<string, unknown>) => Promise<T>;
				}
			).makeRequest("/test", {
				param1: "value1",
				param2: 123,
				param3: true,
			});

			expect(result).toEqual(mockData);
			const callUrl = mockFetch.mock.calls[0][0] as string;
			expect(callUrl).toContain("param1=value1");
			expect(callUrl).toContain("param2=123");
			expect(callUrl).toContain("param3=true");
		});

		it("должен обработать пустой объект params", async () => {
			const mockData = { test: "data" };
			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await (
				service as unknown as {
					makeRequest: <T>(endpoint: string, params?: Record<string, unknown>) => Promise<T>;
				}
			).makeRequest("/test", {});

			expect(result).toEqual(mockData);
		});

		it("должен обработать null params через type assertion", async () => {
			const mockData = { test: "data" };
			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await (
				service as unknown as {
					makeRequest: <T>(endpoint: string, params?: Record<string, unknown>) => Promise<T>;
				}
			).makeRequest("/test", null as unknown as Record<string, unknown>);

			expect(result).toEqual(mockData);
		});

		it("должен игнорировать undefined и null параметры", async () => {
			const mockData = { test: "data" };
			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			await (
				service as unknown as {
					makeRequest: <T>(endpoint: string, params?: Record<string, unknown>) => Promise<T>;
				}
			).makeRequest("/test", {
				param1: "value1",
				param2: undefined,
				param3: null,
			});

			const callUrl = mockFetch.mock.calls[0][0] as string;
			expect(callUrl).toContain("param1=value1");
			expect(callUrl).not.toContain("param2");
			expect(callUrl).not.toContain("param3");
		});

		it("должен выбросить DeFiLlamaClientError при ошибке API (4xx)", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 400,
				json: jest.fn().mockResolvedValueOnce({ error: "Bad Request" }),
			} as unknown as Response);

			await expect(
				(service as unknown as { makeRequest: <T>(endpoint: string) => Promise<T> }).makeRequest(
					"/test"
				)
			).rejects.toThrow(DeFiLlamaClientError);

			expect(mockLogger.error).toHaveBeenCalledWith("API error: 400");
		});

		it("должен выбросить DeFiLlamaClientError при ошибке API (5xx)", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 500,
				json: jest.fn().mockResolvedValueOnce({ error: "Internal Server Error" }),
			} as unknown as Response);

			await expect(
				(service as unknown as { makeRequest: <T>(endpoint: string) => Promise<T> }).makeRequest(
					"/test"
				)
			).rejects.toThrow(DeFiLlamaClientError);

			expect(mockLogger.error).toHaveBeenCalledWith("API error: 500");

			try {
				await (service as unknown as { makeRequest: <T>(endpoint: string) => Promise<T> }).makeRequest(
					"/test"
				);
			} catch (error) {
				expect(error).toBeInstanceOf(DeFiLlamaClientError);
				if (error instanceof DeFiLlamaClientError) {
					expect(error.statusCode).toBe(HttpStatus.BAD_GATEWAY);
				}
			}
		});

		it("должен выбросить DeFiLlamaClientError при таймауте", async () => {
			mockFetch.mockImplementationOnce((_, options) => {
				const signal = options?.signal as AbortSignal | undefined;
				return new Promise((_, reject) => {
					if (signal) {
						const onAbort = () => {
							const abortError = new Error("Request timeout");
							abortError.name = "AbortError";
							reject(abortError);
						};

						if (signal.aborted) {
							onAbort();
						} else {
							signal.addEventListener("abort", onAbort);
						}
					} else {
						setTimeout(() => {
							const abortError = new Error("Request timeout");
							abortError.name = "AbortError";
							reject(abortError);
						}, timeout);
					}
				});
			});

			const requestPromise = (
				service as unknown as { makeRequest: <T>(endpoint: string) => Promise<T> }
			).makeRequest("/test");

			jest.advanceTimersByTime(timeout);

			await Promise.resolve();

			await expect(requestPromise).rejects.toThrow(DeFiLlamaClientError);

			try {
				await requestPromise;
			} catch (error) {
				expect(error).toBeInstanceOf(DeFiLlamaClientError);
				if (error instanceof DeFiLlamaClientError) {
					expect(error.statusCode).toBe(HttpStatus.REQUEST_TIMEOUT);
					expect(error.message).toBe("Request timeout");
				}
			}
		});

		it("должен выбросить DeFiLlamaClientError при сетевой ошибке", async () => {
			const networkError = new Error("Network error");
			mockFetch.mockRejectedValue(networkError);

			try {
				await (service as unknown as { makeRequest: <T>(endpoint: string) => Promise<T> }).makeRequest(
					"/test"
				);
				fail("Должно было выбросить DeFiLlamaClientError");
			} catch (error) {
				expect(error).toBeInstanceOf(DeFiLlamaClientError);
				if (error instanceof DeFiLlamaClientError) {
					expect(error.statusCode).toBe(HttpStatus.BAD_GATEWAY);
					expect(error.message).toBe("Failed to fetch data from API");
					expect(error.originalError).toBe(networkError);
				}
			}

			expect(mockLogger.error).toHaveBeenCalledWith("DeFiLlama API request failed: Network error");
		});

		it("должен логировать ошибку при ошибке не типа Error", async () => {
			mockFetch.mockRejectedValueOnce("String error");

			await expect(
				(service as unknown as { makeRequest: <T>(endpoint: string) => Promise<T> }).makeRequest(
					"/test"
				)
			).rejects.toThrow(DeFiLlamaClientError);

			expect(mockLogger.error).toHaveBeenCalledWith("DeFiLlama API request failed: String error");

			try {
				await (service as unknown as { makeRequest: <T>(endpoint: string) => Promise<T> }).makeRequest(
					"/test"
				);
			} catch (error) {
				expect(error).toBeInstanceOf(DeFiLlamaClientError);
				if (error instanceof DeFiLlamaClientError) {
					expect(error.statusCode).toBe(HttpStatus.BAD_GATEWAY);
					expect(error.message).toBe("Failed to fetch data from API");
				}
			}
		});

		it("должен пробросить DeFiLlamaClientError если он уже был выброшен", async () => {
			const clientError = new DeFiLlamaClientError("Test error", HttpStatus.BAD_REQUEST);
			mockFetch.mockRejectedValueOnce(clientError);

			await expect(
				(service as unknown as { makeRequest: <T>(endpoint: string) => Promise<T> }).makeRequest(
					"/test"
				)
			).rejects.toThrow(clientError);
		});

		it("должен очистить таймаут после успешного запроса", async () => {
			const mockData = { test: "data" };
			const clearTimeoutSpy = jest.spyOn(global, "clearTimeout");

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			await (service as unknown as { makeRequest: <T>(endpoint: string) => Promise<T> }).makeRequest(
				"/test"
			);

			expect(clearTimeoutSpy).toHaveBeenCalled();
			clearTimeoutSpy.mockRestore();
		});

		it("должен очистить таймаут при ошибке", async () => {
			const clearTimeoutSpy = jest.spyOn(global, "clearTimeout");
			mockFetch.mockRejectedValueOnce(new Error("Network error"));

			try {
				await (service as unknown as { makeRequest: <T>(endpoint: string) => Promise<T> }).makeRequest(
					"/test"
				);
			} catch {
				// Игнорируем ошибку
			}

			expect(clearTimeoutSpy).toHaveBeenCalled();
			clearTimeoutSpy.mockRestore();
		});

		it("должен правильно формировать URL с параметрами запроса", async () => {
			const mockData = { test: "data" };
			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			await (
				service as unknown as {
					makeRequest: <T>(endpoint: string, params?: Record<string, unknown>) => Promise<T>;
				}
			).makeRequest("/test", {
				query: "test value",
				number: 42,
			});

			const callUrl = mockFetch.mock.calls[0][0] as string;
			const url = new URL(callUrl);
			expect(url.searchParams.get("query")).toBe("test value");
			expect(url.searchParams.get("number")).toBe("42");
		});
	});
});
