// utils/audioUtils.ts
export const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        // Remove the "data:mime/type;base64," prefix
        const base64String = reader.result.split(',')[1];
        if (base64String) {
          resolve(base64String);
        } else {
          // This case might happen if the blob is empty or result is just "data:,"
          reject(new Error('Failed to extract base64 data from blob.'));
        }
      } else {
        reject(new Error('Failed to convert blob to base64 string: result is not a string.'));
      }
    };
    reader.onerror = (error) => {
        console.error("FileReader error:", error);
        reject(new Error('FileReader failed to read blob.'));
    }
    reader.readAsDataURL(blob);
  });
};
