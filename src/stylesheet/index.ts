import { Url, type UrlInput } from '@alessiofrittoli/url-utils'
import { fetch } from '@alessiofrittoli/fetcher'

/**
 * Represents a URL stylesheet as a simple URL input, URL object or as an object
 * with URL and fetch configuration options.
 */
export type UrlStylesheet =
	| UrlInput
	| {
			/**
			 * The URL string or a URL object of the stylesheet to load.
			 *
			 */
			url: UrlInput
			/**
			 * Indicates whether to fetch the given URL.
			 *
			 * @default false
			 */
			fetch?: boolean
	  }

/**
 * Represents a style input.
 *
 * @property {UrlStylesheet}	- A URL string or input pointing to a stylesheet file URL.
 * @property {HTMLStyleElement}	- An HTML style element containing CSS rules.
 * @property {CSSStyleSheet}	- A CSS stylesheet object.
 * @property {StyleSheetList}	- A collection of CSS stylesheets.
 */
export type Style = UrlStylesheet | HTMLStyleElement | CSSStyleSheet | StyleSheetList

/**
 * Represents a single style object or an array of style objects.
 *
 * @typeParam Style The style object type. See {@link Style}.
 */
export type Styles = Style | Style[]

export type CloneStyleSheetsReturn = (HTMLStyleElement | HTMLLinkElement)[]

/**
 * Clones a StyleSheetList or array of CSSStyleSheets into an array of `HTMLStyleElement` objects.
 *
 * This function extracts CSS rules from each stylesheet and creates corresponding `<style>`
 * elements containing the serialized CSS text. If an error occurs while processing a stylesheet,
 * the error is logged and that stylesheet is skipped.
 *
 * @param styles The source `StyleSheetList` or array of `CSSStyleSheet` objects to clone.
 *
 * @returns An array of `HTMLStyleElement` objects, each containing the CSS rules from the source stylesheets.
 *          Failed stylesheets are filtered out and not included in the result.
 *
 * @example
 *
 * ```ts
 * const styles = cloneStyleSheetList( document.styleSheets )
 * styles.forEach( style => shadowRoot.appendChild( style ) )
 * ```
 *
 * Requires the following packages to be installed:
 *
 * - [`@alessiofrittoli/url-utils`](https://npmjs.com/package/@alessiofrittoli/url-utils)
 * - [`@alessiofrittoli/fetcher`](https://npmjs.com/package/@alessiofrittoli/fetcher)
 */
export const cloneStyleSheetList = (styles: StyleSheetList | CSSStyleSheet[]): HTMLStyleElement[] =>
	[...styles]
		.map(({ cssRules }) => {
			try {
				if (cssRules.length <= 0) return

				const style = document.createElement('style')

				Array.from(cssRules).forEach(rule => {
					style.appendChild(document.createTextNode(rule.cssText))
				})

				return style
			} catch (error) {
				console.error('Error while cloning styles.', error)
			}
		})
		.filter(Boolean) as HTMLStyleElement[]

/**
 * Clones a `HTMLStyleElement` or an array of `HTMLStyleElement` into an array of `HTMLStyleElement` objects.
 *
 * This function extracts CSS rules from each stylesheet and creates corresponding `<style>`
 * elements containing the serialized CSS text. If an error occurs while processing a stylesheet,
 * the error is logged and that stylesheet is skipped.
 *
 * @param styles The source `HTMLStyleElement` or array of `HTMLStyleElement` objects to clone.
 *
 * @returns An array of `HTMLStyleElement` objects, each containing the CSS rules from the source stylesheets.
 *          Failed stylesheets are filtered out and not included in the result.
 *
 * @example
 *
 * ```ts
 * const styles = clonseStyleElements( document.querySelectorAll( 'style' ) )
 * ```
 *
 * Requires the following packages to be installed:
 *
 * - [`@alessiofrittoli/url-utils`](https://npmjs.com/package/@alessiofrittoli/url-utils)
 * - [`@alessiofrittoli/fetcher`](https://npmjs.com/package/@alessiofrittoli/fetcher)
 */
export const clonseStyleElements = (
	styleElements: HTMLStyleElement | HTMLStyleElement[],
): HTMLStyleElement[] =>
	(!Array.isArray(styleElements) ? [styleElements] : styleElements).map(style => {
		const target = document.createElement('style')
		target.appendChild(document.createTextNode(style.textContent || style.innerText || style.innerHTML))
		return target
	})

/**
 * Clones a `UrlStylesheet` or an array of `UrlStylesheet` into an array of `HTMLLinkElement | HTMLStyleElement` objects.
 *
 * @param styleUrls The source `UrlStylesheet` or array of `UrlStylesheet` objects to clone.
 *
 * @returns The stylesheet `HTMLLinkElement` or `HTMLStyleElement` when using fetch strategy.
 *
 * Requires the following packages to be installed:
 *
 * - [`@alessiofrittoli/url-utils`](https://npmjs.com/package/@alessiofrittoli/url-utils)
 * - [`@alessiofrittoli/fetcher`](https://npmjs.com/package/@alessiofrittoli/fetcher)
 */
