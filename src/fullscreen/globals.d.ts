/**
 * `Document` Webkit full-screen APIs augmentations.
 *
 * [Apple Developer Documentation](https://developer.apple.com/documentation/tvmljs/document)
 */
interface Document {
	/**
	 * The read-only webkitFullscreenEnabled property on the Document interface indicates whether or not fullscreen mode is available.
	 *
	 * [Apple Developer Documentation](https://developer.apple.com/documentation/webkitjs/document/1630333-webkitfullscreenenabled)
	 */
	readonly webkitFullscreenEnabled?: boolean

	/**
	 * Returns document's fullscreen element.
	 *
	 * [Apple Developer Documentation](https://developer.apple.com/documentation/webkitjs/document/1631726-webkitfullscreenelement)
	 */
	readonly webkitFullscreenElement?: Element

	/**
	 * Returns document's fullscreen element.
	 *
	 * [Apple Developer Documentation][https://developer.apple.com/documentation/webkitjs/document/1629974-webkitcurrentfullscreenelement]
	 */
	readonly webkitCurrentFullScreenElement?: Element

	/**
	 * Exits full-screen.
	 *
	 * [Apple Developer Documentation](https://developer.apple.com/documentation/webkitjs/document/1630134-webkitexitfullscreen)
	 */
	webkitExitFullscreen?(): void | Promise<void>

	/**
	 * Exits full-screen.
	 *
	 * [Apple Developer Documentation](https://developer.apple.com/documentation/webkitjs/document/1629556-webkitcancelfullscreen)
	 */
	webkitCancelFullScreen?(): void | Promise<void>
}

/**
 * `Document` legacy non-standard full-screen APIs augmentations.
 *
 */
interface Document {
	/**
	 * Returns document's fullscreen element.
	 *
	 */
	readonly mozFullscreenElement?: Element

	/**
	 * Returns document's fullscreen element.
	 *
	 */
	readonly msFullscreenElement?: Element

	exitFullScreen?(): void | Promise<void>
	cancelFullscreen?(): void | Promise<void>
	cancelFullScreen?(): void | Promise<void>

	mozExitFullscreen?(): void | Promise<void>
	mozExitFullScreen?(): void | Promise<void>
	mozCancelFullscreen?(): void | Promise<void>
	mozCancelFullScreen?(): void | Promise<void>

	msExitFullscreen?(): void | Promise<void>
	msExitFullScreen?(): void | Promise<void>
	msCancelFullscreen?(): void | Promise<void>
	msCancelFullScreen?(): void | Promise<void>
}

/**
 * `HTMLVideoElement` Webkit full-screen APIs augmentations.
 *
 * [Apple Developer Documentation](https://developer.apple.com/documentation/webkitjs/htmlvideoelement)
 */
interface HTMLVideoElement {
	/**
	 * Indicates whether the video can be played in full-screen mode.
	 *
	 * [Apple Developer Documentation](https://developer.apple.com/documentation/webkitjs/htmlvideoelement/1628805-webkitsupportsfullscreen)
	 */
	readonly webkitSupportsFullscreen?: boolean

	/**
	 * Indicates whether the video is displaying in full-screen mode.
	 *
	 * [Apple Developer Documentation](https://developer.apple.com/documentation/webkitjs/htmlvideoelement/1630493-webkitdisplayingfullscreen)
	 */
	readonly webkitDisplayingFullscreen?: boolean

	/**
	 * Indicates whether the video is currently playing on a remote wireless device.
	 *
	 * [Apple Developer Documentation](https://developer.apple.com/documentation/webkitjs/htmlmediaelement/1634003-webkitcurrentplaybacktargetiswir)
	 */
	readonly webkitCurrentPlaybackTargetIsWireless?: boolean

	/**
	 * Enters fullscreen mode.
	 *
	 * [Apple Developer Documentation](https://developer.apple.com/documentation/webkitjs/htmlvideoelement/1633500-webkitenterfullscreen)
	 */
	webkitEnterFullscreen?(): void | Promise<void>

	/**
	 * Enters fullscreen mode.
	 *
	 * [Apple Developer Documentation](https://developer.apple.com/documentation/webkitjs/htmlvideoelement/1630649-webkitenterfullscreen)
	 */
	webkitEnterFullScreen?(): void | Promise<void>

	/**
	 * Enters fullscreen mode.
	 *
	 * @deprecated use `.webkitEnterFullscreen()` instead.
	 *
	 * [Apple Developer Documentation](https://developer.apple.com/documentation/webkit/domelement/webkitrequestfullscreen(_:))
	 */
	webkitRequestFullScreen?(): void | Promise<void>

	/**
	 * Exits fullscreen mode.
	 *
	 * [Apple Developer Documentation](https://developer.apple.com/documentation/webkitjs/htmlvideoelement/1629468-webkitexitfullscreen)
	 */
	webkitExitFullscreen?(): void | Promise<void>

	/**
	 * Exits fullscreen mode.
	 *
	 * [Apple Developer Documentation](https://developer.apple.com/documentation/webkitjs/htmlvideoelement/1628991-webkitexitfullscreen)
	 */
	webkitExitFullScreen?(): void | Promise<void>

	/**
	 * Prompt the user to select an available remote playback device and give permission for the current media to be played using that device.
	 *
	 * [Apple Developer Documentation](https://developer.apple.com/documentation/webkitjs/htmlmediaelement/1632172-webkitshowplaybacktargetpicker)
	 */
	webkitShowPlaybackTargetPicker?(): void | Promise<void>
}

/**
 * `HTMLVideoElement` legacy non-standard full-screen APIs augmentations.
 *
 */
interface HTMLVideoElement {
	mozRequestFullScreen?(): void | Promise<void>
	mozRequestFullscreen?(): void | Promise<void>
	mozEnterFullscreen?(): void | Promise<void>
	mozEnterFullScreen?(): void | Promise<void>
	msRequestFullScreen?(): void | Promise<void>
	msRequestFullscreen?(): void | Promise<void>
	msEnterFullscreen?(): void | Promise<void>
	msEnterFullScreen?(): void | Promise<void>
}
