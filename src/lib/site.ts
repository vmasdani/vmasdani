import { FacebookLogoIcon, GithubLogoIcon, LinkedinLogoIcon } from 'phosphor-svelte';

/**
 * Site-wide constants. The site is prerendered to static files, so the
 * canonical origin is fixed here instead of being read from a request.
 */
export const site = {
    name: 'Valian Masdani',
    url: 'https://vmasdani.my.id',
    image: '/og-image.png',
    twitter: null as string | null,
};

/** Social profiles linked from the sidebar footer and the home page. */
export const social = [
    { title: 'GitHub', href: 'https://github.com/vmasdani', icon: GithubLogoIcon },
    { title: 'LinkedIn', href: 'https://www.linkedin.com/in/%F0%9F%94%8Cvalian-masdani-67736215b/', icon: LinkedinLogoIcon },
    { title: 'Facebook', href: 'https://www.facebook.com/valianmasdani', icon: FacebookLogoIcon },
];
