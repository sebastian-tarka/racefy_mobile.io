import { shouldLog, type LoggerConfig } from '../../config/logger.config';
import { installGlobalErrorLogging } from '../globalErrorLogging';
import { logger } from '../logger';

jest.mock('../logger', () => ({ logger: { error: jest.fn() } }));

const production: LoggerConfig = {
  enabled: true,
  level: 'warn',
  persist: true,
  maxEntries: 10,
  categories: ['gps', 'activity'],
  consoleOutput: false,
};

describe('production logging', () => {
  it('keeps errors of every category and still narrows warnings', () => {
    expect(shouldLog(production, 'error', 'general')).toBe(true);
    expect(shouldLog(production, 'error', 'auth')).toBe(true);
    expect(shouldLog(production, 'warn', 'general')).toBe(false);
  });

  it('logs uncaught errors and rejections, then hands on to the previous handler', () => {
    const previous = jest.fn();
    let handler: (error: unknown, isFatal?: boolean) => void = previous;
    let onUnhandled: (id: number, error: unknown) => void = () => {};
    installGlobalErrorLogging(
      {
        ErrorUtils: {
          getGlobalHandler: () => handler,
          setGlobalHandler: (next) => {
            handler = next;
          },
        },
        HermesInternal: {
          enablePromiseRejectionTracker: (options) => {
            onUnhandled = options.onUnhandled;
          },
        },
      },
      false,
    );
    const error = new Error('boom');

    handler(error, true);
    onUnhandled(1, 'nope');

    expect(previous).toHaveBeenCalledWith(error, true);
    expect(logger.error).toHaveBeenCalledWith(
      'general',
      'Uncaught error',
      expect.objectContaining({ message: 'Error: boom', isFatal: true }),
    );
    expect(logger.error).toHaveBeenCalledWith('general', 'Unhandled promise rejection', {
      message: 'nope',
    });
  });
});
