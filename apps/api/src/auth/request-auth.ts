import type { IncomingHttpHeaders } from 'node:http';
import type { Request } from 'express';
import type { OperatorSession } from './auth.service';

export type AuthenticatedRequest = Request & {
  operatorSession?: OperatorSession;
};

export function toWebHeaders(headers: IncomingHttpHeaders): Headers {
  const result = new Headers();
  for (const [name, value] of Object.entries(headers)) {
    if (Array.isArray(value)) {
      for (const entry of value) result.append(name, entry);
    } else if (value !== undefined) {
      result.set(name, value);
    }
  }
  return result;
}
