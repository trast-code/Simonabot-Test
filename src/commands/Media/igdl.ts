import { instagramGetUrl } from 'instagram-url-direct'
import { defineCommand } from '../../types.js'

const isTrustedInstagramMediaUrl = (value: unknown): value is string => {
	if (typeof value !== 'string') return false
	try {
		const url = new URL(value)
		const host = url.hostname.toLowerCase()
		const trustedHost = host === 'cdninstagram.com' ||
			host.endsWith('.cdninstagram.com') ||
			host === 'fbcdn.net' ||
			host.endsWith('.fbcdn.net')
		return url.protocol === 'https:' &&
			(url.port === '' || url.port === '443') &&
			!url.username && !url.password &&
			trustedHost
	} catch {
		return false
	}
}

export default defineCommand({
	name: 'igdl',
	alias: ['instagram', 'insta'],
	usage: '%prefix%command <instagram post/reel link>',
	desc: 'Downloads Instagram posts and reels',
	category: 'Media',
	react: '✅',
	cool: 10,
	start: async (client, m, { args, prefix }) => {
		const url = args[0]
		if (!url) return m.reply(`❌ URL is empty!\nSend ${prefix}igdl <url>`)
		let parsed: URL
		try {
			parsed = new URL(url)
		} catch {
			return m.reply('❌ Wrong URL! Only Instagram posts, reels and TV videos can be downloaded.')
		}
		if (
			parsed.protocol !== 'https:' ||
			(parsed.port !== '' && parsed.port !== '443') ||
			!['instagram.com', 'www.instagram.com'].includes(parsed.hostname.toLowerCase()) ||
			parsed.username ||
			parsed.password ||
			!/^\/(p|reel|reels|tv)\//.test(parsed.pathname)
		) {
			return m.reply('❌ Wrong URL! Only Instagram posts, reels and TV videos can be downloaded.')
		}
		parsed.search = ''
		parsed.hash = ''

		const result = await instagramGetUrl(parsed.toString()).catch(() => null)
		const media = result?.media_details ?? []
		if (!media.length) return m.reply('Error: the post is private or was not found')

		const safeMedia = media.slice(0, 10).filter((item: { url?: unknown; type?: string }) =>
			(item.type === 'video' || item.type === 'image') && isTrustedInstagramMediaUrl(item.url)
		)
		if (!safeMedia.length) return m.reply('❌ Instagram returned no supported media URLs.')

		for (const item of safeMedia) {
			await m.reply(item.type === 'video' ? { video: { url: item.url } } : { image: { url: item.url } })
		}
	}
})