export const cloneUrlStylesheets = (
	styleUrls: UrlStylesheet | UrlStylesheet[],
): Promise<PromiseSettledResult<HTMLLinkElement | HTMLStyleElement>[]> =>
	Promise.allSettled(
		(!Array.isArray(styleUrls) ? [styleUrls] : styleUrls).map(async urlInput => {
			const isUrlString = typeof urlInput === 'string'

			const url =
				(!isUrlString && 'url' in urlInput && Url.format(urlInput.url)) ||
				Url.format(urlInput as UrlInput)

			const fetchUrl = (!isUrlString && 'fetch' in urlInput && urlInput.fetch) ?? false

			if (!fetchUrl) {
				const link = document.createElement('link')
				link.rel = 'stylesheet'
				link.href = url

				return link
			}

			const { data, error } = await fetch<string>(url)

			if (error) {
				console.error('Error while fetching the given style URL.', error)
				throw error
			}

			const style = document.createElement('style')

			style.appendChild(document.createTextNode(data))

			return style
		}),
	)

/**
 * Clones style sheets from various sources into new HTMLStyleElement nodes.
 *
 * @param styles A style source or array of style sources. Style source an be:
 *   - `StyleSheetList`: A list of stylesheets.
 *   - `CSSStyleSheet` A single stylesheet object.
 *   - `HTMLStyleElement`: A style DOM element.
 *   - `UrlStylesheet`: A URL stylesheet as a simple URL input, URL object or as an object with URL and fetch configuration options.
 *
 * @returns A promise that resolves to an array of cloned HTMLStyleElement and HTMLLinkElement nodes.
 *   For inline styles and StyleSheetLists, returns HTMLStyleElement nodes.
 *   For URL-based stylesheets, returns HTMLLinkElement nodes (or HTMLStyleElement if fetch is true).
 *   Failed operations are silently ignored.
 *
 * @remarks
 * - When a URL stylesheet has `fetch: true`, the stylesheet content is fetched and embedded as inline CSS.
 * - When `fetch: false` (default), a link element is created instead.
 * - URL parsing is handled through the Url utility with support for both string and `UrlInput` object formats.
 *
 * Requires the following packages to be installed:
 *
 * - [`@alessiofrittoli/url-utils`](https://npmjs.com/package/@alessiofrittoli/url-utils)
 * - [`@alessiofrittoli/fetcher`](https://npmjs.com/package/@alessiofrittoli/fetcher)
 */
export const cloneStyleSheets = async (styles: Styles): Promise<CloneStyleSheetsReturn> => {
	if (!Array.isArray(styles)) {
		return cloneStyleSheets([styles])
	}

	const styleNodes: CloneStyleSheetsReturn = []

	/**
	 * An array of input `StyleSheetList`.
	 *
	 * A simple DOM elements clone will be applied.
	 */
	const styleSheetList: StyleSheetList[] = []
	/**
	 * An array of input `CSSStyleSheet`.
	 *
	 * A simple DOM elements clone will be applied.
	 */
	const styleSheets: CSSStyleSheet[] = []
	/**
	 * An array of input `HTMLStyleElement`.
	 *
	 * A simple DOM elements clone will be applied.
	 */
	const styleElements: HTMLStyleElement[] = []
	/**
	 * An array of input `UrlStylesheet`.
	 *
	 * Potentially fetch styles.
	 */
	const styleUrls: UrlStylesheet[] = []

	styles.forEach(style => {
		if (style instanceof StyleSheetList) {
			styleSheetList.push(style)
			return
		}
		if (style instanceof CSSStyleSheet) {
			styleSheets.push(style)
			return
		}
		if (style instanceof HTMLStyleElement) {
			styleElements.push(style)
			return
		}

		styleUrls.push(style)
	})

	if (styleSheetList.length > 0) {
		styleNodes.push(...styleSheetList.flatMap(styleSheetList => cloneStyleSheetList(styleSheetList)))
	}

	if (styleSheets.length > 0) {
		styleNodes.push(...cloneStyleSheetList(styleSheets))
	}

	if (styleElements.length > 0) {
		styleNodes.push(...clonseStyleElements(styleElements))
	}

	const urlStyleSheets = (await cloneUrlStylesheets(styleUrls))
		.map(result => {
			if (result.status === 'fulfilled') {
				return result.value
			}
		})
		.filter(Boolean) as (HTMLLinkElement | HTMLStyleElement)[]

	styleNodes.push(...urlStyleSheets)

	return styleNodes
}

export type CssFilter =
	| 'blur'
	| 'brightness'
	| 'contrast'
	| 'drop-shadow'
	| 'grayscale'
	| 'hue-rotate'
	| 'invert'
	| 'opacity'
	| 'saturate'
	| 'sepia'
	| 'url'

export type Processing = Partial<Record<CssFilter, string>>

export const formatCssFilters = (...args: (Processing | Processing[] | undefined)[]): string[] => {
	const entries = args.filter(Boolean).flat() as Processing[]

	return entries
		.map(entry =>
			Array.from(Object.entries(entry)).map(([filter, value]) => value && `${filter}(${value})`),
		)
		.filter(Boolean)
		.flat()
}
