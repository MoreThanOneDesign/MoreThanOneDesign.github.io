/* ==========================================
   MORETHANONE PLATFORM
   IMAGE SERVICE
========================================== */

export const ImageService = {
    allowedTypes: [
        "image/png",
        "image/jpeg",
        "image/webp"
    ],

    createImages(fileList) {
        if (!fileList || fileList.length === 0) {
            return [];
        }

        return Array.from(fileList)
            .filter((file) => this.isAllowedType(file))
            .map((file) => ({
                id: crypto.randomUUID(),
                name: file.name,
                type: file.type,
                size: file.size,
                sizeLabel: this.formatFileSize(file.size),
                previewUrl: URL.createObjectURL(file),
                altText: ""
            }));
    },

    isAllowedType(file) {
        return this.allowedTypes.includes(file.type);
    },

    removeImage(images, imageId) {
        const image = images.find(
            (currentImage) => currentImage.id === imageId
        );

        if (image?.previewUrl) {
            URL.revokeObjectURL(image.previewUrl);
        }

        return images.filter(
            (currentImage) => currentImage.id !== imageId
        );
    },

    setAltText(images, imageId, value) {
        return images.map((image) => {
            if (image.id !== imageId) {
                return image;
            }

            return {
                ...image,
                altText: value
            };
        });
    },

    formatFileSize(bytes) {
        if (bytes < 1024) {
            return `${bytes} B`;
        }

        if (bytes < 1024 * 1024) {
            return `${(bytes / 1024).toFixed(1)} KB`;
        }

        return `${(
            bytes /
            (1024 * 1024)
        ).toFixed(1)} MB`;
    }
};