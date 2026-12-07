import { PUBLIC_CONVEX_SITE_URL } from '$env/static/public';
import { createSvelteKitHandler } from '@mmailaender/convex-better-auth-svelte/sveltekit';

// Explicit site URL: it can only be derived from `*.convex.cloud` URLs, so
// local, self-hosted, and custom-domain deployments need it passed in.
export const { GET, POST } = createSvelteKitHandler({ convexSiteUrl: PUBLIC_CONVEX_SITE_URL });
