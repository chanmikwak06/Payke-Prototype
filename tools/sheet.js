// osascript -l JavaScript sheet.js <out.jpg> <cell px> <img...> : contact sheet, 4 per row, white bg
ObjC.import('AppKit');
function run(a) {
  const out = a[0], C = +a[1], files = a.slice(2), cols = Math.min(4, files.length), rows = Math.ceil(files.length / cols);
  const rep = $.NSBitmapImageRep.alloc.initWithBitmapDataPlanesPixelsWidePixelsHighBitsPerSampleSamplesPerPixelHasAlphaIsPlanarColorSpaceNameBytesPerRowBitsPerPixel(null, cols*C, rows*C, 8, 4, true, false, $.NSDeviceRGBColorSpace, 0, 0);
  const g = $.NSGraphicsContext.graphicsContextWithBitmapImageRep(rep); $.NSGraphicsContext.setCurrentContext(g);
  $.NSColor.colorWithCalibratedRedGreenBlueAlpha(0.85,0.85,0.85,1).setFill; $.NSRectFill($.NSMakeRect(0,0,cols*C,rows*C));
  files.forEach((f, i) => { const im = $.NSImage.alloc.initWithContentsOfFile(f); if (!im || im.isNil()) return;
    const s = im.size, k = Math.min((C-8)/s.width, (C-8)/s.height), w = s.width*k, h = s.height*k;
    const x = (i%cols)*C + (C-w)/2, y = (rows-1-Math.floor(i/cols))*C + (C-h)/2;
    im.drawInRectFromRectOperationFraction($.NSMakeRect(x,y,w,h), $.NSZeroRect, $.NSCompositingOperationSourceOver, 1); });
  g.flushGraphics;
  rep.representationUsingTypeProperties($.NSBitmapImageFileTypeJPEG, $({})).writeToFileAtomically(out, true); return 'ok';
}
