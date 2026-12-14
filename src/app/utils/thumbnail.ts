const THUMB_SIDE = 1000; // lato lungo: basta per le schede della galleria anche sugli schermi densi

// Miniatura JPG di una foto, creata nel browser (il server non spende memoria e la rotazione
// dello scatto è già applicata). null se il browser non sa leggere il file: si usa la foto intera
export async function makeThumbnail(file: File): Promise<Blob | null> {
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, THUMB_SIDE / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    return await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.8));
  } catch {
    return null;
  }
}
