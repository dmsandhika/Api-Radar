import type { RadarRequest, RadarRequestType } from '@dmsandhika/api-radar';

export interface RadarRequestFilter {
  search?: string;
  type?: RadarRequestType | 'all';
  slowOnly?: boolean;
  duplicatesOnly?: boolean;
}

export function filterRequests(
  requests: readonly RadarRequest[],
  filter: RadarRequestFilter = {},
): RadarRequest[] {
  const search = filter.search?.trim().toLowerCase() ?? '';

  return requests.filter((request) => {
    if (filter.type && filter.type !== 'all' && request.type !== filter.type) {
      return false;
    }
    if (filter.slowOnly && !request.isSlow) {
      return false;
    }
    if (filter.duplicatesOnly && !request.isDuplicate) {
      return false;
    }
    if (!search) {
      return true;
    }

    const haystack = `${request.method} ${request.url} ${request.status ?? ''} ${request.type}`;
    return haystack.toLowerCase().includes(search);
  });
}
