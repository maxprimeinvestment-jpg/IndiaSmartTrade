import { DynamicModule, Global, Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MARKET_PROVIDER_TOKEN } from './market-provider.token';
import { MarketController } from './market.controller';
import { MarketService } from './market.service';
import { MockMarketProvider } from './providers/mock.provider';
import { TwelveDataMarketProvider } from './providers/twelvedata.provider';

const bootLogger = new Logger('MarketDataModule');

function pickProvider(config: ConfigService) {
  const provider = (config.get<string>('MARKET_PROVIDER') ?? 'mock').toLowerCase();
  if (provider === 'twelvedata' || provider === 'twelve_data') {
    if (!config.get<string>('MARKET_API_KEY')) {
      bootLogger.warn('MARKET_PROVIDER=twelvedata but MARKET_API_KEY missing — falling back to mock');
      return MockMarketProvider;
    }
    bootLogger.log('Using Twelve Data live forex feed');
    return TwelveDataMarketProvider;
  }
  bootLogger.log('Using mock market simulator');
  return MockMarketProvider;
}

@Global()
@Module({})
export class MarketDataModule {
  static register(): DynamicModule {
    return {
      module: MarketDataModule,
      imports: [ConfigModule],
      controllers: [MarketController],
      providers: [
        {
          provide: MARKET_PROVIDER_TOKEN,
          inject: [ConfigService],
          useFactory: async (config: ConfigService) => {
            const ProviderClass = pickProvider(config);
            const instance = new ProviderClass(config);
            await instance.onModuleInit();
            return instance;
          },
        },
        MarketService,
      ],
      exports: [MARKET_PROVIDER_TOKEN, MarketService],
    };
  }
}
