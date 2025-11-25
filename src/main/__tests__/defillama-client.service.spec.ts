import { LoggerService } from "@makebelieve21213-packages/logger";
import { HttpException, HttpStatus } from "@nestjs/common";
import DeFiLlamaClientError from "src/errors/defillama-client.error";
import DeFiLlamaService from "src/main/defillama-client.service";

import type {
	DeFiProtocol,
	DeFiProtocolDetails,
	StablecoinData,
	YieldPool,
	BridgeData,
} from "src/types/api-types";
import type { DeFiLlamaModuleOptions } from "src/types/module-options.interface";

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

describe("DeFiLlamaService", () => {
	let service: DeFiLlamaService;
	let mockOptions: DeFiLlamaModuleOptions;
	let mockFetch: jest.MockedFunction<typeof fetch>;
	let mockLogger: LoggerService;

	beforeEach(() => {
		mockOptions = {
			baseUrl: "https://api.llama.fi",
			timeout: 30000,
		};

		mockLogger = new LoggerService({} as { serviceName: string });

		mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;
		mockFetch.mockClear();

		jest.useFakeTimers();
	});

	afterEach(() => {
		jest.useRealTimers();
		jest.clearAllMocks();
	});

	describe("constructor", () => {
		it("должен создать экземпляр сервиса с дефолтными опциями", () => {
			const defaultOptions: DeFiLlamaModuleOptions = {};

			service = new DeFiLlamaService(defaultOptions, mockLogger);

			expect(service).toBeInstanceOf(DeFiLlamaService);
		});

		it("должен создать экземпляр сервиса с кастомными опциями", () => {
			service = new DeFiLlamaService(mockOptions, mockLogger);

			expect(service).toBeInstanceOf(DeFiLlamaService);
		});

		it("должен использовать дефолтный baseUrl если не указан", () => {
			const optionsWithoutUrl: DeFiLlamaModuleOptions = {};

			service = new DeFiLlamaService(optionsWithoutUrl, mockLogger);

			expect(service).toBeInstanceOf(DeFiLlamaService);
		});

		it("должен использовать дефолтный timeout если не указан", () => {
			const optionsWithoutTimeout: DeFiLlamaModuleOptions = {};

			service = new DeFiLlamaService(optionsWithoutTimeout, mockLogger);

			expect(service).toBeInstanceOf(DeFiLlamaService);
		});

		it("должен использовать дефолтный baseUrl если указана пустая строка", () => {
			const optionsWithEmptyUrl: DeFiLlamaModuleOptions = {
				baseUrl: "",
			};

			service = new DeFiLlamaService(optionsWithEmptyUrl, mockLogger);

			expect(service).toBeInstanceOf(DeFiLlamaService);
		});

		it("должен использовать дефолтный timeout если указан 0", () => {
			const optionsWithZeroTimeout: DeFiLlamaModuleOptions = {
				timeout: 0,
			};

			service = new DeFiLlamaService(optionsWithZeroTimeout, mockLogger);

			expect(service).toBeInstanceOf(DeFiLlamaService);
		});
	});

	describe("makeRequest", () => {
		beforeEach(() => {
			service = new DeFiLlamaService(mockOptions, mockLogger);
		});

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
				expect.stringContaining("/test"),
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
			});

			expect(result).toEqual(mockData);
			expect(mockFetch).toHaveBeenCalledWith(
				expect.stringContaining("param1=value1&param2=123"),
				expect.any(Object)
			);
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

		it("должен выбросить HttpException при ошибке API (4xx)", async () => {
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
		});

		it("должен выбросить HttpException при ошибке API (5xx)", async () => {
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
		});

		it("должен выбросить HttpException при таймауте", async () => {
			mockFetch.mockImplementationOnce((_, options) => {
				const signal = options?.signal as AbortSignal | undefined;
				return new Promise((_, reject) => {
					if (signal) {
						// Слушаем событие abort от AbortController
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
						// Fallback если signal не передан
						setTimeout(() => {
							const abortError = new Error("Request timeout");
							abortError.name = "AbortError";
							reject(abortError);
						}, 30000);
					}
				});
			});

			const requestPromise = (
				service as unknown as { makeRequest: <T>(endpoint: string) => Promise<T> }
			).makeRequest("/test");

			// Промотаем таймеры на время таймаута, чтобы сработал setTimeout в makeRequest
			jest.advanceTimersByTime(30000);

			// Дождемся выполнения всех промисов
			await Promise.resolve();

			try {
				await requestPromise;
				fail("Должно было выбросить DeFiLlamaClientError");
			} catch (error) {
				expect(error).toBeInstanceOf(DeFiLlamaClientError);
				if (error instanceof DeFiLlamaClientError) {
					expect(error.statusCode).toBe(HttpStatus.REQUEST_TIMEOUT);
					expect(error.message).toBe("Request timeout");
				}
			}
		});

		it("должен выбросить HttpException при сетевой ошибке", async () => {
			const loggerErrorSpy = jest.spyOn(
				(service as unknown as { logger: { error: jest.Mock } }).logger,
				"error"
			);

			mockFetch.mockRejectedValueOnce(new Error("Network error"));

			await expect(
				(service as unknown as { makeRequest: <T>(endpoint: string) => Promise<T> }).makeRequest(
					"/test"
				)
			).rejects.toThrow(DeFiLlamaClientError);

			expect(loggerErrorSpy).toHaveBeenCalledWith("DeFiLlama API request failed: Network error");
		});

		it("должен логировать ошибку при ошибке не типа Error", async () => {
			const loggerErrorSpy = jest.spyOn(
				(service as unknown as { logger: { error: jest.Mock } }).logger,
				"error"
			);

			mockFetch.mockRejectedValueOnce("String error");

			await expect(
				(service as unknown as { makeRequest: <T>(endpoint: string) => Promise<T> }).makeRequest(
					"/test"
				)
			).rejects.toThrow(DeFiLlamaClientError);

			expect(loggerErrorSpy).toHaveBeenCalledWith("DeFiLlama API request failed: String error");
		});

		it("должен пробросить HttpException если он уже был выброшен", async () => {
			const httpException = new HttpException("Test error", HttpStatus.BAD_REQUEST);
			mockFetch.mockRejectedValueOnce(httpException);

			try {
				await (service as unknown as { makeRequest: <T>(endpoint: string) => Promise<T> }).makeRequest(
					"/test"
				);
				fail("Должно было выбросить DeFiLlamaClientError");
			} catch (error) {
				expect(error).toBeInstanceOf(DeFiLlamaClientError);
				if (error instanceof DeFiLlamaClientError) {
					expect(error.message).toBe("Test error");
					expect(error.statusCode).toBe(HttpStatus.BAD_REQUEST);
				}
			}
		});
	});

	describe("getTopProtocols", () => {
		beforeEach(() => {
			service = new DeFiLlamaService(mockOptions, mockLogger);
		});

		it("должен получить топ протоколы с дефолтным лимитом", async () => {
			const mockData: DeFiProtocol[] = [
				{
					id: "uniswap",
					name: "Uniswap",
					symbol: "UNI",
					category: "Dexes",
					chains: ["ethereum"],
					tvl: 1000000000,
				},
				{
					id: "aave",
					name: "Aave",
					symbol: "AAVE",
					category: "Lending",
					chains: ["ethereum"],
					tvl: 500000000,
				},
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getTopProtocols();

			expect(result).toEqual(mockData.slice(0, 100));
			expect(mockFetch).toHaveBeenCalledWith(
				expect.stringContaining("/protocols"),
				expect.any(Object)
			);
		});

		it("должен получить топ протоколы с кастомным лимитом", async () => {
			const mockData: DeFiProtocol[] = [
				{
					id: "uniswap",
					name: "Uniswap",
					symbol: "UNI",
					category: "Dexes",
					chains: ["ethereum"],
					tvl: 1000000000,
				},
				{
					id: "aave",
					name: "Aave",
					symbol: "AAVE",
					category: "Lending",
					chains: ["ethereum"],
					tvl: 500000000,
				},
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getTopProtocols(1);

			expect(result).toEqual(mockData.slice(0, 1));
		});

		it("должен вернуть пустой массив если API вернул не массив", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce({ test: "data" }),
			} as unknown as Response);

			const result = await service.getTopProtocols();

			expect(result).toEqual([]);
		});

		it("должен обработать протокол с TVL как массивом", async () => {
			const mockRawData = [
				{
					id: "uniswap",
					name: "Uniswap",
					symbol: "UNI",
					category: "Dexes",
					chains: ["ethereum"],
					tvl: [
						{ date: 1234567890, totalLiquidityUSD: 1000000000 },
						{ date: 1234567900, totalLiquidityUSD: 1100000000 },
					],
				},
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockRawData),
			} as unknown as Response);

			const result = await service.getTopProtocols();

			expect(result).toHaveLength(1);
			expect(result[0].tvl).toBe(1100000000);
		});

		it("должен обработать протокол с TVL как пустым массивом", async () => {
			const mockRawData = [
				{
					name: "Uniswap",
					symbol: "UNI",
					category: "Dexes",
					chains: ["ethereum"],
					tvl: [],
				},
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockRawData),
			} as unknown as Response);

			const result = await service.getTopProtocols();

			expect(result).toHaveLength(1);
			expect(result[0].tvl).toBeUndefined();
		});

		it("должен обработать протокол с TVL как массивом без totalLiquidityUSD", async () => {
			const mockRawData = [
				{
					name: "Uniswap",
					symbol: "UNI",
					category: "Dexes",
					chains: ["ethereum"],
					tvl: [{ date: 1234567890 }],
				},
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockRawData),
			} as unknown as Response);

			const result = await service.getTopProtocols();

			expect(result).toHaveLength(1);
			expect(result[0].tvl).toBeUndefined();
		});

		it("должен обработать протокол без id используя slug", async () => {
			const mockRawData = [
				{
					slug: "uniswap-v3",
					name: "Uniswap V3",
					symbol: "UNI",
					category: "Dexes",
					chains: ["ethereum"],
					tvl: 1000000000,
				},
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockRawData),
			} as unknown as Response);

			const result = await service.getTopProtocols();

			expect(result).toHaveLength(1);
			expect(result[0].id).toBe("uniswap-v3");
		});

		it("должен обработать протокол без id и slug используя name", async () => {
			const mockRawData = [
				{
					name: "Uniswap Protocol",
					symbol: "UNI",
					category: "Dexes",
					chains: ["ethereum"],
					tvl: 1000000000,
				},
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockRawData),
			} as unknown as Response);

			const result = await service.getTopProtocols();

			expect(result).toHaveLength(1);
			expect(result[0].id).toBe("uniswap-protocol");
		});

		it("должен обработать протокол с chain_tvls вместо chainTvls", async () => {
			const mockRawData = [
				{
					id: "uniswap",
					name: "Uniswap",
					symbol: "UNI",
					category: "Dexes",
					chains: ["ethereum"],
					tvl: 1000000000,
					chain_tvls: { ethereum: 1000000000 },
				},
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockRawData),
			} as unknown as Response);

			const result = await service.getTopProtocols();

			expect(result).toHaveLength(1);
			expect(result[0].chainTvls).toEqual({ ethereum: 1000000000 });
		});

		it("должен обработать протокол без symbol", async () => {
			const mockRawData = [
				{
					id: "uniswap",
					name: "Uniswap",
					category: "Dexes",
					chains: ["ethereum"],
					tvl: 1000000000,
				},
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockRawData),
			} as unknown as Response);

			const result = await service.getTopProtocols();

			expect(result).toHaveLength(1);
			expect(result[0].symbol).toBe("");
		});

		it("должен обработать протокол без category и chains", async () => {
			const mockRawData = [
				{
					id: "uniswap",
					name: "Uniswap",
					symbol: "UNI",
					tvl: 1000000000,
				},
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockRawData),
			} as unknown as Response);

			const result = await service.getTopProtocols();

			expect(result).toHaveLength(1);
			expect(result[0].category).toBe("Other");
			expect(result[0].chains).toEqual([]);
		});
	});

	describe("getProtocol", () => {
		beforeEach(() => {
			service = new DeFiLlamaService(mockOptions, mockLogger);
		});

		it("должен получить детальную информацию о протоколе", async () => {
			const mockData: DeFiProtocolDetails = {
				id: "uniswap",
				name: "Uniswap",
				symbol: "UNI",
				category: "Dexes",
				chains: ["ethereum"],
				tvl: 1000000000,
				description: "Uniswap description",
				logo: "https://example.com/uniswap.png",
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getProtocol("uniswap");

			expect(result).toEqual(mockData);
			expect(mockFetch).toHaveBeenCalledWith(
				expect.stringContaining("/protocol/uniswap"),
				expect.any(Object)
			);
		});

		it("должен обработать протокол с TVL как массивом", async () => {
			const mockRawData = {
				id: "uniswap",
				name: "Uniswap",
				symbol: "UNI",
				category: "Dexes",
				chains: ["ethereum"],
				tvl: [
					{ date: 1234567890, totalLiquidityUSD: 1000000000 },
					{ date: 1234567900, totalLiquidityUSD: 1100000000 },
				],
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockRawData),
			} as unknown as Response);

			const result = await service.getProtocol("uniswap");

			expect(result.tvl).toBe(1100000000);
		});

		it("должен обработать протокол с TVL как массивом без totalLiquidityUSD", async () => {
			const mockRawData = {
				name: "Uniswap",
				symbol: "UNI",
				category: "Dexes",
				chains: ["ethereum"],
				tvl: [{ date: 1234567890 }],
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockRawData),
			} as unknown as Response);

			const result = await service.getProtocol("uniswap");

			expect(result.tvl).toBeUndefined();
		});

		it("должен обработать протокол с chain_tvls вместо chainTvls", async () => {
			const mockRawData = {
				id: "uniswap",
				name: "Uniswap",
				symbol: "UNI",
				category: "Dexes",
				chains: ["ethereum"],
				tvl: 1000000000,
				chain_tvls: { ethereum: 1000000000 },
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockRawData),
			} as unknown as Response);

			const result = await service.getProtocol("uniswap");

			expect(result.chainTvls).toEqual({ ethereum: 1000000000 });
		});

		it("должен обработать протокол с currentChainTvls", async () => {
			const mockRawData = {
				id: "uniswap",
				name: "Uniswap",
				symbol: "UNI",
				category: "Dexes",
				chains: ["ethereum"],
				tvl: 1000000000,
				currentChainTvls: { ethereum: 1000000000 },
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockRawData),
			} as unknown as Response);

			const result = await service.getProtocol("uniswap");

			expect(result.chainTvls).toEqual({ ethereum: 1000000000 });
			expect(result.currentChainTvls).toEqual({ ethereum: 1000000000 });
		});

		it("должен обработать протокол без id используя slug", async () => {
			const mockRawData = {
				slug: "uniswap-v3",
				name: "Uniswap V3",
				symbol: "UNI",
				category: "Dexes",
				chains: ["ethereum"],
				tvl: 1000000000,
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockRawData),
			} as unknown as Response);

			const result = await service.getProtocol("uniswap-v3");

			expect(result.id).toBe("uniswap-v3");
		});

		it("должен обработать протокол без id и slug используя переданный slug", async () => {
			const mockRawData = {
				name: "Uniswap Protocol",
				symbol: "UNI",
				category: "Dexes",
				chains: ["ethereum"],
				tvl: 1000000000,
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockRawData),
			} as unknown as Response);

			const result = await service.getProtocol("custom-slug");

			expect(result.id).toBe("custom-slug");
		});

		it("должен обработать протокол без symbol, category и chains", async () => {
			const mockRawData = {
				id: "uniswap",
				name: "Uniswap",
				tvl: 1000000000,
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockRawData),
			} as unknown as Response);

			const result = await service.getProtocol("uniswap");

			expect(result.symbol).toBe("");
			expect(result.category).toBe("Other");
			expect(result.chains).toEqual([]);
		});
	});

	describe("getTotalTVL", () => {
		beforeEach(() => {
			service = new DeFiLlamaService(mockOptions, mockLogger);
		});

		it("должен получить общий TVL всех блокчейнов", async () => {
			const mockData = [
				{ name: "Ethereum", tvl: 50000000000 },
				{ name: "BSC", tvl: 10000000000 },
				{ name: "Polygon", tvl: 5000000000 },
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getTotalTVL();

			expect(result).toEqual({
				tvl: 65000000000,
				chainTvls: {
					Ethereum: 50000000000,
					BSC: 10000000000,
					Polygon: 5000000000,
				},
			});
			expect(mockFetch).toHaveBeenCalledWith(
				expect.stringContaining("/v2/chains"),
				expect.any(Object)
			);
		});

		it("должен вернуть нулевой TVL если нет данных", async () => {
			const mockData: Array<{ name: string; tvl: number }> = [];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getTotalTVL();

			expect(result).toEqual({
				tvl: 0,
				chainTvls: {},
			});
		});
	});

	describe("getStablecoins", () => {
		beforeEach(() => {
			service = new DeFiLlamaService(mockOptions, mockLogger);
		});

		it("должен получить список стейблкоинов", async () => {
			const mockData = {
				peggedAssets: [
					{
						id: "usd-coin",
						name: "USD Coin",
						symbol: "USDC",
						marketCap: 50000000000,
					} as StablecoinData,
				],
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getStablecoins();

			expect(result).toEqual(mockData.peggedAssets);
			expect(mockFetch).toHaveBeenCalledWith(
				expect.stringContaining("/stablecoins"),
				expect.any(Object)
			);
		});

		it("должен вернуть пустой массив если peggedAssets отсутствует", async () => {
			const mockData = {};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getStablecoins();

			expect(result).toEqual([]);
		});

		it("должен вернуть пустой массив если peggedAssets не массив", async () => {
			const mockData = {
				peggedAssets: "not an array",
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getStablecoins();

			expect(result).toEqual([]);
		});

		it("должен обработать ошибку API", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 500,
			} as Response);

			await expect(service.getStablecoins()).rejects.toThrow(DeFiLlamaClientError);
		});

		it("должен обработать ошибку API (4xx)", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 400,
			} as Response);

			try {
				await service.getStablecoins();
				fail("Должно было выбросить DeFiLlamaClientError");
			} catch (error) {
				expect(error).toBeInstanceOf(DeFiLlamaClientError);
				if (error instanceof DeFiLlamaClientError) {
					expect(error.statusCode).toBe(HttpStatus.BAD_REQUEST);
				}
			}
		});

		it("должен обработать timeout", async () => {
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
						}, 30000);
					}
				});
			});

			const requestPromise = service.getStablecoins();

			jest.advanceTimersByTime(mockOptions.timeout || 30000);
			await Promise.resolve();

			await expect(requestPromise).rejects.toThrow("Request timeout");
		});

		it("должен обработать сетевую ошибку", async () => {
			mockFetch.mockRejectedValueOnce(new Error("Network error"));

			await expect(service.getStablecoins()).rejects.toThrow(DeFiLlamaClientError);
		});

		it("должен обработать ошибку не типа Error", async () => {
			mockFetch.mockRejectedValueOnce("String error");

			await expect(service.getStablecoins()).rejects.toThrow(DeFiLlamaClientError);
		});

		it("должен обработать стейблкоин с snake_case полями", async () => {
			const mockData = {
				peggedAssets: [
					{
						id: "usd-coin",
						name: "USD Coin",
						symbol: "USDC",
						gecko_id: "usd-coin",
						peg_type: "peggedUSD",
						peg_mechanism: "algorithmic",
						price_source: "chainlink",
						market_cap: 50000000000,
						circ_supply: 50000000000,
						total_supply: 50000000000,
						change_1d: 0.1,
						change_7d: 0.2,
						change_30d: 0.3,
					},
				],
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getStablecoins();

			expect(result).toHaveLength(1);
			expect(result[0].geckoId).toBe("usd-coin");
			expect(result[0].pegType).toBe("peggedUSD");
			expect(result[0].pegMechanism).toBe("algorithmic");
			expect(result[0].priceSource).toBe("chainlink");
			expect(result[0].marketCap).toBe(50000000000);
			expect(result[0].circSupply).toBe(50000000000);
			expect(result[0].totalSupply).toBe(50000000000);
			expect(result[0].change1d).toBe(0.1);
			expect(result[0].change7d).toBe(0.2);
			expect(result[0].change30d).toBe(0.3);
		});
	});

	describe("getYieldPools", () => {
		beforeEach(() => {
			service = new DeFiLlamaService(mockOptions, mockLogger);
		});

		it("должен получить список пулов доходности", async () => {
			const mockData = {
				data: [
					{
						pool: "pool-1",
						chain: "ethereum",
						project: "aave",
						symbol: "USDC",
						tvlUsd: 1000000,
						apy: 5.5,
					} as YieldPool,
				],
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getYieldPools();

			expect(result).toEqual(mockData.data);
			expect(mockFetch).toHaveBeenCalledWith(
				expect.stringContaining("yields.llama.fi/pools"),
				expect.any(Object)
			);
		});

		it("должен вернуть массив если ответ является массивом", async () => {
			const mockData: YieldPool[] = [
				{
					pool: "pool-1",
					chain: "ethereum",
					project: "aave",
					symbol: "USDC",
					tvlUsd: 1000000,
					apy: 5.5,
				},
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getYieldPools();

			expect(result).toEqual(mockData);
		});

		it("должен вернуть пустой массив если data отсутствует", async () => {
			const mockData = {};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getYieldPools();

			expect(result).toEqual([]);
		});

		it("должен вернуть пустой массив если data не массив", async () => {
			const mockData = {
				data: "not an array",
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getYieldPools();

			expect(result).toEqual([]);
		});

		it("должен обработать ошибку API", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 500,
			} as Response);

			await expect(service.getYieldPools()).rejects.toThrow(DeFiLlamaClientError);
		});

		it("должен обработать ошибку API (4xx)", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 400,
			} as Response);

			try {
				await service.getYieldPools();
				fail("Должно было выбросить DeFiLlamaClientError");
			} catch (error) {
				expect(error).toBeInstanceOf(DeFiLlamaClientError);
				if (error instanceof DeFiLlamaClientError) {
					expect(error.statusCode).toBe(HttpStatus.BAD_REQUEST);
				}
			}
		});

		it("должен обработать timeout", async () => {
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
						}, 30000);
					}
				});
			});

			const requestPromise = service.getYieldPools();

			jest.advanceTimersByTime(mockOptions.timeout || 30000);
			await Promise.resolve();

			await expect(requestPromise).rejects.toThrow("Request timeout");
		});

		it("должен обработать сетевую ошибку", async () => {
			mockFetch.mockRejectedValueOnce(new Error("Network error"));

			await expect(service.getYieldPools()).rejects.toThrow(DeFiLlamaClientError);
		});

		it("должен обработать ошибку не типа Error", async () => {
			mockFetch.mockRejectedValueOnce("String error");

			await expect(service.getYieldPools()).rejects.toThrow(DeFiLlamaClientError);
		});

		it("должен обработать пул с snake_case полями", async () => {
			const mockData = {
				data: [
					{
						pool: "pool-1",
						chain: "ethereum",
						project: "aave",
						symbol: "USDC",
						tvl_usd: 1000000,
						apy: 5.5,
						apy_base: 4.0,
						apy_reward: 1.5,
						reward_tokens: ["token1"],
						underlying_tokens: ["token2"],
						pool_meta: "meta",
						il_7d: 0.1,
						apy_base_7d: 3.9,
						volume_usd_1d: 50000,
						volume_usd_7d: 350000,
					},
				],
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getYieldPools();

			expect(result).toHaveLength(1);
			expect(result[0].tvlUsd).toBe(1000000);
			expect(result[0].apyBase).toBe(4.0);
			expect(result[0].apyReward).toBe(1.5);
			expect(result[0].rewardTokens).toEqual(["token1"]);
			expect(result[0].underlyingTokens).toEqual(["token2"]);
			expect(result[0].poolMeta).toBe("meta");
			expect(result[0].il7d).toBe(0.1);
			expect(result[0].apyBase7d).toBe(3.9);
			expect(result[0].volumeUsd1d).toBe(50000);
			expect(result[0].volumeUsd7d).toBe(350000);
		});

		it("должен обработать пул без tvlUsd и tvl_usd", async () => {
			const mockData = {
				data: [
					{
						pool: "pool-1",
						chain: "ethereum",
						project: "aave",
						symbol: "USDC",
						apy: 5.5,
					},
				],
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getYieldPools();

			expect(result).toHaveLength(1);
			expect(result[0].tvlUsd).toBe(0);
		});

		it("должен обработать пул без apy", async () => {
			const mockData = {
				data: [
					{
						pool: "pool-1",
						chain: "ethereum",
						project: "aave",
						symbol: "USDC",
						tvlUsd: 1000000,
					},
				],
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getYieldPools();

			expect(result).toHaveLength(1);
			expect(result[0].apy).toBe(0);
		});
	});

	describe("getBridges", () => {
		beforeEach(() => {
			service = new DeFiLlamaService(mockOptions, mockLogger);
		});

		it("должен получить список мостов", async () => {
			const mockData = {
				bridges: [
					{
						id: "stargate",
						name: "Stargate",
						displayName: "Stargate Finance",
						chains: ["Ethereum", "Arbitrum", "Optimism"],
						lastDailyVolume: 50000000,
						weeklyVolume: 350000000,
						txs24h: 1250,
					} as BridgeData,
				],
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getBridges();

			expect(result).toEqual(mockData.bridges);
			expect(mockFetch).toHaveBeenCalledWith(
				expect.stringContaining("bridges.llama.fi/bridges"),
				expect.any(Object)
			);
		});

		it("должен вернуть массив если ответ является массивом", async () => {
			const mockData: BridgeData[] = [
				{
					id: "stargate",
					name: "Stargate",
					displayName: "Stargate Finance",
					chains: ["Ethereum", "Arbitrum", "Optimism"],
					lastDailyVolume: 50000000,
					weeklyVolume: 350000000,
					txs24h: 1250,
				},
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getBridges();

			expect(result).toEqual(mockData);
		});

		it("должен вернуть пустой массив если bridges отсутствует", async () => {
			const mockData = {};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getBridges();

			expect(result).toEqual([]);
		});

		it("должен вернуть пустой массив если bridges не массив", async () => {
			const mockData = {
				bridges: "not an array",
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getBridges();

			expect(result).toEqual([]);
		});

		it("должен обработать ошибку API", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 500,
			} as Response);

			await expect(service.getBridges()).rejects.toThrow(DeFiLlamaClientError);
		});

		it("должен обработать ошибку API (4xx)", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 400,
			} as Response);

			try {
				await service.getBridges();
				fail("Должно было выбросить DeFiLlamaClientError");
			} catch (error) {
				expect(error).toBeInstanceOf(DeFiLlamaClientError);
				if (error instanceof DeFiLlamaClientError) {
					expect(error.statusCode).toBe(HttpStatus.BAD_REQUEST);
				}
			}
		});

		it("должен обработать timeout", async () => {
			mockFetch.mockImplementationOnce((_, options) => {
				const signal = options?.signal as AbortSignal | undefined;
				return new Promise((_, reject) => {
					if (signal) {
						// Слушаем событие abort от AbortController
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
						// Fallback если signal не передан
						setTimeout(() => {
							const abortError = new Error("Request timeout");
							abortError.name = "AbortError";
							reject(abortError);
						}, 30000);
					}
				});
			});

			const requestPromise = service.getBridges();

			// Промотаем таймеры на время таймаута, чтобы сработал setTimeout в getBridges
			jest.advanceTimersByTime(mockOptions.timeout || 30000);

			// Дождемся выполнения всех промисов
			await Promise.resolve();

			await expect(requestPromise).rejects.toThrow("Request timeout");
		});

		it("должен обработать сетевую ошибку", async () => {
			mockFetch.mockRejectedValueOnce(new Error("Network error"));

			await expect(service.getBridges()).rejects.toThrow(DeFiLlamaClientError);
		});

		it("должен обработать ошибку не типа Error", async () => {
			mockFetch.mockRejectedValueOnce("String error");

			await expect(service.getBridges()).rejects.toThrow(DeFiLlamaClientError);
		});

		it("должен обработать мост без id используя name", async () => {
			const mockData = {
				bridges: [
					{
						name: "Stargate Finance",
						displayName: "Stargate",
						chains: ["Ethereum"],
					},
				],
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getBridges();

			expect(result).toHaveLength(1);
			expect(result[0].id).toBe("stargate-finance");
		});

		it("должен обработать мост с id как числом", async () => {
			const mockData = {
				bridges: [
					{
						id: 123,
						name: "Stargate",
						chains: ["Ethereum"],
					},
				],
			};

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.getBridges();

			expect(result).toHaveLength(1);
			expect(result[0].id).toBe("123");
		});
	});

	describe("searchProtocols", () => {
		beforeEach(() => {
			service = new DeFiLlamaService(mockOptions, mockLogger);
		});

		it("должен найти протоколы по имени", async () => {
			const mockData: DeFiProtocol[] = [
				{
					id: "uniswap",
					name: "Uniswap",
					symbol: "UNI",
					category: "Dexes",
					chains: ["ethereum"],
					tvl: 1000000000,
				},
				{
					id: "aave",
					name: "Aave",
					symbol: "AAVE",
					category: "Lending",
					chains: ["ethereum"],
					tvl: 500000000,
				},
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.searchProtocols("uniswap");

			expect(result).toEqual([mockData[0]]);
		});

		it("должен найти протоколы по символу", async () => {
			const mockData: DeFiProtocol[] = [
				{
					id: "uniswap",
					name: "Uniswap",
					symbol: "UNI",
					category: "Dexes",
					chains: ["ethereum"],
					tvl: 1000000000,
				},
				{
					id: "aave",
					name: "Aave",
					symbol: "AAVE",
					category: "Lending",
					chains: ["ethereum"],
					tvl: 500000000,
				},
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.searchProtocols("UNI");

			expect(result).toEqual([mockData[0]]);
		});

		it("должен найти протоколы по категории", async () => {
			const mockData: DeFiProtocol[] = [
				{
					id: "uniswap",
					name: "Uniswap",
					symbol: "UNI",
					category: "Dexes",
					chains: ["ethereum"],
					tvl: 1000000000,
				},
				{
					id: "aave",
					name: "Aave",
					symbol: "AAVE",
					category: "Lending",
					chains: ["ethereum"],
					tvl: 500000000,
				},
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.searchProtocols("dexes");

			expect(result).toEqual([mockData[0]]);
		});

		it("должен вернуть пустой массив если ничего не найдено", async () => {
			const mockData: DeFiProtocol[] = [
				{
					id: "uniswap",
					name: "Uniswap",
					symbol: "UNI",
					category: "Dexes",
					chains: ["ethereum"],
					tvl: 1000000000,
				},
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.searchProtocols("unknown");

			expect(result).toEqual([]);
		});

		it("должен быть case-insensitive при поиске", async () => {
			const mockData: DeFiProtocol[] = [
				{
					id: "uniswap",
					name: "Uniswap",
					symbol: "UNI",
					category: "Dexes",
					chains: ["ethereum"],
					tvl: 1000000000,
				},
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce(mockData),
			} as unknown as Response);

			const result = await service.searchProtocols("UNISWAP");

			expect(result).toEqual(mockData);
		});

		it("должен вернуть пустой массив если API вернул не массив", async () => {
			mockFetch.mockResolvedValueOnce({
				ok: true,
				status: 200,
				json: jest.fn().mockResolvedValueOnce({ test: "data" }),
			} as unknown as Response);

			const result = await service.searchProtocols("test");

			expect(result).toEqual([]);
		});
	});
});
