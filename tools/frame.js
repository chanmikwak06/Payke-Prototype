// osascript -l JavaScript frame.js <in> <out.png> [nocut]
// macOS Vision cutout (on-device), cropped to the subject, framed transparent 900x900: 78.6% high, max 60% wide.
ObjC.import('Foundation'); ObjC.import('Vision'); ObjC.import('CoreImage'); ObjC.import('AppKit');
function run(argv) {
  const ci = $.CIImage.imageWithContentsOfURL($.NSURL.fileURLWithPath(argv[0]));
  if (!ci || ci.isNil()) return 'bad input';
  let cut = ci, n = 0;
  if (argv.length < 3) {
    const h = $.VNImageRequestHandler.alloc.initWithCIImageOptions(ci, $({}));
    const req = $.VNGenerateForegroundInstanceMaskRequest.alloc.init;
    const err = Ref();
    if (!h.performRequestsError($([req]), err)) return 'vision failed';
    if (!req.results || req.results.count === 0) return 'no subject';
    const obs = req.results.objectAtIndex(0); n = obs.allInstances.count;
    const buf = obs.generateMaskedImageOfInstancesFromRequestHandlerCroppedToInstancesExtentError(obs.allInstances, h, true, err);
    if (!buf) return 'mask failed';
    cut = $.CIImage.imageWithCVPixelBuffer(buf);
  }
  const ctx = $.CIContext.context;
  const cg = ctx.createCGImageFromRect(cut, cut.extent);
  const rep0 = $.NSBitmapImageRep.alloc.initWithCGImage(cg);
  const W = rep0.pixelsWide, H = rep0.pixelsHigh;
  const S = 900, s = Math.min(S * 0.786 / H, S * 0.60 / W), dw = W * s, dh = H * s;
  const out = $.NSBitmapImageRep.alloc.initWithBitmapDataPlanesPixelsWidePixelsHighBitsPerSampleSamplesPerPixelHasAlphaIsPlanarColorSpaceNameBytesPerRowBitsPerPixel(null, S, S, 8, 4, true, false, $.NSDeviceRGBColorSpace, 0, 0);
  $.NSGraphicsContext.saveGraphicsState;
  const g = $.NSGraphicsContext.graphicsContextWithBitmapImageRep(out);
  g.imageInterpolation = $.NSImageInterpolationHigh;
  $.NSGraphicsContext.setCurrentContext(g);
  rep0.drawInRectFromRectOperationFractionRespectFlippedHints($.NSMakeRect((S - dw) / 2, (S - dh) / 2, dw, dh), $.NSZeroRect, $.NSCompositingOperationSourceOver, 1, true, $());
  g.flushGraphics; $.NSGraphicsContext.restoreGraphicsState;
  out.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $({})).writeToFileAtomically(argv[1], true);
  return `ok ${n} subject(s), src ${ci.extent.size.width}x${ci.extent.size.height}, crop ${W}x${H}`;
}
