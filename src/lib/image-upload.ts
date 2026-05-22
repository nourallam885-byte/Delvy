
import imageCompression from 'browser-image-compression';

const IMGBB_API_KEY = '02435ca7f370d8da55c5abb8363a35ca';

export async function compressAndUploadImage(imageFile: File): Promise<string | null> {
    const options = {
        maxSizeMB: 1,
        maxWidthOrHeight: 1920,
        useWebWorker: true,
    };

    try {
        const compressedFile = await imageCompression(imageFile, options);

        const formData = new FormData();
        formData.append('image', compressedFile);

        const response = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
            method: 'POST',
            body: formData,
        });

        const result = await response.json();
        if (result.success) {
            return result.data.url;
        } else {
            console.error('ImgBB upload failed:', result);
            return null;
        }
    } catch (error) {
        console.error('Error compressing or uploading image:', error);
        return null;
    }
}
