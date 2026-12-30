import { initBotId } from 'botid/client/core';

/**
 * Vercel BotID (basic, free): an invisible bot check on the public forms, with no puzzle
 * for visitors. Every path listed here must also call isLikelyBot() in its API route.
 * The hidden spam-trap fields stay in place as a second check.
 */
initBotId({
  protect: [
    { path: '/api/leads', method: 'POST' }, // contact and help forms
    { path: '/api/quick-quote', method: 'POST' }, // ballpark price and free measure
    { path: '/api/testimonials', method: 'POST' }, // reviews left on the site
    { path: '/api/testimonial-upload', method: 'POST' }, // photo uploads with a review
  ],
});
