import { api } from './api';

export const applicationService = {
  submit(payload) {
    return api.post('/applications', payload);
  },
  track(identifier) {
    return api.post('/applications/track', { identifier });
  },
};
