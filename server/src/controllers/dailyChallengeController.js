import { fetchAiSecurityNews } from '../services/securityNewsService.js';
import { getTodayChallengeForUser, submitDailyChallenge } from '../services/dailyChallengeService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import AppError from '../utils/AppError.js';

export const getDailyChallenge = asyncHandler(async (request, response) => {
  const data = await getTodayChallengeForUser(request.user._id);
  response.json({ success: true, ...data });
});

export const submitChallenge = asyncHandler(async (request, response) => {
  const { challengeId, selectedOption, timeSpentSeconds } = request.body;
  if (selectedOption === undefined || typeof selectedOption !== 'number') {
    throw new AppError('selectedOption index is required.', 400);
  }
  const result = await submitDailyChallenge(request.user._id, {
    challengeId: challengeId || 'dc-1',
    selectedOption,
    timeSpentSeconds: timeSpentSeconds || 15
  });
  response.json({ success: true, ...result });
});

export const getSecurityNewsFeed = asyncHandler(async (request, response) => {
  const forceRefresh = request.query.refresh === 'true';
  const result = await fetchAiSecurityNews({ forceRefresh });
  response.json({ success: true, ...result });
});
