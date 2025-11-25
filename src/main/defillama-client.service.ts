import { LoggerService } from "@makebelieve21213-packages/logger";
import { Injectable, Inject, HttpStatus } from "@nestjs/common";
import CoreService from "src/core/core.service";
import DeFiLlamaClientError from "src/errors/defillama-client.error";
import { DEFILLAMA_CLIENT_OPTIONS } from "src/utils/injection-keys";
import {
	transformRawProtocol,
	transformRawProtocolDetails,
	transformRawStablecoin,
	transformRawYieldPool,
	transformRawBridge,
} from "src/utils/transformers";

import type {
	DeFiProtocol,
	DeFiProtocolRaw,
	DeFiProtocolDetails,
	TVLData,
	StablecoinData,
	StablecoinDataRaw,
	YieldPool,
	YieldPoolRaw,
	BridgeData,
	BridgeDataRaw,
} from "src/types/api-types";
import type { DeFiLlamaModuleOptions } from "src/types/module-options.interface";

// Сервис для работы с DeFiLlama API
@Injectable()
export default class DeFiLlamaService extends CoreService {
	constructor(
		@Inject(DEFILLAMA_CLIENT_OPTIONS)
		protected readonly options: DeFiLlamaModuleOptions,
		protected readonly logger: LoggerService
	) {
		const baseUrl = options.baseUrl || "https://api.llama.fi";
		const timeout = options.timeout || 30000;

		super(baseUrl, timeout, logger);

		this.logger.setContext(DeFiLlamaService.name);
	}

	// Получает список топ DeFi протоколов с ограничением по количеству
	async getTopProtocols(limit = 100): Promise<DeFiProtocol[]> {
		// Запрашиваем сырые данные от API
		const rawProtocols = await this.makeRequest<DeFiProtocolRaw[]>("/protocols");

		if (!Array.isArray(rawProtocols)) {
			this.logger.warn(`DeFiLlama getTopProtocols: Expected array, got ${typeof rawProtocols}`);
			return [];
		}

		// Преобразуем сырые данные в наш формат
		const transformedProtocols = rawProtocols.map((raw) => transformRawProtocol(raw));

		return transformedProtocols.slice(0, limit);
	}

	// Получает детальную информацию о DeFi протоколе по его slug
	async getProtocol(slug: string): Promise<DeFiProtocolDetails> {
		// Запрашиваем сырые данные от API
		const rawProtocol = await this.makeRequest<DeFiProtocolRaw>(`/protocol/${slug}`);

		// Преобразуем сырые данные в наш формат
		return transformRawProtocolDetails(rawProtocol, slug);
	}

	// Получает общий TVL всех блокчейнов и разбивку по цепочкам
	async getTotalTVL(): Promise<TVLData> {
		const chains = await this.makeRequest<Array<{ name: string; tvl: number }>>("/v2/chains");

		const totalTvl = chains.reduce((sum, chain) => sum + chain.tvl, 0);
		const chainTvls: Record<string, number> = {};

		chains.forEach((chain) => {
			chainTvls[chain.name] = chain.tvl;
		});

		return { tvl: totalTvl, chainTvls };
	}

	// Получает список стейблкоинов с их метриками и данными по эмиссии
	async getStablecoins(): Promise<StablecoinData[]> {
		try {
			// DeFiLlama использует отдельный домен для stablecoins API
			const stablecoinsUrl = "https://stablecoins.llama.fi/stablecoins?includePrices=true";

			const controller = new AbortController();
			const timeoutId = setTimeout(() => controller.abort(), this.timeout);

			const response = await fetch(stablecoinsUrl, {
				method: "GET",
				headers: {
					"Content-Type": "application/json",
				},
				signal: controller.signal,
			});

			clearTimeout(timeoutId);

			if (!response.ok) {
				throw new DeFiLlamaClientError(
					`Stablecoins API error: ${response.status}`,
					response.status >= 500 ? HttpStatus.BAD_GATEWAY : HttpStatus.BAD_REQUEST
				);
			}

			const data = (await response.json()) as { peggedAssets: StablecoinDataRaw[] };
			const rawStablecoins = data.peggedAssets || [];

			if (!Array.isArray(rawStablecoins)) {
				this.logger.warn(`DeFiLlama getStablecoins: Expected array, got ${typeof rawStablecoins}`);
				return [];
			}

			// Преобразуем сырые данные в наш формат
			return rawStablecoins.map((raw) => transformRawStablecoin(raw));
		} catch (error: Error | unknown) {
			if (error instanceof DeFiLlamaClientError) {
				throw error;
			}

			if (error instanceof Error && error.name === "AbortError") {
				this.logger.error("Stablecoins API request timeout");
				throw new DeFiLlamaClientError("Request timeout", HttpStatus.REQUEST_TIMEOUT);
			}

			this.logger.error(
				`Failed to fetch stablecoins: ${error instanceof Error ? error.message : String(error)}`
			);
			throw new DeFiLlamaClientError(
				"Failed to fetch stablecoins",
				HttpStatus.BAD_GATEWAY,
				error instanceof Error ? error : undefined
			);
		}
	}

