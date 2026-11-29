
/* =========================================
   MORETHANONEDESIGN — MEDIA PROCESSOR
   ========================================= */

export const MEDIA_CONFIG = {
    supportedImages: [
        'image/png',
        'image/jpeg',
        'image/webp'
    ],

    supportedVideos: [
        'video/mp4',
        'video/quicktime'
    ],

    jpegQuality: 0.95,
    maxUploadSize: 50 * 1024 * 1024
};


/* =========================================
   PLATFORM REQUIREMENTS
   ========================================= */

export const PLATFORM_REQUIREMENTS = {
    instagram: {
        imageFormat: 'image/jpeg',
        extension: 'jpg',
        maxWidth: 1440,
        maxFileSize: 8 * 1024 * 1024,
        background: '#FFFFFF'
    }
};


/* =========================================
   FILE VALIDATION
   ========================================= */

export function validateMedia(file) {
    if (!(file instanceof File)) {
        throw new Error('No valid file selected.');
    }

    const isImage =
        MEDIA_CONFIG.supportedImages.includes(file.type);

    const isVideo =
        MEDIA_CONFIG.supportedVideos.includes(file.type);

    if (!isImage && !isVideo) {
        throw new Error('Unsupported file format.');
    }

    if (file.size > MEDIA_CONFIG.maxUploadSize) {
        throw new Error('File exceeds the 50 MB upload limit.');
    }

    return {
        valid: true,
        kind: isImage ? 'image' : 'video',
        name: file.name,
        type: file.type,
        size: file.size
    };
}


/* =========================================
   LOAD IMAGE
   ========================================= */

function loadImage(file) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const image = new Image();

        image.onload = () => {
            URL.revokeObjectURL(url);
            resolve(image);
        };

        image.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error('Unable to load image.'));
        };

        image.src = url;
    });
}


/* =========================================
   CANVAS TO BLOB
   ========================================= */

function canvasToBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => {
        canvas.toBlob(
            blob => {
                if (!blob) {
                    reject(new Error('Image conversion failed.'));
                    return;
                }

                resolve(blob);
            },
            type,
            quality
        );
    });
}


/* =========================================
   IMAGE CONVERSION
   ========================================= */

export async function convertImage(file, options = {}) {
    const {
        format = 'image/jpeg',
        extension = 'jpg',
        quality = MEDIA_CONFIG.jpegQuality,
        maxWidth = 1440,
        maxFileSize = 8 * 1024 * 1024,
        background = '#FFFFFF'
    } = options;

    const metadata = validateMedia(file);

    if (metadata.kind !== 'image') {
        throw new Error('Selected file is not an image.');
    }

    const image = await loadImage(file);

    const scale = Math.min(
        1,
        maxWidth / image.naturalWidth
    );

    const width = Math.max(
        1,
        Math.round(image.naturalWidth * scale)
    );

    const height = Math.max(
        1,
        Math.round(image.naturalHeight * scale)
    );

    const canvas = document.createElement('canvas');

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');

    if (!ctx) {
        throw new Error('Unable to initialize image processing.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (format === 'image/jpeg') {
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, width, height);
    }

    ctx.drawImage(image, 0, 0, width, height);

    let currentQuality = quality;

    let blob = await canvasToBlob(
        canvas,
        format,
        currentQuality
    );

    while (
        blob.size > maxFileSize &&
        currentQuality > 0.6
    ) {
        currentQuality = Math.max(
            0.6,
            currentQuality - 0.05
        );

        blob = await canvasToBlob(
            canvas,
            format,
            currentQuality
        );
    }

    if (blob.size > maxFileSize) {
        throw new Error(
            'Image exceeds the platform file size limit.'
        );
    }

    if (blob.type !== format) {
        throw new Error('Requested image format is not supported.');
    }

    const baseName = file.name.replace(/\.[^.]+$/, '');

    const convertedFile = new File(
        [blob],
        `${baseName}.${extension}`,
        {
            type: format,
            lastModified: Date.now()
        }
    );

    return {
        file: convertedFile,
        width,
        height,
        size: convertedFile.size,
        quality: currentQuality,
        format
    };
}


/* =========================================
   PLATFORM MEDIA PROCESSING
   ========================================= */

export async function prepareMediaForPlatform(
    file,
    platform
) {
    const metadata = validateMedia(file);

    const requirements =
        PLATFORM_REQUIREMENTS[platform];

    if (!requirements) {
        throw new Error(
            `Unsupported platform: ${platform}`
        );
    }

    if (metadata.kind === 'video') {
        throw new Error(
            'Automatic video publishing is not available yet.'
        );
    }

    const image = await loadImage(file);

    const aspectRatio =
        image.naturalWidth / image.naturalHeight;

    if (
        platform === 'instagram' &&
        (aspectRatio < 0.8 || aspectRatio > 1.91)
    ) {
        throw new Error(
            'Image aspect ratio is not supported for Instagram feed posts.'
        );
    }

    if (
        file.type === requirements.imageFormat &&
        file.size <= requirements.maxFileSize &&
        image.naturalWidth <= requirements.maxWidth
    ) {
        return {
            original: file,
            processed: file,
            converted: false,
            platform,
            width: image.naturalWidth,
            height: image.naturalHeight
        };
    }

    const result = await convertImage(
        file,
        requirements
    );

    return {
        original: file,
        processed: result.file,
        converted: true,
        platform,
        width: result.width,
        height: result.height
    };
}


/* =========================================
   MULTI-PLATFORM PREPARATION
   ========================================= */

export async function prepareMedia(file, platforms) {
    const metadata = validateMedia(file);

    const versions = {};

    for (const platform of new Set(platforms)) {
        versions[platform] =
            await prepareMediaForPlatform(
                file,
                platform
            );
    }

    return {
        original: file,
        metadata,
        versions
    };
}
