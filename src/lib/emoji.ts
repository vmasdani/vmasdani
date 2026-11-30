/**
 * Chooses a single representative emoji for a post from its title, tags and
 * body. Ordered keyword groups: the first group with a match wins, so more
 * specific phrases are listed before generic ones. Purely cosmetic.
 */
const EMOJI_MAP: [string, string[]][] = [
    ['🚀', ['launch', 'release', 'ship', 'deploy', 'rollout']],
    ['🛠️', ['tool', 'tools', 'utility', 'utilities', 'cli', 'script']],
    ['🌐', ['network', 'http', 'dns', 'ip address', 'ping', 'latency', 'internet', 'nmap', 'port', 'firewall', 'proxy']],
    ['🔒', ['security', 'secure', 'encrypt', 'auth', 'oauth', 'jwt', 'vulnerability', 'cve', 'password', 'xss']],
    ['🐘', ['mysql', 'mariadb', 'database', 'postgresql', 'postgres', 'sqlite', 'redis', 'sql', 'query', 'migration']],
    ['🦚', ['laravel', 'artisan', 'eloquent', 'blade', 'elegant']],
    ['⚛️', ['react', 'inertia', 'component', 'jsx', 'hook', 'hooks']],
    ['🎨', ['design', 'css', 'tailwind', 'style', 'theme', 'ui', 'color', 'figma']],
    ['🧪', ['test', 'testing', 'tests', 'pest', 'phpunit', 'coverage', 'spec']],
    ['🐛', ['bug', 'debug', 'fix', 'patch', 'issue', 'crash', 'error']],
    ['⚡', ['performance', 'optimize', 'speed', 'cache', 'fast', 'benchmark', 'lazy']],
    ['🧠', ['ai', 'llm', 'model', 'neural', 'machine learning', 'prompt', 'gpt']],
    ['📦', ['package', 'composer', 'npm', 'dependency', 'module', 'bundle', 'library']],
    ['🔧', ['config', 'configuration', 'setup', 'install', 'environment', 'env']],
    ['📝', ['writing', 'essay', 'thoughts', 'reflection', 'journal', 'opinion']],
    ['🎓', ['tutorial', 'guide', 'learn', 'course', 'beginner', 'how to', 'walkthrough']],
    ['💡', ['idea', 'tip', 'trick', 'insight', 'hack', 'hackathon']],
    ['👋', ['hello', 'welcome', 'intro', 'introduction', 'first', 'meet']],
    ['🗺️', ['roadmap', 'plan', 'planning', 'goals', 'todo']],
    ['🧩', ['plugin', 'extension', 'integration', 'api', 'webhook']],
    ['🖥️', ['server', 'ubuntu', 'linux', 'docker', 'nginx', 'vps', 'cloud', 'devops']],
    ['📈', ['growth', 'analytics', 'metrics', 'seo', 'traffic', 'data']],
    ['🔑', ['key', 'token', 'secret', 'credential', 'access']],
    ['📷', ['photo', 'image', 'picture', 'camera', 'gallery']],
    ['🎮', ['game', 'gaming', 'play', 'fun']],
    ['💰', ['money', 'billing', 'payment', 'price', 'revenue', 'cost']],
    ['⏱️', ['time', 'schedule', 'cron', 'queue', 'timeout']],
    ['🔍', ['search', 'find', 'scan', 'explore', 'discover']],
];

export const FALLBACK_EMOJI = '✍️';

function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function emojiForPost(post: { title: string; tags: string[]; html: string }): string {
    const haystack = `${post.title} ${post.tags.join(' ')} ${post.html.replace(/<[^>]*>/g, ' ')}`.toLowerCase();

    for (const [emoji, keywords] of EMOJI_MAP) {
        for (const keyword of keywords) {
            // Word-boundary match so "ip" doesn't fire inside "description".
            if (new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(keyword)}(?![\\p{L}\\p{N}])`, 'u').test(haystack)) {
                return emoji;
            }
        }
    }

    return FALLBACK_EMOJI;
}
