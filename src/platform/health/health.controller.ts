import { Controller, Get, HttpStatus, Res, ServiceUnavailableException } from '@nestjs/common';
import { HealthCheckService, type HealthCheckResult, TypeOrmHealthIndicator } from '@nestjs/terminus';
import { InjectDataSource } from '@nestjs/typeorm';
import type { Response } from 'express';
import { DataSource } from 'typeorm';
import { HEALTH_DATA_SOURCE } from './health-data-source';

/** Limit for each dependency check (specs/platform/health). The whole response must take less than 2000 ms. */
export const DEPENDENCY_CHECK_TIMEOUT_MS = 1500;

export type DependencyStatus = 'up' | 'down';

export interface HealthReport {
  status: 'ok' | 'error';
  details: Record<string, { status: DependencyStatus }>;
}

/**
 * GET /health: reports whether the service can handle requests, including its critical dependencies.
 *
 * The response is a status report, not a request error, so it does not use the Problem Details format.
 * It only exposes the status of each dependency: messages from drivers can contain hosts or credentials.
 */
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly database: TypeOrmHealthIndicator,
    @InjectDataSource(HEALTH_DATA_SOURCE) private readonly healthDataSource: DataSource,
  ) {}

  @Get()
  async check(@Res({ passthrough: true }) response: Response): Promise<HealthReport> {
    try {
      const result = await this.health.check([() => this.database.pingCheck('database', { connection: this.healthDataSource }).withTimeout(DEPENDENCY_CHECK_TIMEOUT_MS)]);
      return toHealthReport(result);
    } catch (error) {
      if (!(error instanceof ServiceUnavailableException)) {
        throw error;
      }
      response.status(HttpStatus.SERVICE_UNAVAILABLE);
      return toHealthReport(error.getResponse() as HealthCheckResult);
    }
  }
}

function toHealthReport(result: HealthCheckResult): HealthReport {
  const details = Object.fromEntries(
    Object.entries(result.details).map(([dependency, detail]): [string, { status: DependencyStatus }] => [dependency, { status: detail.status === 'up' ? 'up' : 'down' }]),
  );
  return { status: result.status === 'ok' ? 'ok' : 'error', details };
}
