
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

        minWidth: 320,
        maxWidth: 1440,

        minAspectRatio: 0.8,
        maxAspectRatio: 1.91,

        maxFileSize: 8 * 1024 * 1024,

        background: '#FFFFFF',
        resizeMode: 'contain'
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

    if (file.size === 0) {
        throw new Error('The selected file is empty.');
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

            if (
                !image.naturalWidth ||
                !image.naturalHeight
            ) {
                reject(
                    new Error('Invalid image dimensions.')
                );

                return;
            }

            resolve(image);
        };

        image.onerror = () => {

            URL.revokeObjectURL(url);

            reject(
                new Error('Unable to load image.')
            );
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
                    reject(
                        new Error('Image conversion failed.')
                    );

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
   CALCULATE PLATFORM DIMENSIONS
   ========================================= */

function calculateDimensions(
    originalWidth,
    originalHeight,
    options = {}
) {

    const {
        minWidth = 320,
        maxWidth = 1440,
        minAspectRatio = 0.8,
        maxAspectRatio = 1.91
    } = options;

    const originalRatio =
        originalWidth / originalHeight;

    let targetRatio = originalRatio;

    if (originalRatio < minAspectRatio) {
        targetRatio = minAspectRatio;
    }

    if (originalRatio > maxAspectRatio) {
        targetRatio = maxAspectRatio;
    }

    const requiredWidth = Math.max(
        originalWidth,
        originalHeight * targetRatio
    );

    let width = Math.round(
        Math.min(
            maxWidth,
            Math.max(minWidth, requiredWidth)
        )
    );

    let height = Math.max(
        1,
        Math.round(width / targetRatio)
    );

    // Correct rounding at aspect ratio boundaries.

    if (width / height < minAspectRatio) {
        height = Math.floor(
            width / minAspectRatio
        );
    }

    if (width / height > maxAspectRatio) {
        height = Math.ceil(
            width / maxAspectRatio
        );
    }

    // Fit the complete image inside the canvas.

    const scale = Math.min(
        width / originalWidth,
        height / originalHeight
    );

    const drawWidth = originalWidth * scale;
    const drawHeight = originalHeight * scale;

    const offsetX = (width - drawWidth) / 2;
    const offsetY = (height - drawHeight) / 2;

    return {
        width,
        height,
        drawWidth,
        drawHeight,
        offsetX,
        offsetY,

        originalRatio,

        targetRatio: width / height,

        padded:
            Math.abs(width - drawWidth) > 1 ||
            Math.abs(height - drawHeight) > 1,

        resized:
            width !== originalWidth ||
            height !== originalHeight
    };
}


/* =========================================
   DRAW IMAGE
   ========================================= */

function drawImageToCanvas(
    image,
    dimensions,
    background,
    format
) {

    const canvas =
        document.createElement('canvas');

    canvas.width = dimensions.width;
    canvas.height = dimensions.height;

    const ctx = canvas.getContext('2d');

    if (!ctx) {
        throw new Error(
            'Unable to initialize image processing.'
        );
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (format === 'image/jpeg') {

        ctx.fillStyle = background;

        ctx.fillRect(
            0,
            0,
            canvas.width,
            canvas.height
        );
    }

    ctx.drawImage(
        image,
        dimensions.offsetX,
        dimensions.offsetY,
        dimensions.drawWidth,
        dimensions.drawHeight
    );

    return canvas;
}


/* =========================================
   IMAGE CONVERSION
   ========================================= */

export async function convertImage(
    file,
    options = {}
) {

    const {
        format = options.imageFormat || 'image/jpeg',
        extension = 'jpg',

        quality = MEDIA_CONFIG.jpegQuality,

        minWidth = 320,
        maxWidth = 1440,

        minAspectRatio = 0.8,
        maxAspectRatio = 1.91,

        maxFileSize = 8 * 1024 * 1024,

        background = '#FFFFFF'
    } = options;

    const metadata = validateMedia(file);

    if (metadata.kind !== 'image') {
        throw new Error(
            'Selected file is not an image.'
        );
    }

    const image = await loadImage(file);

    let currentMaxWidth = maxWidth;

    let currentQuality = quality;

    let dimensions;
    let blob;

    // Try quality compression first.
    // Reduce dimensions if compression is insufficient.

    while (true) {

        dimensions = calculateDimensions(
            image.naturalWidth,
            image.naturalHeight,
            {
                minWidth,
                maxWidth: currentMaxWidth,
                minAspectRatio,
                maxAspectRatio
            }
        );

        const canvas = drawImageToCanvas(
            image,
            dimensions,
            background,
            format
        );

        currentQuality = quality;

        blob = await canvasToBlob(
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

        canvas.width = 0;
        canvas.height = 0;

        if (blob.size <= maxFileSize) {
            break;
        }

        if (currentMaxWidth <= minWidth) {
            throw new Error(
                'Unable to reduce image to the platform file size limit.'
            );
        }

        currentMaxWidth = Math.max(
            minWidth,
            Math.floor(currentMaxWidth * 0.85)
        );
    }

    if (blob.type !== format) {
        throw new Error(
            'Requested image format is not supported.'
        );
    }

    const baseName =
        file.name.replace(/\.[^.]+$/, '');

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

        width: dimensions.width,
        height: dimensions.height,

        originalWidth: image.naturalWidth,
        originalHeight: image.naturalHeight,

        size: convertedFile.size,

        quality: currentQuality,

        format,

        padded: dimensions.padded,
        resized: dimensions.resized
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

    const correctFormat =
        file.type === requirements.imageFormat;

    const correctFileSize =
        file.size <= requirements.maxFileSize;

    const correctWidth =
        image.naturalWidth >= requirements.minWidth &&
        image.naturalWidth <= requirements.maxWidth;

    const correctAspectRatio =
        aspectRatio >= requirements.minAspectRatio &&
        aspectRatio <= requirements.maxAspectRatio;

    // Reuse original if it already meets
    // all platform requirements.

    if (
        correctFormat &&
        correctFileSize &&
        correctWidth &&
        correctAspectRatio
    ) {

        return {
            original: file,
            processed: file,

            converted: false,
            resized: false,
            padded: false,

            platform,

            width: image.naturalWidth,
            height: image.naturalHeight,

            originalWidth: image.naturalWidth,
            originalHeight: image.naturalHeight
        };
    }

    // Automatically convert and resize.
    // No cropping or stretching.

    const result = await convertImage(
        file,
        requirements
    );

    return {
        original: file,
        processed: result.file,

        converted: true,

        resized: result.resized,
        padded: result.padded,

        platform,

        width: result.width,
        height: result.height,

        originalWidth: result.originalWidth,
        originalHeight: result.originalHeight,

        quality: result.quality
    };
}


/* =========================================
   MULTI-PLATFORM PREPARATION
   ========================================= */

export async function prepareMedia(
    file,
    platforms
) {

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
