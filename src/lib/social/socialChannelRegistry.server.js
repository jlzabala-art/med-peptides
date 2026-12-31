// Server-only unified registry / adapter pattern for Atlas social publishing channels.
import { publishBlogPostToLinkedIn, LinkedInPublishError } from './linkedinPublisher.server';
import { publishBlogPostToInstagram, InstagramPublishError } from './instagramPublisher.server';
import { publishBlogPostToFacebook, FacebookPublishError } from './facebookPublisher.server';

export const SOCIAL_CHANNEL_REGISTRY = {
  linkedin: {
    id: 'linkedin',
    label: 'LinkedIn (B2B)',
    aspectRatio: '16:9',
    utmSource: 'linkedin',
    ErrorClass: LinkedInPublishError,
    publish: ({ db, postId, linkedinPost, linkInFirstComment }) =>
      publishBlogPostToLinkedIn({ db, postId, linkedinPost, linkInFirstComment: Boolean(linkInFirstComment) }),
  },
  instagram: {
    id: 'instagram',
    label: 'Instagram (@mediluxegulf)',
    aspectRatio: '4:5',
    utmSource: 'instagram',
    ErrorClass: InstagramPublishError,
    publish: ({ db, postId, instagramCaption, instagramMode }) =>
      publishBlogPostToInstagram({ db, postId, instagramCaption, instagramMode: instagramMode || 'single' }),
  },
  facebook: {
    id: 'facebook',
    label: 'Facebook Page (Mediluxe)',
    aspectRatio: '16:9',
    utmSource: 'facebook',
    ErrorClass: FacebookPublishError,
    publish: ({ db, postId, facebookMessage }) =>
      publishBlogPostToFacebook({ db, postId, facebookMessage }),
  },
};

export function resolveChannelBatch(channel = 'linkedin') {
  if (channel === 'all') return ['linkedin', 'instagram', 'facebook'];
  if (channel === 'both') return ['linkedin', 'instagram'];
  if (SOCIAL_CHANNEL_REGISTRY[channel]) return [channel];
  return ['linkedin'];
}

export async function dispatchSocialPublish({ db, postId, channel = 'linkedin', payload = {} }) {
  const targets = resolveChannelBatch(channel);
  if (targets.length === 1) {
    const adapter = SOCIAL_CHANNEL_REGISTRY[targets[0]];
    const result = await adapter.publish({ db, postId, ...payload });
    return { single: true, channel: adapter.id, result };
  }

  const results = {
    ok: false,
    postId,
    channel,
    linkedin: null,
    instagram: null,
    facebook: null,
    errors: {},
  };
  for (const id of targets) {
    const adapter = SOCIAL_CHANNEL_REGISTRY[id];
    try {
      results[id] = await adapter.publish({ db, postId, ...payload });
    } catch (err) {
      results.errors[id] = err?.message || `${adapter.label} publish failed`;
    }
  }
  results.ok = targets.some((id) => Boolean(results[id]));
  return { single: false, results };
}
