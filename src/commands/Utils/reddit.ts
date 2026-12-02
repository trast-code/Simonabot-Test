import { fetchJson } from '../../lib/http.js'
import { pickRandom } from '../../lib/utils.js'
import { defineCommand } from '../../types.js'

interface Post {
	title: string
	url: string
	over_18: boolean
	post_hint?: string
	permalink: string
}

const IMAGE_HOSTS = new Set(['i.redd.it', 'preview.redd.it', 'external-preview.redd.it'])

const isRedditImageUrl = (value: string) => {
	try {
		const url = new URL(value)
		return url.protocol === 'https:' &&
			!url.username && !url.password &&
			IMAGE_HOSTS.has(url.hostname.toLowerCase()) &&
			/\.(jpe?g|png|gif|webp)$/i.test(url.pathname)
	} catch {
		return false
	}
}

export default defineCommand({
	name: 'reddit',
	alias: ['sr', 're', 'subreddit'],
	desc: 'Sends a random image from a subreddit (NSFW posts only in groups with nsfw enabled)',
	usage: '%prefix%command <subreddit>',
	category: 'Utils',
	react: '✅',
	cool: 5,
	start: async (client, m, { args, settings }) => {
		const sub = args[0]?.replace(/^\/?r\//i, '')
		if (!sub || !/^\w{2,21}$/.test(sub)) return m.reply('*Please give me a subreddit name*')

		const data = await fetchJson(`https://www.reddit.com/r/${sub}/hot.json?limit=50&raw_json=1`).catch(() => null)
		const children = Array.isArray(data?.data?.children) ? data.data.children : []
		const posts: Post[] = children.map((c: { data?: Post }) => c?.data).filter((p: Post | undefined): p is Post => Boolean(p))
		const images = posts.filter(p =>
			(p.post_hint === 'image' || typeof p.url === 'string') &&
			isRedditImageUrl(p.url) &&
			(settings.nsfw || !p.over_18)
		)
		if (!images.length) {
			return m.reply(settings.nsfw ? "*⚠ That subreddit isn't valid or has no supported images*" : "*⚠ Either it's an NSFW subreddit or it has no supported images*")
		}
		const post = pickRandom(images)
		const permalink = typeof post.permalink === 'string' && /^\/r\/[\w-]+\/comments\/[\w]+(?:\/|$)/.test(post.permalink)
			? post.permalink
			: ''
		const title = typeof post.title === 'string' ? post.title.slice(0, 300) : 'Reddit image'
		await m.reply({ image: { url: post.url }, caption: `*${title}*\nhttps://reddit.com${permalink}` })
	}
})
