// oxlint-disable typescript/unbound-method
import { createLogger, type LogLevel } from '@alessiofrittoli/console/logger'
import { EventEmitter, type Listener } from '@alessiofrittoli/event-emitter'

const FULLSCREEN_CHANGE_EVENTS = ['fullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'] as const
const VIDEO_FULLSCREEN_CHANGE_EVENTS = ['webkitbeginfullscreen', 'webkitendfullscreen'] as const

export const FullscreenEvent = {
	Enter: 'enter',
	Exit: 'exit',
	Error: 'error',
} as const

export type FullscreenEvent = (typeof FullscreenEvent)[keyof typeof FullscreenEvent]

interface FullscreenEventMap {
	[FullscreenEvent.Enter]: [target: HTMLElement | HTMLVideoElement]
	[FullscreenEvent.Exit]: [target: HTMLElement | HTMLVideoElement]
	[FullscreenEvent.Error]: [error: Error]
}

export type OnFullscreenEnter = Listener<FullscreenEventMap, typeof FullscreenEvent.Enter>
export type OnFullscreenExit = Listener<FullscreenEventMap, typeof FullscreenEvent.Exit>
export type OnFullscreenError = Listener<FullscreenEventMap, typeof FullscreenEvent.Error>

export interface FullscreenInitParams {
	/**
	 * The `HTMLElement` used as primary full-screen target.
	 *
	 */
	readonly target?: Document | HTMLElement
	/**
	 * The `HTMLVideoElement` used as fallback as full-screen target
	 * when no `target` is given or current browser/device does not support full-screen mode on `HTMLElement`s.
	 */
	readonly fallbackTarget?: HTMLVideoElement
}

export interface FullscreenParams extends FullscreenInitParams {
	/**
	 * Defines whether to initialize API on construct.
	 *
	 * @default true
	 */
	readonly init?: boolean
	/**
	 * Defines the logger level.
	 *
	 * @default "warn"
	 */
	readonly logLevel?: LogLevel
}

/**
 * Handle and provide solid full-screen API.
 *
 */
export class Fullscreen extends EventEmitter<FullscreenEventMap> {
	/**
	 * The logger.
	 *
	 */
	public readonly logger
	/**
	 * The `HTMLElement` used as primary full-screen target.
	 *
	 */
	private mainTarget?: HTMLElement
	/**
	 * The `HTMLVideoElement` used as fallback as full-screen target
	 * when no `container` is given or current browser/device does not support full-screen mode on `HTMLVideoElement`s.
	 */
	private fallbackTarget?: HTMLVideoElement

	/**
	 * The full-screen target element.
	 *
	 */
	public get target(): HTMLElement | HTMLVideoElement {
		const element = this.supportsHTMLElementsFullscreen()
			? this.mainTarget || this.fallbackTarget
			: this.fallbackTarget

		if (!element) {
			throw new Error(
				'Cannot get fullscreen element. Please make sure `.target` is read after `.init()` has been called.',
			)
		}

		return element
	}

	/**
	 * Create a new instance of `Fullscreen`.
	 *
	 * @param params An object defining required parameters. See {@link FullscreenParams} for more info.
	 */
	public constructor(params: FullscreenParams = {}) {
		super({
			captureRejections: true,
			capturedRejectionEvent: FullscreenEvent.Error,
		})

		const { init = true, logLevel = 'warn' } = params

		this.logger = createLogger({ module: 'Fullscreen' }, logLevel)

		if (init) {
			this.init(params)
		}
	}

	/**
	 * Initialize `Fullscreen`.
	 *
	 * @param params An object defining targets.
	 */
	public init(params: FullscreenInitParams = {}): this {
		const { target, fallbackTarget } = params

		if (!target && !fallbackTarget && typeof document !== 'undefined') {
			return this.init({ target: document })
		}

		this.unregisterListeners()

		this.mainTarget = target instanceof Document ? target.documentElement : target
		this.fallbackTarget = fallbackTarget

		this.logger.debug({
			functionName: '.init()',
			target: this.mainTarget,
			fallbackTarget: this.fallbackTarget,
		})

		if (this.isSupported()) {
			this.registerListeners()
		}

		return this
	}

