# Changelog

Все значимые изменения в этом проекте будут документироваться в этом файле.

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.0.0/),
и этот проект придерживается [Semantic Versioning](https://semver.org/lang/ru/).

## [1.0.0] - 2025-11-25

### Добавлено
- Базовая функциональность DeFiLlama API клиента для NestJS
- NestJS модуль `DeFiLlamaModule` с поддержкой `forRootAsync`
- Сервис `DeFiLlamaService` для работы с DeFiLlama API
- Поддержка всех основных методов DeFiLlama API:
  - `getTopProtocols()` - получение списка топ DeFi протоколов
  - `getProtocol()` - получение детальной информации о DeFi протоколе
  - `getTotalTVL()` - получение общего TVL всех блокчейнов
  - `getStablecoins()` - получение списка стейблкоинов с метриками
  - `getYieldPools()` - получение списка пулов доходности
  - `searchProtocols()` - поиск DeFi протоколов
  - `getBridges()` - получение списка мостов
- Автоматическая трансформация данных из snake_case в camelCase
- Поддержка разных доменов API (api.llama.fi, stablecoins.llama.fi, yields.llama.fi, bridges.llama.fi)
- Конфигурируемые таймауты и базовый URL
- Полная типизация TypeScript с экспортируемыми типами
- 100% покрытие тестами
- Обработка ошибок с детальным логированием
- Интеграция с `@makebelieve21213-packages/logger`

### Документация
- Подробный README с примерами использования
- llms.txt для контекста ИИ агентов
- Инструкции по развертыванию в Docker
- Руководство по внесению вклада (CONTRIBUTING.md)
