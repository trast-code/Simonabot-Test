import { fetchJson } from '../../lib/http.js'
import { defineCommand } from '../../types.js'

export default defineCommand({
	name: 'shorturl',
	alias: ['srurl', 'surl', 'short'],
	desc: 'Shortens a long URL',
	usage: '%prefix%command <url>',
	category: 'Utils',
	react: '✅',
	start: async (client, m, { args }) => {
		const input = args[0]
		if (!input) return m.reply('Please provide a valid URL')

		let url: URL
		try {
			url = new URL(input)
		} catch {
			return m.reply('Please provide a valid URL')
		}
		if (!['http:', 'https:'].includes(url.protocol) || !url.hostname.includes('.') || url.username || url.password) {
			return m.reply('Please provide a valid URL')
		}

		const data = await fetchJson(`https://v.gd/create.php?format=json&url=${encodeURIComponent(url.href)}`)
		if (!data.shorturl) return m.reply(data.errormessage ?? 'Something went wrong')
		await m.reply(`🌐 *Your URL :* ${data.shorturl}`)
	}
})