	/**
	 * Destroy `Fullscreen`.
	 *
	 */
	public destroy(): void {
		this.unregisterListeners()
	}

	/**
	 * Enter full-screen mode.
	 *
	 * @returns A new Promise which resolves when the user agent has finished entering full-screen mode.
	 * @throws A new Exception if the user agent encounters an error while attempting to entering full-screen mode.
	 */
	public enter = async (): Promise<void> => {
		if (this.isActive()) {
			this.logger.debug({ functionName: '.enter()' }, 'full-screen already active.')
			return
		}

		try {
			if (this.supportsHTMLElementsFullscreen()) {
				this.logger.debug(
					{ functionName: '.enter()', target: this.mainTarget },
					'Entering full-screen on target.',
				)

				await this.mainTarget?.requestFullscreen()

				return
			}

			if (!this.fallbackTarget) {
				return
			}

			const requestFn = this.getVideoFullscreenEnterRequestFunction()

			if (!requestFn) {
				return
			}

			this.logger.debug(
				{ functionName: '.enter()', target: this.fallbackTarget },
				'Entering full-screen on fallback target.',
			)

			await requestFn.call(this.fallbackTarget)
		} catch (error) {
			this.logger.error({ functionName: '.enter()', error }, 'Error while entering full-screen.')

			throw error
		}
	}

	/**
	 * Exit full-screen mode.
	 *
	 * @returns A new Promise which resolves when the user agent has finished exiting full-screen mode.
	 * @throws A new Exception if the user agent encounters an error while attempting to exiting full-screen mode.
	 */
	public exit = async (): Promise<void> => {
		if (!this.isActive()) {
			this.logger.debug({ functionName: '.exit()' }, 'full-screen not active.')
			return
		}

		try {
			if (this.supportsHTMLElementsFullscreen()) {
				const exitFn =
					// W3C
					(typeof document.exitFullscreen === 'function' && document.exitFullscreen) ||
					(typeof document.exitFullScreen === 'function' && document.exitFullScreen) ||
					(typeof document.cancelFullscreen === 'function' && document.cancelFullscreen) ||
					(typeof document.cancelFullScreen === 'function' && document.cancelFullScreen) ||
					// Webkit
					(typeof document.webkitExitFullscreen === 'function' && document.webkitExitFullscreen) ||
					(typeof document.webkitCancelFullScreen === 'function' &&
						document.webkitCancelFullScreen) ||
					// Mozilla
					(typeof document.mozExitFullscreen === 'function' && document.mozExitFullscreen) ||
					(typeof document.mozExitFullScreen === 'function' && document.mozExitFullScreen) ||
					(typeof document.mozCancelFullscreen === 'function' && document.mozCancelFullscreen) ||
					(typeof document.mozCancelFullScreen === 'function' && document.mozCancelFullScreen) ||
					// MS
					(typeof document.msExitFullscreen === 'function' && document.msExitFullscreen) ||
					(typeof document.msExitFullScreen === 'function' && document.msExitFullScreen) ||
					(typeof document.msCancelFullscreen === 'function' && document.msCancelFullscreen) ||
					(typeof document.msCancelFullScreen === 'function' && document.msCancelFullScreen) ||
					undefined

				if (!exitFn) {
					return
				}

				this.logger.debug({ functionName: '.exit()' }, 'Exiting full-screen.')

				return await exitFn?.call(document)
			}

			if (!this.fallbackTarget) {
				return
			}

			const exitFn =
				(typeof this.fallbackTarget.webkitExitFullscreen === 'function' &&
					this.fallbackTarget.webkitExitFullscreen) ||
				(typeof this.fallbackTarget.webkitExitFullScreen === 'function' &&
					this.fallbackTarget.webkitExitFullScreen) ||
				undefined

			if (!exitFn) {
				return
			}

			this.logger.debug({ functionName: '.exit()' }, 'Exiting full-screen.')

			return await exitFn.call(this.fallbackTarget)
		} catch (error) {
			this.logger.error({ functionName: '.exit()', error }, 'Error while exiting full-screen.')

			throw error
		}
	}

