import { buildImagePreviewUris } from './imageUploadPreview';

describe('buildImagePreviewUris', () => {
  it('keeps absolute existing urls and appends new local files in order', () => {
    const resolve = (url: string) => url;
    expect(
      buildImagePreviewUris(
        ['https://cdn.example.com/a.jpg', 'https://cdn.example.com/b.jpg'],
        ['file:///new-1.jpg', 'file:///new-2.jpg'],
        resolve,
      ),
    ).toEqual([
      'https://cdn.example.com/a.jpg',
      'https://cdn.example.com/b.jpg',
      'file:///new-1.jpg',
      'file:///new-2.jpg',
    ]);
  });

  it('uses the original path when a url cannot be resolved', () => {
    const resolve = () => null;
    expect(buildImagePreviewUris(['/media/photo.jpg'], ['file:///local.jpg'], resolve)).toEqual([
      '/media/photo.jpg',
      'file:///local.jpg',
    ]);
  });

  it('prefixes relative paths when the resolver returns an absolute url', () => {
    const resolve = (url: string) =>
      url.startsWith('http') ? url : `https://api.example.com${url}`;
    expect(buildImagePreviewUris(['/media/photo.jpg'], [], resolve)).toEqual([
      'https://api.example.com/media/photo.jpg',
    ]);
  });
});
