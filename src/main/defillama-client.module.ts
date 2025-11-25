import { LoggerService } from "@makebelieve21213-packages/logger";
import { Module, Global, DynamicModule, Provider } from "@nestjs/common";
import DeFiLlamaService from "src/main/defillama-client.service";
import {
	DeFiLlamaModuleOptions,
	DeFiLlamaModuleAsyncOptions,
} from "src/types/module-options.interface";
import { DEFILLAMA_CLIENT_OPTIONS } from "src/utils/injection-keys";

// Глобальный модуль для DeFiLlama API клиента
@Global()
@Module({})
export default class DeFiLlamaModule {
	// Регистрация модуля с динамическими опциями через useFactory
	static forRootAsync<T extends unknown[]>(options: DeFiLlamaModuleAsyncOptions<T>): DynamicModule {
		const providers: Provider[] = [
			{
				provide: DEFILLAMA_CLIENT_OPTIONS,
				useFactory: options.useFactory,
				inject: options.inject || [],
			},
			{
				provide: DeFiLlamaService,
				useFactory: (
					moduleOptions: DeFiLlamaModuleOptions,
					logger: LoggerService
				): DeFiLlamaService => {
					return new DeFiLlamaService(moduleOptions, logger);
				},
				inject: [DEFILLAMA_CLIENT_OPTIONS, LoggerService],
			},
		];

		return {
			module: DeFiLlamaModule,
			imports: options.imports || [],
			providers,
			exports: [DeFiLlamaService],
		};
	}
}
