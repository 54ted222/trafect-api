import type { LoggerService, LogLevel } from '@nestjs/common';

export class SimpleLogger implements LoggerService {
  private logLevels?: Set<LogLevel>;
  private readonly colorReset = '\x1b[0m';
  private readonly levelColors: Record<string, string> = {
    LOG: '\x1b[32m',
    ERROR: '\x1b[31m',
    WARN: '\x1b[33m',
    DEBUG: '\x1b[36m',
    VERBOSE: '\x1b[35m',
  };
  private readonly contextColor = '\x1b[2m';
  private readonly messageColors: Record<string, string> = {
    ERROR: '\x1b[31m',
  };

  setLogLevels(levels: LogLevel[]) {
    this.logLevels = new Set(levels);
  }

  log(message: unknown, context?: string) {
    if (!this.isLevelEnabled('log')) return;
    console.log(this.format('LOG', message, context));
  }

  error(message: unknown, trace?: string, context?: string) {
    if (!this.isLevelEnabled('error')) return;
    const output = this.format('ERROR', message, context);
    if (trace) {
      console.error(`${output}\n${trace}`);
      return;
    }
    console.error(output);
  }

  warn(message: unknown, context?: string) {
    if (!this.isLevelEnabled('warn')) return;
    console.warn(this.format('WARN', message, context));
  }

  debug(message: unknown, context?: string) {
    if (!this.isLevelEnabled('debug')) return;
    console.debug(this.format('DEBUG', message, context));
  }

  verbose(message: unknown, context?: string) {
    if (!this.isLevelEnabled('verbose')) return;
    console.log(this.format('VERBOSE', message, context));
  }

  private isLevelEnabled(level: LogLevel) {
    return !this.logLevels || this.logLevels.has(level);
  }

  private format(level: string, message: unknown, context?: string) {
    const text = this.stringify(message);
    const contextPart = context
      ? ` ${this.contextColor}[${context}]${this.colorReset}`
      : '';
    const color = this.levelColors[level] ?? '';
    const reset = color ? this.colorReset : '';
    const messageColor = this.messageColors[level] ?? '';
    const messageReset = messageColor ? this.colorReset : '';
    const messagePart = `${messageColor}${text}${messageReset}`;
    return `${color}${level}${reset}${contextPart} ${messagePart}`.trim();
  }

  private stringify(message: unknown) {
    if (message instanceof Error) return message.message;
    if (typeof message === 'string') return message;
    try {
      return JSON.stringify(message);
    } catch {
      return String(message);
    }
  }
}