	/**
	 * Toggle full-screen mode depending on the current state.
	 *
	 * @returns A new Promise which resolves when the user agent has finished entering/exiting full-screen mode.
	 * @throws A new Exception if the user agent encounters an error while attempting to entering/exiting full-screen mode.
	 */
	public toggle = (): Promise<void> => (!this.isActive() ? this.enter() : this.exit())

	/**
	 * Check whether the current full-screen target is in full-screen mode.
	 *
	 * @returns `true` if the current full-screen target is in full-screen mode.
	 */
	public isActive(): boolean {
		return this.getActiveFullscreenElement() === this.target
	}

	/**
	 * Get the current active full-screen element.
	 *
	 * @returns The current active full-screen element.
	 */
	public getActiveFullscreenElement(): Element | undefined {
		const documentFullscreenElement =
			document.fullscreenElement ||
			document.webkitFullscreenElement ||
			document.webkitCurrentFullScreenElement ||
			document.mozFullscreenElement ||
			document.msFullscreenElement

		if (documentFullscreenElement) {
			return documentFullscreenElement
		}

		if (this.fallbackTarget?.webkitDisplayingFullscreen) {
			return this.fallbackTarget
		}
	}

	/**
	 * Check whether the current browser/device supports full-screen mode on `HTMLElement`s or `HTMLVideoElement`s.
	 *
	 * @returns `true` if current browser/device supports full-screen mode on `HTMLElement`s or `HTMLVideoElement`s,
	 * `false` if no `container` is given or current browser/device does not support full-screen mode on `HTMLElement`s or `HTMLVideoElement`s.
	 */
	public isSupported(): boolean {
		// return (
		// 	// FIXME: maybe this check could be removed
		// 	document.fullscreenEnabled ||
		// 	// FIXME: maybe this check could be removed
		// 	document.webkitFullscreenEnabled ||
		// 	this.supportsHTMLElementsFullscreenApi() ||
		// 	this.supportsHTMLVideoElementsFullscreenApi()
		// )

		return (
			(this.supportsHTMLElementsFullscreen() || this.supportsHTMLVideoElementsFullscreen()) &&
			(!!document.fullscreenEnabled || !!document.webkitFullscreenEnabled)
		)
	}

	/**
	 * Check whether the current browser/device supports full-screen mode on `HTMLElement`s.
	 *
	 * @returns `true` if current browser/device supports full-screen mode on `HTMLElement`s,
	 * `false` if no `container` is given or current browser/device does not support full-screen mode on `HTMLElement`s.
	 */
	public supportsHTMLElementsFullscreen(): boolean {
		return typeof this.mainTarget?.requestFullscreen === 'function'
	}

	/**
	 * Check whether the current browser/device supports full-screen mode on `HTMLVideoElement`s.
	 *
	 * @returns `true` if current browser/device supports full-screen mode on `HTMLVideoElement`s,
	 * `false` if no `container` is given or current browser/device does not support full-screen mode on `HTMLVideoElement`s.
	 */
	public supportsHTMLVideoElementsFullscreen(): boolean {
		if (!this.fallbackTarget) {
			return false
		}

		return (
			this.fallbackTarget.webkitSupportsFullscreen ||
			typeof this.getVideoFullscreenEnterRequestFunction() === 'function'
		)
	}