	// Получает список пулов доходности с информацией об APY и TVL
	async getYieldPools(): Promise<YieldPool[]> {
		try {
			// DeFiLlama использует отдельный домен для yields API
			const yieldsUrl = "https://yields.llama.fi/pools";

			const controller = new AbortController();
			const timeoutId = setTimeout(() => controller.abort(), this.timeout);

			const response = await fetch(yieldsUrl, {
				method: "GET",
				headers: {
					"Content-Type": "application/json",
				},
				signal: controller.signal,
			});

			clearTimeout(timeoutId);

			if (!response.ok) {
				throw new DeFiLlamaClientError(
					`Yields API error: ${response.status}`,
					response.status >= 500 ? HttpStatus.BAD_GATEWAY : HttpStatus.BAD_REQUEST
				);
			}

			const data = (await response.json()) as { data: YieldPoolRaw[] } | YieldPoolRaw[];

			// Обрабатываем два возможных формата ответа
			const rawPools = Array.isArray(data) ? data : data.data || [];

			if (!Array.isArray(rawPools)) {
				this.logger.warn(`DeFiLlama getYieldPools: Expected array, got ${typeof rawPools}`);
				return [];
			}

			// Преобразуем сырые данные в наш формат
			return rawPools.map((raw) => transformRawYieldPool(raw));
		} catch (error: Error | unknown) {
			if (error instanceof DeFiLlamaClientError) {
				throw error;
			}

			if (error instanceof Error && error.name === "AbortError") {
				this.logger.error("Yields API request timeout");
				throw new DeFiLlamaClientError("Request timeout", HttpStatus.REQUEST_TIMEOUT);
			}

			this.logger.error(
				`Failed to fetch yield pools: ${error instanceof Error ? error.message : String(error)}`
			);
			throw new DeFiLlamaClientError(
				"Failed to fetch yield pools",
				HttpStatus.BAD_GATEWAY,
				error instanceof Error ? error : undefined
			);
		}
	}

	// Выполняет поиск DeFi протоколов по имени, символу или категории
	async searchProtocols(query: string): Promise<DeFiProtocol[]> {
		// Запрашиваем сырые данные от API
		const rawProtocols = await this.makeRequest<DeFiProtocolRaw[]>("/protocols");

		if (!Array.isArray(rawProtocols)) {
			this.logger.warn(`DeFiLlama searchProtocols: Expected array, got ${typeof rawProtocols}`);
			return [];
		}

		// Преобразуем сырые данные в наш формат
		const transformedProtocols = rawProtocols.map((raw) => transformRawProtocol(raw));

		const lowerQuery = query.toLowerCase();
		return transformedProtocols.filter(
			(protocol) =>
				protocol.name.toLowerCase().includes(lowerQuery) ||
				protocol.symbol.toLowerCase().includes(lowerQuery) ||
				protocol.category.toLowerCase().includes(lowerQuery)
		);
	}

	// Получает список мостов с информацией об объемах трансферов
	async getBridges(): Promise<BridgeData[]> {
		try {
			// DeFiLlama использует отдельный домен для bridges API
			const bridgesUrl = "https://bridges.llama.fi/bridges?includeChains=true";

			const controller = new AbortController();
			const timeoutId = setTimeout(() => controller.abort(), this.timeout);

			const response = await fetch(bridgesUrl, {
				method: "GET",
				headers: {
					"Content-Type": "application/json",
				},
				signal: controller.signal,
			});

			clearTimeout(timeoutId);

			if (!response.ok) {
				throw new DeFiLlamaClientError(
					`Bridges API error: ${response.status}`,
					response.status >= 500 ? HttpStatus.BAD_GATEWAY : HttpStatus.BAD_REQUEST
				);
			}

			const data = (await response.json()) as { bridges: BridgeDataRaw[] } | BridgeDataRaw[];

			// Обрабатываем два возможных формата ответа
			const rawBridges = Array.isArray(data) ? data : data.bridges || [];

			if (!Array.isArray(rawBridges)) {
				this.logger.warn(`DeFiLlama getBridges: Expected array, got ${typeof rawBridges}`);
				return [];
			}

			// Преобразуем сырые данные в наш формат
			return rawBridges.map((raw) => transformRawBridge(raw));
		} catch (error: Error | unknown) {
			if (error instanceof DeFiLlamaClientError) {
				throw error;
			}

			if (error instanceof Error && error.name === "AbortError") {
				this.logger.error("Bridges API request timeout");
				throw new DeFiLlamaClientError("Request timeout", HttpStatus.REQUEST_TIMEOUT);
			}

			this.logger.error(
				`Failed to fetch bridges: ${error instanceof Error ? error.message : String(error)}`
			);
			throw new DeFiLlamaClientError(
				"Failed to fetch bridges",
				HttpStatus.BAD_GATEWAY,
				error instanceof Error ? error : undefined
			);
		}
	}
}
