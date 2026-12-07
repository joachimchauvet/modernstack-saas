import { PUBLIC_CONVEX_URL } from '$env/static/public';
import { initConvex } from 'convex-svelte/sveltekit';

// Register the Convex deployment URL on both server and client. The auth
// adapter (`createSvelteAuthClient`, `createConvexHttpClient`) reads it from
// here instead of from environment variables.
initConvex(PUBLIC_CONVEX_URL);
