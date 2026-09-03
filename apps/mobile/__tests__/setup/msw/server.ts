import { setupServer } from 'msw/node';

import { crewHandlers } from './handlers/crew.handlers';
import { notificationHandlers } from './handlers/notification.handlers';
import { squadHandlers } from './handlers/squad.handlers';

export const server = setupServer(...crewHandlers, ...notificationHandlers, ...squadHandlers);
