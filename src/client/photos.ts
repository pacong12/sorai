import PhotoSwipe from "photoswipe";

export type PhotoWords = { close: string; previous: string; next: string };

const FALLBACK_PX = 1600;

/** The pictures on the page, whole and as large as the screen allows. */
export function openPhotos(images: HTMLImageElement[], index: number, words: PhotoWords, calm: boolean): void {
  const viewer = new PhotoSwipe({
    // A photo further down may not have loaded, so its shape is corrected as soon as it is known.
    dataSource: images.map((image) => ({ src: image.currentSrc || image.src, width: image.naturalWidth || FALLBACK_PX, height: image.naturalHeight || FALLBACK_PX, element: image, alt: image.alt })),
    index,
    closeTitle: words.close,
    arrowPrevTitle: words.previous,
    arrowNextTitle: words.next,
    zoom: false,
    counter: images.length > 1,
    bgOpacity: 0.92,
    showHideAnimationType: calm ? "none" : "fade",
    returnFocus: true,
  });
  viewer.on("loadComplete", ({ slide, content }) => {
    const { element } = content;
    if (!(element instanceof HTMLImageElement) || !element.naturalWidth) return;
    if (content.width === element.naturalWidth && content.height === element.naturalHeight) return;
    content.width = element.naturalWidth;
    content.height = element.naturalHeight;
    content.data.width = content.width;
    content.data.height = content.height;
    slide.width = content.width;
    slide.height = content.height;
    slide.calculateSize();
    slide.currZoomLevel = slide.zoomLevels.initial;
    slide.zoomAndPanToInitial();
    slide.applyCurrentZoomPan();
    slide.updateContentSize(true);
  });
  viewer.init();
}
