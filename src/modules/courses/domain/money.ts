import { InvalidPriceError } from './course-errors';

/**
 * Value object: an amount of money in a currency. Zero is valid (free courses).
 * Stored in cents so arithmetic and comparison never suffer from floating point. Immutable; equal by value.
 */
export class Money {
  private constructor(
    readonly cents: number,
    readonly currency: string,
  ) {}

  /** From a decimal amount such as 19.99: at least 0, at most two decimals; currency in ISO 4217 format (USD). */
  static create(amount: number, currency: string): Money {
    const cents = Math.round(amount * 100);
    if (!Number.isFinite(amount) || amount < 0 || Math.abs(amount * 100 - cents) > 1e-6) {
      throw new InvalidPriceError('A price must be an amount of at least 0 with at most two decimals');
    }
    return new Money(cents, Money.checkCurrency(currency));
  }

  /** From a stored amount in cents. */
  static fromCents(cents: number, currency: string): Money {
    if (!Number.isSafeInteger(cents) || cents < 0) {
      throw new InvalidPriceError('A price must be an amount of at least 0');
    }
    return new Money(cents, Money.checkCurrency(currency));
  }

  private static checkCurrency(currency: string): string {
    if (!/^[A-Z]{3}$/.test(currency)) {
      throw new InvalidPriceError('A currency must be a three-letter ISO 4217 code in uppercase, such as USD');
    }
    return currency;
  }

  get amount(): number {
    return this.cents / 100;
  }

  equals(other: Money): boolean {
    return this.cents === other.cents && this.currency === other.currency;
  }
}
