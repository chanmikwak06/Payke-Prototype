// osascript -l JavaScript crop.js <in> <out.jpg|png> x y w h   (pixels, top-left origin)
ObjC.import('AppKit'); ObjC.import('CoreImage');
function run(a) {
  const ci = $.CIImage.imageWithContentsOfURL($.NSURL.fileURLWithPath(a[0])); const H = ci.extent.size.height;
  const [x, y, w, h] = a.slice(2).map(Number);
  const cg = $.CIContext.context.createCGImageFromRect(ci, $.CGRectMake(x, H - y - h, w, h));
  const rep = $.NSBitmapImageRep.alloc.initWithCGImage(cg);
  const png = /png$/i.test(a[1]);
  rep.representationUsingTypeProperties(png ? $.NSBitmapImageFileTypePNG : $.NSBitmapImageFileTypeJPEG, png ? $({}) : $({NSImageCompressionFactor: 0.9})).writeToFileAtomically(a[1], true);
  return `ok ${rep.pixelsWide}x${rep.pixelsHigh}`;
}
