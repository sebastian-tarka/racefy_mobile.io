import { logger } from './logger';

type ErrorHandler = (error: unknown, isFatal?: boolean) => void;

interface Runtime {
  ErrorUtils?: {
    getGlobalHandler: () => ErrorHandler;
    setGlobalHandler: (handler: ErrorHandler) => void;
  };
  HermesInternal?: {
    enablePromiseRejectionTracker?: (options: {
      allRejections: boolean;
      onUnhandled: (id: number, error: unknown) => void;
    }) => void;
  };
}

function describe(error: unknown) {
  return error instanceof Error
    ? { message: `${error.name}: ${error.message}`, stack: error.stack }
    : { message: String(error) };
}

/**
 * Log what nothing else catches: uncaught JS errors and, in release builds,
 * unhandled promise rejections. Development keeps React Native's own reporting.
 */
export function installGlobalErrorLogging(
  runtime: Runtime = globalThis as unknown as Runtime,
  isDev: boolean = __DEV__,
): void {
  const errorUtils = runtime.ErrorUtils;
  if (errorUtils) {
    const previous = errorUtils.getGlobalHandler();
    errorUtils.setGlobalHandler((error, isFatal) => {
      logger.error('general', 'Uncaught error', { ...describe(error), isFatal: !!isFatal });
      previous(error, isFatal);
    });
  }
  if (!isDev) {
    runtime.HermesInternal?.enablePromiseRejectionTracker?.({
      allRejections: true,
      onUnhandled: (_id, error) => {
        logger.error('general', 'Unhandled promise rejection', describe(error));
      },
    });
  }
}