	/**
	 * Get the current `HTMLVideoElement` full-screen enter request callable function.
	 *
	 * @returns The current `HTMLVideoElement` full-screen enter request callable function.
	 */
	private getVideoFullscreenEnterRequestFunction(): (() => void | Promise<void>) | undefined {
		if (!this.fallbackTarget) {
			return
		}

		return (
			// W3C
			(typeof this.fallbackTarget.requestFullscreen === 'function' &&
				this.fallbackTarget.requestFullscreen) ||
			// Webkit
			(typeof this.fallbackTarget.webkitEnterFullscreen === 'function' &&
				this.fallbackTarget.webkitEnterFullscreen) ||
			(typeof this.fallbackTarget.webkitEnterFullScreen === 'function' &&
				this.fallbackTarget.webkitEnterFullScreen) ||
			(typeof this.fallbackTarget.webkitRequestFullScreen === 'function' &&
				this.fallbackTarget.webkitRequestFullScreen) ||
			// Mozilla
			(typeof this.fallbackTarget.mozRequestFullScreen === 'function' &&
				this.fallbackTarget.mozRequestFullScreen) ||
			(typeof this.fallbackTarget.mozRequestFullscreen === 'function' &&
				this.fallbackTarget.mozRequestFullscreen) ||
			(typeof this.fallbackTarget.mozEnterFullscreen === 'function' &&
				this.fallbackTarget.mozEnterFullscreen) ||
			(typeof this.fallbackTarget.mozEnterFullScreen === 'function' &&
				this.fallbackTarget.mozEnterFullScreen) ||
			// MS
			(typeof this.fallbackTarget.msRequestFullScreen === 'function' &&
				this.fallbackTarget.msRequestFullScreen) ||
			(typeof this.fallbackTarget.msRequestFullscreen === 'function' &&
				this.fallbackTarget.msRequestFullscreen) ||
			(typeof this.fallbackTarget.msEnterFullscreen === 'function' &&
				this.fallbackTarget.msEnterFullscreen) ||
			(typeof this.fallbackTarget.msEnterFullScreen === 'function' &&
				this.fallbackTarget.msEnterFullScreen) ||
			undefined
		)
	}

	/**
	 * Handle full-screen change events.
	 *
	 * @param event The `Event` interface.
	 */
	private onFullscreenChange = (event: Event): void => {
		const target = this.target

		if (event.target !== target) {
			return
		}

		const isFullscreenActive = this.isActive()

		this.logger.debug(
			{
				functionName: '.onFullscreenChange()',
				event,
				isActive: isFullscreenActive,
			},
			'full-screen change event.',
		)

		if (isFullscreenActive) {
			this.emit(FullscreenEvent.Enter, target)
			return
		}

		this.emit(FullscreenEvent.Exit, target)
	}

	/**
	 * Register full-screen change events.
	 *
	 */
	private registerListeners(): void {
		if (this.fallbackTarget) {
			this.logger.debug(
				{
					functionName: '.registerListeners()',
					VIDEO_FULLSCREEN_CHANGE_EVENTS,
					target: this.fallbackTarget,
				},
				'Register video event listeners,',
			)

			VIDEO_FULLSCREEN_CHANGE_EVENTS.forEach(event => {
				this.fallbackTarget?.addEventListener(event, this.onFullscreenChange)
			})
		}

		this.logger.debug(
			{ functionName: '.registerListeners()', FULLSCREEN_CHANGE_EVENTS },
			'Register document event listeners,',
		)

		FULLSCREEN_CHANGE_EVENTS.forEach(event => {
			document.addEventListener(event, this.onFullscreenChange)
		})
	}

	/**
	 * Unregister full-screen change events.
	 *
	 */
	private unregisterListeners(): void {
		if (this.fallbackTarget) {
			this.logger.debug(
				{
					functionName: '.unregisterListeners()',
					VIDEO_FULLSCREEN_CHANGE_EVENTS,
					target: this.fallbackTarget,
				},
				'Unegister video event listeners,',
			)

			VIDEO_FULLSCREEN_CHANGE_EVENTS.forEach(event => {
				this.fallbackTarget?.removeEventListener(event, this.onFullscreenChange)
			})
		}

		this.logger.debug(
			{ functionName: '.unregisterListeners()', FULLSCREEN_CHANGE_EVENTS },
			'Unregister document event listeners,',
		)

		FULLSCREEN_CHANGE_EVENTS.forEach(event => {
			document.removeEventListener(event, this.onFullscreenChange)
		})
	}
}
