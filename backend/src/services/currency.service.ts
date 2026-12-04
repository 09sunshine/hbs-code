import { logger } from "../config/logger.js";
import { cacheClient } from "../config/cache.js";

interface ExchangeRateCache {
  base: "USD";
  target: "HTG";
  rate: number;
  lastUpdated: number;
  source: string;
}

export class CurrencyService {
  // Official baseline fallback rate if all external live APIs are temporarily unreachable
  private static readonly FALLBACK_USD_TO_HTG = 131.25;
  private static readonly CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour TTL
  private static memoryCache: ExchangeRateCache | null = null;

  /**
   * Fetch the real-time USD -> HTG exchange rate from authoritative live exchange rate APIs.
   * Leverages multi-tier caching (Memory + Redis) to respond in < 1ms on repeat calls.
   */
  static async getUsdToHtgRate(): Promise<{ rate: number; source: string; lastUpdated: string }> {
    const now = Date.now();

    // 1. Check memory cache first (0.01ms response time)
    if (CurrencyService.memoryCache && now - CurrencyService.memoryCache.lastUpdated < CurrencyService.CACHE_TTL_MS) {
      return {
        rate: CurrencyService.memoryCache.rate,
        source: CurrencyService.memoryCache.source,
        lastUpdated: new Date(CurrencyService.memoryCache.lastUpdated).toISOString(),
      };
    }

    // 2. Check cache if available
    try {
      const cached = await cacheClient.get("currency:usd_to_htg");
      if (cached) {
        const parsed = JSON.parse(cached);
        CurrencyService.memoryCache = {
          base: "USD",
          target: "HTG",
          rate: parsed.rate,
          lastUpdated: parsed.lastUpdated || now,
          source: parsed.source || "in_memory_cache",
        };
        return {
          rate: parsed.rate,
          source: CurrencyService.memoryCache.source,
          lastUpdated: new Date(CurrencyService.memoryCache.lastUpdated).toISOString(),
        };
      }
    } catch {
      // Cache miss, proceed to live fetch
    }

    // 3. Fetch live rate from Primary Exchange Rate API
    let liveRate: number | null = null;
    let rateSource = "open.er-api.com";

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const response = await fetch("https://open.er-api.com/v6/latest/USD", {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const data: any = await response.json();
        if (data?.rates?.HTG && typeof data.rates.HTG === "number") {
          liveRate = Number(data.rates.HTG.toFixed(2));
          rateSource = "live_market_open_er_api";
        }
      }
    } catch (err: any) {
      logger.warn({ err: err.message }, "Primary exchange rate API failed. Trying fallback API...");
    }

    // 4. Secondary fallback API
    if (!liveRate) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3500);

        const response = await fetch("https://api.exchangerate-api.com/v4/latest/USD", {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        clearTimeout(timeoutId);

        if (response.ok) {
          const data: any = await response.json();
          if (data?.rates?.HTG && typeof data.rates.HTG === "number") {
            liveRate = Number(data.rates.HTG.toFixed(2));
            rateSource = "live_market_exchangerate_api";
          }
        }
      } catch (err: any) {
        logger.warn({ err: err.message }, "Secondary exchange rate API failed. Using baseline BRH fallback.");
      }
    }

    // 5. Use baseline fallback if external networks are offline
    const finalRate = liveRate || CurrencyService.FALLBACK_USD_TO_HTG;
    const finalSource = liveRate ? rateSource : "brh_reference_baseline";

    // 6. Update cache
    CurrencyService.memoryCache = {
      base: "USD",
      target: "HTG",
      rate: finalRate,
      lastUpdated: now,
      source: finalSource,
    };

    try {
      await cacheClient.set(
        "currency:usd_to_htg",
        JSON.stringify(CurrencyService.memoryCache),
        Math.floor(CurrencyService.CACHE_TTL_MS / 1000),
      );
    } catch {
      // Ignore cache write failure
    }

    logger.info({ rate: finalRate, source: finalSource }, "USD to HTG exchange rate updated");

    return {
      rate: finalRate,
      source: finalSource,
      lastUpdated: new Date(now).toISOString(),
    };
  }

  /**
   * Convert an authoritative USD amount to HTG using the validated real-time exchange rate.
   * Prevents client tampering by performing the calculation entirely server-side.
   */
  static async convertUsdToHtg(usdAmount: number): Promise<{
    amountUsd: number;
    amountHtg: number;
    exchangeRate: number;
    source: string;
    convertedAt: string;
  }> {
    if (!Number.isFinite(usdAmount) || usdAmount <= 0) {
      throw new Error("USD amount must be a finite number greater than zero.");
    }

    const { rate, source, lastUpdated } = await CurrencyService.getUsdToHtgRate();
    // Round to integer gourdes as local payment providers operate in integer gourdes
    const amountHtg = Math.round(usdAmount * rate);

    return {
      amountUsd: Number(usdAmount.toFixed(2)),
      amountHtg,
      exchangeRate: rate,
      source,
      convertedAt: lastUpdated,
    };
  }

  /**
   * Convert an authoritative amount from USD, EUR, or HTG into both USD and HTG server-side.
   */
  static async convertCurrencyToHtgAndUsd(
    amount: number,
    currency: "USD" | "HTG" | "EUR",
  ): Promise<{
    amountUsd: number;
    amountHtg: number;
    exchangeRate: number;
    source: string;
    convertedAt: string;
  }> {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error("Transaction amount must be a finite number greater than zero.");
    }

    const { rate, source, lastUpdated } = await CurrencyService.getUsdToHtgRate();

    if (currency === "HTG") {
      const amountHtg = Math.round(amount);
      const amountUsd = Number((amountHtg / rate).toFixed(2));
      return {
        amountUsd,
        amountHtg,
        exchangeRate: rate,
        source,
        convertedAt: lastUpdated,
      };
    }

    if (currency === "EUR") {
      // Conservative server-side EUR -> USD fallback (1.08 USD/EUR) or fetched live rate
      let eurToUsd = 1.08;
      try {
        const cached = await cacheClient.get("currency:eur_to_usd");
        if (cached) {
          const parsed = Number(cached);
          if (Number.isFinite(parsed) && parsed > 0) eurToUsd = parsed;
        } else {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 3000);
          const resp = await fetch("https://open.er-api.com/v6/latest/EUR", { signal: controller.signal });
          clearTimeout(timeoutId);
          if (resp.ok) {
            const json: any = await resp.json();
            if (typeof json?.rates?.USD === "number" && json.rates.USD > 0) {
              eurToUsd = json.rates.USD;
              await cacheClient.set("currency:eur_to_usd", String(eurToUsd), 3600).catch(() => {});
            }
          }
        }
      } catch {
        // Fallback to 1.08
      }
      const usdAmount = Number((amount * eurToUsd).toFixed(2));
      return CurrencyService.convertUsdToHtg(usdAmount);
    }

    return CurrencyService.convertUsdToHtg(amount);
  }
}

