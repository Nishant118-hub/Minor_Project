import Badge from '../models/Badge.js';

async function getOrCreateBadge(name, description, icon, criteria, points) {
  return Badge.findOneAndUpdate(
    { name },
    { $setOnInsert: { name, description, icon, criteria, points } },
    { new: true, upsert: true }
  );
}

export function applyPointsAndLevel(user, deltaPoints = 0) {
  user.points = Math.max(0, (user.points || 0) + deltaPoints);
  if (user.points >= 150) {
    user.level = 'Guardian';
  } else if (user.points >= 50) {
    user.level = 'Defender';
  } else {
    user.level = 'Rookie';
  }
  if (user.points >= 120) {
    user.isSecurityChampion = true;
  }
  return user;
}

export async function awardQuizCompletion(user, { firstCompletion, perfectScore }) {
  const earnedBadges = [];
  if (firstCompletion) {
    applyPointsAndLevel(user, 10);
    const badge = await getOrCreateBadge('First Training Completed', 'Completed a first security-awareness training module.', 'shield-check', { completedModules: 1 }, 10);
    if (!user.badges.some((id) => String(id) === String(badge._id))) {
      user.badges.push(badge._id);
      earnedBadges.push(badge.name);
    }
  }
  if (perfectScore) {
    const badge = await getOrCreateBadge('Quiz Master', 'Achieved a perfect score on a training quiz.', 'award', { quizScore: 100 }, 15);
    if (!user.badges.some((id) => String(id) === String(badge._id))) {
      user.badges.push(badge._id);
      applyPointsAndLevel(user, 15);
      earnedBadges.push(badge.name);
    }
  }
  return earnedBadges;
}
