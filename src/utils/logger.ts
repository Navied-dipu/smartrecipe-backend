import { config } from '../config';

type LogLevel = 'info' | 'warn' | 'error' | 'debug';

const COLORS: Record<LogLevel, string> = {
  info:  '\x1b[36m', // cyan
  warn:  '\x1b[33m', // yellow
  error: '\x1b[31m', // red
  debug: '\x1b[35m', // magenta
};
const RESET = '\x1b[0m';

function formatMessage(level: LogLevel, message: string, ...args: unknown[]): string {
  const timestamp = new Date().toISOString();
  const color = COLORS[level];
  const label = level.toUpperCase().padEnd(5);
  const extra = args.length ? ' ' + args.map((a) => JSON.stringify(a)).join(' ') : '';
  return `${color}[${timestamp}] [${label}]${RESET} ${message}${extra}`;
}

export const logger = {
  info(message: string, ...args: unknown[]): void {
    console.log(formatMessage('info', message, ...args));
  },

  warn(message: string, ...args: unknown[]): void {
    console.warn(formatMessage('warn', message, ...args));
  },

  error(message: string, ...args: unknown[]): void {
    console.error(formatMessage('error', message, ...args));
  },

  debug(message: string, ...args: unknown[]): void {
    if (config.isDev()) {
      console.debug(formatMessage('debug', message, ...args));
    }
  },
};
