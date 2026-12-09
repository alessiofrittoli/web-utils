import { getMediaMatches } from '@/browser-api/media-queries'
import { UAParser } from 'ua-parser-js'

export interface DeviceInfo {
	/**
	 * Device informations.
	 *
	 */
	readonly device: UAParser.IDevice
	/**
	 * Device browser informations.
	 *
	 */
	readonly browser: UAParser.IBrowser
	/**
	 * Device CPU informations.
	 *
	 */
	readonly cpu: UAParser.ICPU
	/**
	 * Device engine informations.
	 *
	 */
	readonly engine: UAParser.IEngine
	/**
	 * Device OS informations.
	 *
	 */
	readonly os: UAParser.IOS
}

/**
 * Use this media query to check if document currently matches the portrait device orientation.
 *
 */
export const portraitMediaQuery = '(orientation:portrait)'

/**
 * Check if device is in portrait orientation.
 *
 * @returns `true` if the device is in portrait orientation when this function is executed, `false` otherwise.
 */
export const isPortrait = (): boolean => getMediaMatches(portraitMediaQuery)

/**
 * Parse User Agent.
 *
 * @param userAgent (Optional) The User Agent string to parse or an instance of `UAParser`. Default: `navigator.userAgent`.
 * @returns A new instance of `UAParser`.
 */
export const parseUserAgent = (userAgent?: string | UAParser): UAParser =>
	typeof userAgent === 'string' || typeof userAgent === 'undefined' ? new UAParser(userAgent) : userAgent

/**
 * Check whether the current device is a tablet device.
 *
 * @param userAgent (Optional) The User Agent string to check or an instance of `UAParser`. Default: `navigator.userAgent`.
 * @returns `true` if the current device is a tablet device, `false` otherwise.
 */
export const isTablet = (userAgent?: string | UAParser): boolean =>
	parseUserAgent(userAgent).getDevice().is('tablet')

/**
 * Check whether the current device is a mobile device.
 *
 * @param userAgent (Optional) The User Agent string to check or an instance of `UAParser`. Default: `navigator.userAgent`.
 * @returns `true` if the current device is a mobile device, `false` otherwise.
 */
export const isMobile = (userAgent?: string | UAParser): boolean =>
	parseUserAgent(userAgent).getDevice().is('mobile')

/**
 * Check whether the current device is a desktop device.
 *
 * @param userAgent (Optional) The User Agent string to check or an instance of `UAParser`. Default: `navigator.userAgent`.
 * @returns `true` if the current device is a desktop device, `false` otherwise.
 */
export const isDesktop = (userAgent?: string | UAParser): boolean =>
	!isTablet(userAgent) && !isMobile(userAgent)

/**
 * Check whether the current device is an Android device.
 *
 * @param userAgent (Optional) The User Agent string to check or an instance of `UAParser`. Default: `navigator.userAgent`.
 * @returns `true` if the current device is an Android device, `false` otherwise.
 */
export const isAndroid = (userAgent?: string | UAParser): boolean =>
	parseUserAgent(userAgent).getOS().is('android')

/**
 * Check whether the current device is an iOS device.
 *
 * @param userAgent (Optional) The User Agent string to check or an instance of `UAParser`. Default: `navigator.userAgent`.
 * @returns `true` if the current device is an iOS device, `false` otherwise.
 */
export const isIOS = (userAgent?: string | UAParser): boolean => {
	const ua = parseUserAgent(userAgent)
	const uaString = ua.getUA().toLowerCase()

	return (
		ua.getOS().is('ios') ||
		uaString.includes('ipad') ||
		// iPadOS 13+ reports "Mac OS"
		(uaString.includes('macintosh') && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1)
	)
}

/**
 * Check if device has a touch screen.
 *
 * @returns	`true` if device has a touch screen, `false` otherwise.
 */
export const isTouchScreen = (): boolean =>
	(typeof window !== 'undefined' &&
		'ontouchstart' in window &&
		typeof window.ontouchstart === 'function') ||
	(typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
	(typeof navigator !== 'undefined' &&
		'msMaxTouchPoints' in navigator &&
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		(navigator.msMaxTouchPoints as any) > 0)

/**
 * Check whether the current browser is Safari.
 *
 * @param userAgent (Optional) The User Agent string to check or an instance of `UAParser`. Default: `navigator.userAgent`.
 *
 * @returns `true` if the current browser is Safari, `false` otherwise.
 */
export const isSafari = (userAgent?: string | UAParser): boolean => {
	const browser = parseUserAgent(userAgent).getBrowser()

	return browser.is('safari') || browser.is('mobile safari')
}

/**
 * Get device informations.
 *
 * @param userAgent (Optional) The User Agent string to check or an instance of `UAParser`. Default: `navigator.userAgent`.
 *
 * @returns An object describing retrieved `DeviceInfo`.
 */
export const getDeviceInfo = (userAgent?: string | UAParser): DeviceInfo => {
	const ua = parseUserAgent(userAgent)

	const device = ua.getDevice()
	const browser = ua.getBrowser()
	const cpu = ua.getCPU()
	const engine = ua.getEngine()
	const os = ua.getOS()

	return {
		device: {
			...device,
			// TODO: add types for query string
			is(...args: Parameters<typeof device.is>) {
				const [_query] = args

				const query = _query.toLowerCase()

				switch (query) {
					case 'touch':
					case 'touchscreen':
						return isTouchScreen()

					case 'portrait':
						return isPortrait()

					case 'ios':
						return isIOS(ua)

					default:
						return device.is(...args)
				}
			},
			toString: () => device.toString(),
			withClientHints: () => device.withClientHints(),
			withFeatureCheck: () => device.withFeatureCheck(),
		},
		browser: {
			...browser,
			// TODO: add types for query string
			is(...args: Parameters<typeof browser.is>) {
				const [_query] = args

				const query = _query.toLowerCase()

				switch (query) {
					case 'safari':
						return isSafari(ua)
					default:
						return browser.is(...args)
				}
			},
			toString: () => browser.toString(),
			withClientHints: () => browser.withClientHints(),
			withFeatureCheck: () => browser.withFeatureCheck(),
		},
		cpu,
		engine,
		os: {
			...os,
			// TODO: add types for query string
			is(...args: Parameters<typeof os.is>) {
				const [_query] = args

				const query = _query.toLowerCase()

				switch (query) {
					case 'ios':
						return isIOS(ua)

					default:
						return os.is(...args)
				}
			},
			toString: () => os.toString(),
			withClientHints: () => os.withClientHints(),
			withFeatureCheck: () => os.withFeatureCheck(),
		},
	}
}
