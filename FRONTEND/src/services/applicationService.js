import { api } from './api';

export const applicationService = {
  submit(payload) {
    return api.post('/applications', payload);
  },
  trackByToken(applicationId, trackingToken) {
    return api.post('/applications/track/token', { applicationId, trackingToken });
  },
  requestOtp(applicationId, email) {
    return api.post('/applications/track/request-otp', { applicationId, email });
  },
  verifyOtp(applicationId, email, code) {
    return api.post('/applications/track/verify-otp', { applicationId, email, code });
  },
};
