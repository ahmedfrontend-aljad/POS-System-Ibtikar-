import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  standalone: true,
  name: 'imageTransform',
})
export class ImageTransformPipe implements PipeTransform {
  imageSignatures: { [key: string]: string } = {
    iVBORw: 'png',
    '/9j/': 'jpeg',
    R0lG: 'gif',
    Qk02: 'bmp',
    II: 'tiff',
    MM: 'tiff',
    UklGR: 'webp',
    ftyp: 'heif',
  };

  transform(value: any): any {
    if (!value) return null;
    return `data:image/${this.detectImageType(value)};base64,${value}`;
  }

  detectImageType(value: string): string | null {
    for (const [prefix, type] of Object.entries(this.imageSignatures)) {
      if (value.startsWith(prefix)) {
        return type;
      }
    }
    if (this.isSvg(value)) {
      return 'svg';
    }
    return null;
  }

  isSvg(base64String: string): boolean {
    const binaryString = this.base64ToBinary(base64String);
    const uint8Array = new Uint8Array(binaryString);
    const decodedString = new TextDecoder().decode(uint8Array);
    return decodedString.trim().startsWith('<svg');
  }

  base64ToBinary(base64String: string): number[] {
    let length = base64String.length;
    let binaryArray = [];
    for (let i = 0; i < length; i++) {
      binaryArray.push(base64String.charCodeAt(i));
    }
    return binaryArray;
  }
}
