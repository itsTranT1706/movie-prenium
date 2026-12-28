export interface ImageConverterPort {
  /**
   * Decodes the picture and draws it again as WebP. Whatever else the file carried (EXIF with a location, a script after
   * the last pixel, a second file inside) is not part of the pixels and does not survive. Throws IMAGE_INVALID for
   * anything but a JPEG, PNG, WebP or GIF of a sane size.
   */
  toCleanWebp(data: Buffer): Promise<Buffer>;
}

export const IMAGE_CONVERTER = Symbol('IMAGE_CONVERTER');
