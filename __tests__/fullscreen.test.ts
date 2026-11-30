/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Fullscreen, FullscreenEvent } from '@/fullscreen'

describe('Fullscreen', () => {
	let target: HTMLElement
	let requestFullscreen: ReturnType<typeof vi.fn>
	let exitFullscreen: ReturnType<typeof vi.fn>

	beforeEach(() => {
		target = document.createElement('div')
		requestFullscreen = vi.fn(async () => {})
		exitFullscreen = vi.fn(async () => {})
		Object.defineProperty(target, 'requestFullscreen', { configurable: true, value: requestFullscreen })
		Object.defineProperty(document.documentElement, 'requestFullscreen', {
			configurable: true,
			value: requestFullscreen,
		})
		Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: true })
		Object.defineProperty(document, 'exitFullscreen', { configurable: true, value: exitFullscreen })
		Object.defineProperty(document, 'fullscreenElement', {
			configurable: true,
			writable: true,
			value: null,
		})
	})

	afterEach(() => {
		vi.restoreAllMocks()
	})

	it('initializes with the document element by default', () => {
		const fullscreen = new Fullscreen()

		expect(fullscreen.target).toBe(document.documentElement)
		expect(fullscreen.isSupported()).toBe(true)
	})

	it('throws when target is read before initialization or without a supported target', () => {
		const fullscreen = new Fullscreen({ init: false })

		expect(() => fullscreen.target).toThrow('Cannot get fullscreen element')
	})

	it('uses a Document target and reports HTMLElement support', () => {
		const fullscreen = new Fullscreen({ target: document })

		expect(fullscreen.target).toBe(document.documentElement)
		expect(fullscreen.supportsHTMLElementsFullscreen()).toBe(true)
		expect(fullscreen.isSupported()).toBe(true)
	})

	it('uses the fallback target when HTMLElement support is reported without a main target', () => {
		const video = document.createElement('video')
		const fullscreen = new Fullscreen({ fallbackTarget: video })
		;(fullscreen as unknown as { mainTarget?: HTMLElement }).mainTarget = undefined
		vi.spyOn(fullscreen, 'supportsHTMLElementsFullscreen').mockReturnValue(true)

		expect(fullscreen.target).toBe(video)
	})

	it('enters and exits fullscreen on the configured target', async () => {
		const fullscreen = new Fullscreen({ target })

		await fullscreen.enter()
		expect(requestFullscreen).toHaveBeenCalledOnce()

		Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: target })
		expect(fullscreen.isActive()).toBe(true)
		await fullscreen.exit()
		expect(exitFullscreen).toHaveBeenCalledOnce()

		Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: null })
		expect(fullscreen.isActive()).toBe(false)
	})

	it('does not request fullscreen when already active or exit when inactive', async () => {
		const fullscreen = new Fullscreen({ target })
		Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: target })

		await fullscreen.enter()
		expect(requestFullscreen).not.toHaveBeenCalled()

		Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: null })
		await fullscreen.exit()
		expect(exitFullscreen).not.toHaveBeenCalled()
	})

	it('toggles between enter and exit based on the active state', async () => {
		const fullscreen = new Fullscreen({ target })
		await fullscreen.toggle()
		expect(requestFullscreen).toHaveBeenCalledOnce()

		Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: target })
		await fullscreen.toggle()
		expect(exitFullscreen).toHaveBeenCalledOnce()
	})

	it('uses the video fallback API when HTMLElement fullscreen is unavailable', async () => {
		const video = document.createElement('video')
		const enterVideoFullscreen = vi.fn(async () => {})
		const exitVideoFullscreen = vi.fn(async () => {})
		Object.defineProperty(video, 'webkitEnterFullscreen', {
			configurable: true,
			value: enterVideoFullscreen,
		})
		Object.defineProperty(video, 'webkitExitFullscreen', {
			configurable: true,
			value: exitVideoFullscreen,
		})
		Object.defineProperty(video, 'webkitSupportsFullscreen', { configurable: true, value: true })
		Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: true })

		const fullscreen = new Fullscreen({ fallbackTarget: video })

		expect(fullscreen.target).toBe(video)
		expect(fullscreen.supportsHTMLVideoElementsFullscreen()).toBe(true)
		expect(fullscreen.isSupported()).toBe(true)
		await fullscreen.enter()
		expect(enterVideoFullscreen).toHaveBeenCalledOnce()

		Object.defineProperty(video, 'webkitDisplayingFullscreen', { configurable: true, value: true })
		expect(fullscreen.isActive()).toBe(true)
		await fullscreen.exit()
		expect(exitVideoFullscreen).toHaveBeenCalledOnce()
		fullscreen.destroy()
	})

	it('unregisters video listeners when reinitialized and handles a missing fallback target', () => {
		const video = document.createElement('video')
		const removeListener = vi.spyOn(video, 'removeEventListener')
		const fullscreen = new Fullscreen({ fallbackTarget: video })

		fullscreen.init({ target })

		expect(removeListener).toHaveBeenCalledWith('webkitbeginfullscreen', expect.any(Function))
		expect(removeListener).toHaveBeenCalledWith('webkitendfullscreen', expect.any(Function))
		expect(
			(
				fullscreen as unknown as {
					getVideoFullscreenEnterRequestFunction: () => (() => void) | undefined
				}
			).getVideoFullscreenEnterRequestFunction(),
		).toBeUndefined()
		fullscreen.destroy()
	})

	it('emits enter and exit events only for the fullscreen target', () => {
		document.body.append(target)
		const fullscreen = new Fullscreen({ target })
		const onEnter = vi.fn()
		const onExit = vi.fn()
		fullscreen.on(FullscreenEvent.Enter, onEnter)
		fullscreen.on(FullscreenEvent.Exit, onExit)

		Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: target })
		target.dispatchEvent(new Event('fullscreenchange', { bubbles: true }))
		expect(onEnter).toHaveBeenCalledWith(target)

		Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: null })
		target.dispatchEvent(new Event('fullscreenchange', { bubbles: true }))
		expect(onExit).toHaveBeenCalledWith(target)

		const unrelated = document.createElement('div')
		unrelated.dispatchEvent(new Event('fullscreenchange'))
		expect(onEnter).toHaveBeenCalledOnce()
		expect(onExit).toHaveBeenCalledOnce()
		fullscreen.destroy()
	})

	it('propagates fullscreen request errors', async () => {
		const error = new Error('request failed')
		requestFullscreen.mockRejectedValueOnce(error)
		const fullscreen = new Fullscreen({ target })

		await expect(fullscreen.enter()).rejects.toBe(error)
	})

	it('returns early when enter has no target or no usable video request method', async () => {
		const uninitialized = new Fullscreen({ init: false })
		vi.spyOn(uninitialized, 'isActive').mockReturnValue(false)
		await expect(uninitialized.enter()).resolves.toBeUndefined()

		const video = document.createElement('video')
		const fullscreen = new Fullscreen({ fallbackTarget: video })
		await expect(fullscreen.enter()).resolves.toBeUndefined()
		expect(fullscreen.supportsHTMLVideoElementsFullscreen()).toBe(false)
	})

	it('returns early when exit has no fallback target or no usable video exit method', async () => {
		const uninitialized = new Fullscreen({ init: false })
		vi.spyOn(uninitialized, 'isActive').mockReturnValue(true)
		await expect(uninitialized.exit()).resolves.toBeUndefined()

		const noDocumentExit = new Fullscreen({ target })
		vi.spyOn(noDocumentExit, 'isActive').mockReturnValue(true)
		for (const name of [
			'exitFullscreen',
			'exitFullScreen',
			'cancelFullscreen',
			'cancelFullScreen',
			'webkitExitFullscreen',
			'webkitCancelFullScreen',
			'mozExitFullscreen',
			'mozExitFullScreen',
			'mozCancelFullscreen',
			'mozCancelFullScreen',
			'msExitFullscreen',
			'msExitFullScreen',
			'msCancelFullscreen',
			'msCancelFullScreen',
		]) {
			Object.defineProperty(document, name, { configurable: true, value: undefined })
		}
		await expect(noDocumentExit.exit()).resolves.toBeUndefined()

		const video = document.createElement('video')
		Object.defineProperty(video, 'webkitEnterFullscreen', { configurable: true, value: vi.fn() })
		const fullscreen = new Fullscreen({ fallbackTarget: video })
		vi.spyOn(fullscreen, 'isActive').mockReturnValue(true)
		await expect(fullscreen.exit()).resolves.toBeUndefined()
	})

	it('propagates video fullscreen exit errors', async () => {
		const error = new Error('video exit failed')
		const video = document.createElement('video')
		const exit = vi.fn().mockRejectedValue(error)
		Object.defineProperty(video, 'webkitEnterFullscreen', { configurable: true, value: vi.fn() })
		Object.defineProperty(video, 'webkitExitFullscreen', { configurable: true, value: exit })
		const fullscreen = new Fullscreen({ fallbackTarget: video })
		vi.spyOn(fullscreen, 'isActive').mockReturnValue(true)

		await expect(fullscreen.exit()).rejects.toBe(error)
	})

	it.each([
		'requestFullscreen',
		'webkitEnterFullscreen',
		'webkitEnterFullScreen',
		'webkitRequestFullScreen',
		'mozRequestFullScreen',
		'mozRequestFullscreen',
		'mozEnterFullscreen',
		'mozEnterFullScreen',
		'msRequestFullScreen',
		'msRequestFullscreen',
		'msEnterFullscreen',
		'msEnterFullScreen',
	] as const)('supports the video request alias %s', async method => {
		const video = document.createElement('video')
		const request = vi.fn()
		Object.defineProperty(video, method, { configurable: true, value: request })
		const fullscreen = new Fullscreen({ fallbackTarget: video })

		expect(fullscreen.supportsHTMLVideoElementsFullscreen()).toBe(true)
		await fullscreen.enter()
		expect(request).toHaveBeenCalledOnce()
	})

	it.each(['webkitExitFullscreen', 'webkitExitFullScreen'] as const)(
		'supports the video exit alias %s',
		async method => {
			const video = document.createElement('video')
			const exit = vi.fn()
			Object.defineProperty(video, 'webkitEnterFullscreen', { configurable: true, value: vi.fn() })
			Object.defineProperty(video, method, { configurable: true, value: exit })
			const fullscreen = new Fullscreen({ fallbackTarget: video })
			vi.spyOn(fullscreen, 'isActive').mockReturnValue(true)

			await fullscreen.exit()
			expect(exit).toHaveBeenCalledOnce()
		},
	)

	it.each([
		'exitFullscreen',
		'exitFullScreen',
		'cancelFullscreen',
		'cancelFullScreen',
		'webkitExitFullscreen',
		'webkitCancelFullScreen',
		'mozExitFullscreen',
		'mozExitFullScreen',
		'mozCancelFullscreen',
		'mozCancelFullScreen',
		'msExitFullscreen',
		'msExitFullScreen',
		'msCancelFullscreen',
		'msCancelFullScreen',
	] as const)('supports the document exit alias %s', async method => {
		const methods = [
			'exitFullscreen',
			'exitFullScreen',
			'cancelFullscreen',
			'cancelFullScreen',
			'webkitExitFullscreen',
			'webkitCancelFullScreen',
			'mozExitFullscreen',
			'mozExitFullScreen',
			'mozCancelFullscreen',
			'mozCancelFullScreen',
			'msExitFullscreen',
			'msExitFullScreen',
			'msCancelFullscreen',
			'msCancelFullScreen',
		]
		for (const name of methods) {
			Object.defineProperty(document, name, { configurable: true, value: undefined })
		}
		const exit = vi.fn()
		Object.defineProperty(document, method, { configurable: true, value: exit })
		const fullscreen = new Fullscreen({ target })
		Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: target })

		await fullscreen.exit()
		expect(exit).toHaveBeenCalledOnce()
	})

	it('supports WebKit fullscreen when the standard enabled flag is false', () => {
		Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: false })
		Object.defineProperty(document, 'webkitFullscreenEnabled', { configurable: true, value: true })

		expect(new Fullscreen({ target }).isSupported()).toBe(true)
	})

	it('reports video fullscreen as unsupported when no fallback target is configured', () => {
		expect(new Fullscreen({ init: false }).supportsHTMLVideoElementsFullscreen()).toBe(false)
	})
})
