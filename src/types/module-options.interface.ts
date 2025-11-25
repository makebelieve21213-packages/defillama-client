import type { InjectionToken, ModuleMetadata, OptionalFactoryDependency } from "@nestjs/common";

// Опции конфигурации для DeFiLlama Client модуля
export interface DeFiLlamaModuleOptions {
	/** Базовый URL API (по умолчанию https://api.llama.fi) */
	baseUrl?: string;
	/** Таймаут запросов в миллисекундах (по умолчанию 30000) */
	timeout?: number;
}

// Тип для функции фабрики с динамическими аргументами
type DeFiLlamaModuleOptionsFactory<T extends unknown[] = []> = (
	...args: T
) => Promise<DeFiLlamaModuleOptions> | DeFiLlamaModuleOptions;

// Асинхронные опции для динамической конфигурации модуля через useFactory
export interface DeFiLlamaModuleAsyncOptions<T extends unknown[] = []>
	extends Pick<ModuleMetadata, "imports"> {
	useFactory: DeFiLlamaModuleOptionsFactory<T>;
	inject?: (InjectionToken | OptionalFactoryDependency)[];
}
