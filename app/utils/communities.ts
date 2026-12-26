import { COMMUNITIES_URL } from '../constants/ministryApi';
import { REQUEST_TIMEOUT_MS } from '../constants/network';

export type Community = {
  IDCCAA: string;
  CCAA: string;
};

let cachedCommunities: Community[] | null = null;
let inflight: Promise<Community[]> | null = null;

export function loadCommunities(): Promise<Community[]> {
  if (cachedCommunities) return Promise.resolve(cachedCommunities);
  if (inflight) return inflight;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const request = fetch(COMMUNITIES_URL, { signal: controller.signal })
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then((data) => {
      const communities: Community[] = Array.isArray(data) ? data : [];
      cachedCommunities = communities;
      return communities;
    })
    .catch((error) => {
      if (controller.signal.aborted) {
        throw new Error('La carga de comunidades ha tardado demasiado');
      }
      throw error;
    })
    .finally(() => {
      clearTimeout(timeoutId);
      inflight = null;
    });

  inflight = request;
  return request;
}

export function clearCommunitiesCache(): void {
  cachedCommunities = null;
  inflight = null;
}
