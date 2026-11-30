
/* =========================================
   MORETHANONEDESIGN
   UNIVERSAL MEDIA PROCESSOR
   ========================================= */

const MB = 1024 * 1024;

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

    maxUploadSize: 50 * MB,

    metadataTimeout: 15000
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

        maxFileSize: 8 * MB,

        background: '#FFFFFF',
        resizeMode: 'contain',

        postTypes: {

            image: {
                allowedKinds: ['image'],
                minItems: 1,
                maxItems: 1
            },

            carousel: {
                allowedKinds: ['image'],
                minItems: 2,
                maxItems: 10,

                fixedWidth: 1080,
                fixedHeight: 1350
            },

            reel: {
                allowedKinds: ['video'],
                minItems: 1,
                maxItems: 1,

                video: {
                    formats: ['video/mp4'],

                    minDuration: 3,
                    maxDuration: 900,

                    minWidth: 320,
                    minHeight: 320,

                    maxWidth: 1920,
                    maxHeight: 1920,

                    preferredAspectRatio: 9 / 16,

                    maxFileSize: 50 * MB
                }
            },

            story: {
                allowedKinds: ['image', 'video'],
                minItems: 1,
                maxItems: 1,

                fixedWidth: 1080,
                fixedHeight: 1920,

                video: {
                    formats: ['video/mp4'],

                    minDuration: 3,
                    maxDuration: 60,

                    minWidth: 320,
                    minHeight: 320,

                    maxWidth: 1920,
                    maxHeight: 1920,

                    preferredAspectRatio: 9 / 16,

                    maxFileSize: 50 * MB
                }
            }
        }
    }
};


/* =========================================
   FILE VALIDATION
   ========================================= */

export function validateMedia(file) {

    if (!(file instanceof File)) {
        throw new Error(
            'No valid file selected.'
        );
    }

    const isImage =
        MEDIA_CONFIG.supportedImages.includes(
            file.type
        );

    const isVideo =
        MEDIA_CONFIG.supportedVideos.includes(
            file.type
        );

    if (!isImage && !isVideo) {
        throw new Error(
            'Unsupported file format.'
        );
    }

    if (file.size === 0) {
        throw new Error(
            'The selected file is empty.'
        );
    }

    if (
        file.size >
        MEDIA_CONFIG.maxUploadSize
    ) {
        throw new Error(
            'File exceeds the 50 MB upload limit.'
        );
    }

    return {
        valid: true,

        kind: isImage
            ? 'image'
            : 'video',

        name: file.name,
        type: file.type,
        size: file.size
    };
}


/* =========================================
   GET PLATFORM REQUIREMENTS
   ========================================= */

export function getPlatformRequirements(
    platform,
    postType = 'image'
) {

    const platformConfig =
        PLATFORM_REQUIREMENTS[platform];

    if (!platformConfig) {
        throw new Error(
            `Unsupported platform: ${platform}`
        );
    }

    const postConfig =
        platformConfig.postTypes[postType];

    if (!postConfig) {
        throw new Error(
            `Unsupported post type: ${postType}`
        );
    }

    return {
        ...platformConfig,
        ...postConfig,

        platform,
        postType
    };
}


/* =========================================
   VALIDATE POST MEDIA COLLECTION
   ========================================= */

export function validatePostMedia(
    files,
    platform,
    postType = 'image'
) {

    const requirements =
        getPlatformRequirements(
            platform,
            postType
        );

    const mediaFiles =
        Array.from(files || []);

    if (
        mediaFiles.length <
        requirements.minItems
    ) {
        throw new Error(
            `${postType} requires at least ` +
            `${requirements.minItems} media file(s).`
        );
    }

    if (
        mediaFiles.length >
        requirements.maxItems
    ) {
        throw new Error(
            `${postType} supports a maximum of ` +
            `${requirements.maxItems} media file(s).`
        );
    }

    const metadata = mediaFiles.map(
        file => {

            const item = validateMedia(file);

            if (
                !requirements.allowedKinds.includes(
                    item.kind
                )
            ) {
                throw new Error(
                    `Invalid media type for ${postType}.`
                );
            }

            return item;
        }
    );

    return {
        valid: true,
        platform,
        postType,
        count: mediaFiles.length,
        metadata
    };
}


/* =========================================
   LOAD IMAGE
   ========================================= */

function loadImage(file) {

    return new Promise((resolve, reject) => {

        const url =
            URL.createObjectURL(file);

        const image = new Image();

        image.onload = () => {

            URL.revokeObjectURL(url);

            if (
                !image.naturalWidth ||
                !image.naturalHeight
            ) {
                reject(
                    new Error(
                        'Invalid image dimensions.'
                    )
                );

                return;
            }

            resolve(image);
        };

        image.onerror = () => {

            URL.revokeObjectURL(url);

            reject(
                new Error(
                    'Unable to load image.'
                )
            );
        };

        image.src = url;
    });
}


/* =========================================
   LOAD VIDEO METADATA
   ========================================= */

export function loadVideoMetadata(file) {

    const metadata = validateMedia(file);

    if (metadata.kind !== 'video') {
        return Promise.reject(
            new Error(
                'Selected file is not a video.'
            )
        );
    }

    return new Promise((resolve, reject) => {

        const video =
            document.createElement('video');

        const url =
            URL.createObjectURL(file);

        let finished = false;

        let timeout;

        function cleanup() {

            clearTimeout(timeout);

            video.onloadedmetadata = null;
            video.onerror = null;

            video.pause();

            video.removeAttribute('src');

            video.load();

            URL.revokeObjectURL(url);
        }

        function finish(error, result) {

            if (finished) return;

            finished = true;

            cleanup();

            if (error) {
                reject(error);
            } else {
                resolve(result);
            }
        }

        video.preload = 'metadata';

        video.muted = true;

        video.playsInline = true;

        video.onloadedmetadata = () => {

            const width =
                video.videoWidth;

            const height =
                video.videoHeight;

            const duration =
                video.duration;

            if (
                !width ||
                !height ||
                !Number.isFinite(duration) ||
                duration <= 0
            ) {
                finish(
                    new Error(
                        'Invalid video metadata.'
                    )
                );

                return;
            }

            finish(null, {
                width,
                height,
                duration,

                aspectRatio:
                    width / height,

                size: file.size,
                format: file.type
            });
        };

        video.onerror = () => {

            finish(
                new Error(
                    'Unable to read video metadata. ' +
                    'Export the video as MP4.'
                )
            );
        };

        timeout = setTimeout(() => {

            finish(
                new Error(
                    'Video metadata loading timed out.'
                )
            );

        }, MEDIA_CONFIG.metadataTimeout);

        video.src = url;
    });
}


/* =========================================
   VIDEO VALIDATION
   ========================================= */

export async function validateVideo(
    file,
    requirements
) {

    const metadata = validateMedia(file);

    if (metadata.kind !== 'video') {
        throw new Error(
            'Selected file is not a video.'
        );
    }

    const config = requirements.video;

    if (!config) {
        throw new Error(
            'Video is not supported for this post type.'
        );
    }

    if (
        !config.formats.includes(file.type) ||
        !/\.mp4$/i.test(file.name)
    ) {
        throw new Error(
            'Please export your video as MP4.'
        );
    }

    if (file.size > config.maxFileSize) {
        throw new Error(
            'Video exceeds the upload size limit.'
        );
    }

    const video =
        await loadVideoMetadata(file);

    if (
        video.duration <
        config.minDuration
    ) {
        throw new Error(
            `Video must be at least ` +
            `${config.minDuration} seconds long.`
        );
    }

    if (
        video.duration >
        config.maxDuration
    ) {
        throw new Error(
            `Video must not exceed ` +
            `${config.maxDuration} seconds.`
        );
    }

    if (
        video.width < config.minWidth ||
        video.height < config.minHeight
    ) {
        throw new Error(
            'Video resolution is too low.'
        );
    }

    if (
        video.width > config.maxWidth ||
        video.height > config.maxHeight
    ) {
        throw new Error(
            'Video resolution exceeds the ' +
            'current supported dimensions.'
        );
    }

    const warnings = [];

    const preferredRatio =
        config.preferredAspectRatio;

    if (
        preferredRatio &&
        Math.abs(
            video.aspectRatio -
            preferredRatio
        ) > 0.02
    ) {
        warnings.push(
            'A vertical 9:16 video is recommended.'
        );
    }

    return {
        valid: true,
        ...video,
        warnings
    };
}


/* =========================================
   CANVAS TO BLOB
   ========================================= */

function canvasToBlob(
    canvas,
    type,
    quality
) {

    return new Promise((resolve, reject) => {

        canvas.toBlob(

            blob => {

                if (!blob) {
                    reject(
                        new Error(
                            'Image conversion failed.'
                        )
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
   CALCULATE IMAGE DIMENSIONS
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
        maxAspectRatio = 1.91,

        fixedWidth = null,
        fixedHeight = null

    } = options;

    const originalRatio =
        originalWidth / originalHeight;

    let width;
    let height;

    /* =====================================
       FIXED DIMENSIONS
       CAROUSELS AND STORIES
       ===================================== */

    if (fixedWidth && fixedHeight) {

        width = fixedWidth;
        height = fixedHeight;

    } else {

        /* =================================
           FLEXIBLE FEED DIMENSIONS
           ================================= */

        let targetRatio =
            originalRatio;

        if (
            originalRatio <
            minAspectRatio
        ) {
            targetRatio =
                minAspectRatio;
        }

        if (
            originalRatio >
            maxAspectRatio
        ) {
            targetRatio =
                maxAspectRatio;
        }

        const requiredWidth =
            Math.max(
                originalWidth,
                originalHeight *
                    targetRatio
            );

        width = Math.round(
            Math.min(
                maxWidth,
                Math.max(
                    minWidth,
                    requiredWidth
                )
            )
        );

        height = Math.max(
            1,
            Math.round(
                width / targetRatio
            )
        );

        if (
            width / height <
            minAspectRatio
        ) {
            height = Math.floor(
                width / minAspectRatio
            );
        }

        if (
            width / height >
            maxAspectRatio
        ) {
            height = Math.ceil(
                width / maxAspectRatio
            );
        }
    }

    /* =====================================
       CONTAIN IMAGE WITHOUT CROPPING
       ===================================== */

    const scale = Math.min(
        width / originalWidth,
        height / originalHeight
    );

    const drawWidth =
        originalWidth * scale;

    const drawHeight =
        originalHeight * scale;

    const offsetX =
        (width - drawWidth) / 2;

    const offsetY =
        (height - drawHeight) / 2;

    return {

        width,
        height,

        drawWidth,
        drawHeight,

        offsetX,
        offsetY,

        originalRatio,

        targetRatio:
            width / height,

        padded:
            Math.abs(
                width - drawWidth
            ) > 1 ||

            Math.abs(
                height - drawHeight
            ) > 1,

        resized:
            width !== originalWidth ||
            height !== originalHeight
    };
}


/* =========================================
   DRAW IMAGE TO CANVAS
   ========================================= */

function drawImageToCanvas(
    image,
    dimensions,
    background,
    format
) {

    const canvas =
        document.createElement('canvas');

    canvas.width =
        dimensions.width;

    canvas.height =
        dimensions.height;

    const ctx =
        canvas.getContext('2d');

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

        format =
            options.imageFormat ||
            'image/jpeg',

        extension = 'jpg',

        quality =
            MEDIA_CONFIG.jpegQuality,

        minWidth = 320,
        maxWidth = 1440,

        minAspectRatio = 0.8,
        maxAspectRatio = 1.91,

        fixedWidth = null,
        fixedHeight = null,

        maxFileSize = 8 * MB,

        background = '#FFFFFF'

    } = options;

    const metadata =
        validateMedia(file);

    if (metadata.kind !== 'image') {
        throw new Error(
            'Selected file is not an image.'
        );
    }

    const image =
        await loadImage(file);

    let currentMaxWidth =
        maxWidth;

    let currentQuality =
        quality;

    let dimensions;
    let blob;

    while (true) {

        dimensions =
            calculateDimensions(

                image.naturalWidth,
                image.naturalHeight,

                {
                    minWidth,

                    maxWidth:
                        currentMaxWidth,

                    minAspectRatio,
                    maxAspectRatio,

                    fixedWidth,
                    fixedHeight
                }
            );

        const canvas =
            drawImageToCanvas(
                image,
                dimensions,
                background,
                format
            );

        currentQuality = quality;

        try {

            blob = await canvasToBlob(
                canvas,
                format,
                currentQuality
            );

            while (

                blob.size > maxFileSize &&

                currentQuality > 0.6

            ) {

                currentQuality =
                    Math.max(
                        0.6,
                        currentQuality - 0.05
                    );

                blob = await canvasToBlob(
                    canvas,
                    format,
                    currentQuality
                );
            }

        } finally {

            canvas.width = 0;
            canvas.height = 0;
        }

        if (
            blob.size <= maxFileSize
        ) {
            break;
        }

        // Fixed-size images must retain
        // their exact platform dimensions.

        if (fixedWidth && fixedHeight) {
            throw new Error(
                'Unable to compress image ' +
                'without changing the required dimensions.'
            );
        }

        if (
            currentMaxWidth <= minWidth
        ) {
            throw new Error(
                'Unable to reduce image to ' +
                'the platform file size limit.'
            );
        }

        currentMaxWidth =
            Math.max(
                minWidth,

                Math.floor(
                    currentMaxWidth * 0.85
                )
            );
    }

    if (blob.type !== format) {
        throw new Error(
            'Requested image format is not supported.'
        );
    }

    const baseName =
        file.name.replace(
            /\.[^.]+$/,
            ''
        );

    const convertedFile =
        new File(

            [blob],

            `${baseName}.${extension}`,

            {
                type: format,
                lastModified: Date.now()
            }
        );

    return {

        file: convertedFile,

        width:
            dimensions.width,

        height:
            dimensions.height,

        originalWidth:
            image.naturalWidth,

        originalHeight:
            image.naturalHeight,

        size:
            convertedFile.size,

        quality:
            currentQuality,

        format,

        padded:
            dimensions.padded,

        resized:
            dimensions.resized
    };
}


/* =========================================
   PREPARE IMAGE FOR PLATFORM
   ========================================= */

async function prepareImage(
    file,
    requirements
) {

    const image =
        await loadImage(file);

    const aspectRatio =
        image.naturalWidth /
        image.naturalHeight;

    const correctFormat =
        file.type ===
        requirements.imageFormat;

    const correctFileSize =
        file.size <=
        requirements.maxFileSize;

    const correctWidth =

        image.naturalWidth >=
            requirements.minWidth &&

        image.naturalWidth <=
            requirements.maxWidth;

    let correctDimensions;

    if (
        requirements.fixedWidth &&
        requirements.fixedHeight
    ) {

        correctDimensions =

            image.naturalWidth ===
                requirements.fixedWidth &&

            image.naturalHeight ===
                requirements.fixedHeight;

    } else {

        correctDimensions =

            correctWidth &&

            aspectRatio >=
                requirements.minAspectRatio &&

            aspectRatio <=
                requirements.maxAspectRatio;
    }

    /* =====================================
       REUSE COMPATIBLE ORIGINAL
       ===================================== */

    if (

        correctFormat &&

        correctFileSize &&

        correctDimensions

    ) {

        return {

            original: file,
            processed: file,

            kind: 'image',

            converted: false,
            resized: false,
            padded: false,

            platform:
                requirements.platform,

            postType:
                requirements.postType,

            width:
                image.naturalWidth,

            height:
                image.naturalHeight,

            originalWidth:
                image.naturalWidth,

            originalHeight:
                image.naturalHeight,

            aspectRatio,

            size:
                file.size,

            warnings: []
        };
    }

    /* =====================================
       CONVERT IMAGE
       ===================================== */

    const result =
        await convertImage(
            file,
            requirements
        );

    return {

        original: file,

        processed:
            result.file,

        kind: 'image',

        converted: true,

        resized:
            result.resized,

        padded:
            result.padded,

        platform:
            requirements.platform,

        postType:
            requirements.postType,

        width:
            result.width,

        height:
            result.height,

        originalWidth:
            result.originalWidth,

        originalHeight:
            result.originalHeight,

        aspectRatio:
            result.width /
            result.height,

        quality:
            result.quality,

        size:
            result.size,

        warnings: []
    };
}


/* =========================================
   PREPARE VIDEO FOR PLATFORM
   ========================================= */

async function prepareVideo(
    file,
    requirements
) {

    const video =
        await validateVideo(
            file,
            requirements
        );

    // Video transcoding is not enabled.
    // Compatible MP4 files are preserved.

    return {

        original: file,
        processed: file,

        kind: 'video',

        converted: false,
        resized: false,
        padded: false,

        platform:
            requirements.platform,

        postType:
            requirements.postType,

        width:
            video.width,

        height:
            video.height,

        originalWidth:
            video.width,

        originalHeight:
            video.height,

        duration:
            video.duration,

        aspectRatio:
            video.aspectRatio,

        size:
            file.size,

        format:
            file.type,

        warnings:
            video.warnings
    };
}


/* =========================================
   PLATFORM MEDIA PROCESSING
   ========================================= */

export async function prepareMediaForPlatform(
    file,
    platform,
    postType = 'image'
) {

    const metadata =
        validateMedia(file);

    const requirements =
        getPlatformRequirements(
            platform,
            postType
        );

    if (
        !requirements.allowedKinds.includes(
            metadata.kind
        )
    ) {
        throw new Error(
            `Invalid media type for ${postType}.`
        );
    }

    if (metadata.kind === 'video') {

        return await prepareVideo(
            file,
            requirements
        );
    }

    return await prepareImage(
        file,
        requirements
    );
}


/* =========================================
   MULTI-PLATFORM MEDIA PREPARATION
   ========================================= */

export async function prepareMedia(
    file,
    platforms,
    postType = 'image'
) {

    const metadata =
        validateMedia(file);

    const versions = {};

    for (
        const platform of
        new Set(platforms || [])
    ) {

        versions[platform] =
            await prepareMediaForPlatform(
                file,
                platform,
                postType
            );
    }

    return {
        original: file,
        metadata,
        postType,
        versions
    };
}


/* =========================================
   MULTIPLE MEDIA FILES
   ========================================= */

export async function prepareMultipleMedia(
    files,
    platforms,
    postType = 'image'
) {

    const mediaFiles =
        Array.from(files || []);

    const selectedPlatforms =
        [...new Set(platforms || [])];

    for (
        const platform of
        selectedPlatforms
    ) {

        validatePostMedia(
            mediaFiles,
            platform,
            postType
        );
    }

    const results = [];

    // Process sequentially to reduce
    // browser memory usage.

    for (const file of mediaFiles) {

        const prepared =
            await prepareMedia(
                file,
                selectedPlatforms,
                postType
            );

        results.push(prepared);
    }

    return results;
}


/* =========================================
   FACEBOOK PLATFORM REQUIREMENTS
   ========================================= */

PLATFORM_REQUIREMENTS.facebook = {

    imageFormat: 'image/jpeg',
    extension: 'jpg',

    minWidth: 320,
    maxWidth: 2048,

    minAspectRatio: 0.5,
    maxAspectRatio: 2,

    maxFileSize: 8 * MB,

    background: '#FFFFFF',
    resizeMode: 'contain',

    postTypes: {

        /* =================================
           TEXT POST
           ================================= */

        text: {

            allowedKinds: [],

            minItems: 0,
            maxItems: 0
        },

        /* =================================
           SINGLE IMAGE
           ================================= */

        image: {

            allowedKinds: ['image'],

            minItems: 1,
            maxItems: 1
        },

        /* =================================
           MULTIPLE IMAGES
           ================================= */

        carousel: {

            allowedKinds: ['image'],

            minItems: 2,
            maxItems: 10
        },

        /* =================================
           REGULAR VIDEO
           ================================= */

        video: {

            allowedKinds: ['video'],

            minItems: 1,
            maxItems: 1,

            video: {

                formats: ['video/mp4'],

                minDuration: 3,
                maxDuration: 3600,

                minWidth: 320,
                minHeight: 320,

                maxWidth: 1920,
                maxHeight: 1920,

                preferredAspectRatio: null,

                maxFileSize: 50 * MB
            }
        },

        /* =================================
           FACEBOOK REEL
           ================================= */

        reel: {

            allowedKinds: ['video'],

            minItems: 1,
            maxItems: 1,

            video: {

                formats: ['video/mp4'],

                minDuration: 4,
                maxDuration: 90,

                minWidth: 540,
                minHeight: 960,

                maxWidth: 1080,
                maxHeight: 1920,

                preferredAspectRatio: 9 / 16,

                maxFileSize: 50 * MB
            }
        },

        /* =================================
           FACEBOOK STORY
           ================================= */

        story: {

            allowedKinds: [
                'image',
                'video'
            ],

            minItems: 1,
            maxItems: 1,

            fixedWidth: 1080,
            fixedHeight: 1920,

            video: {

                formats: ['video/mp4'],

                minDuration: 3,
                maxDuration: 60,

                minWidth: 540,
                minHeight: 960,

                maxWidth: 1080,
                maxHeight: 1920,

                preferredAspectRatio: 9 / 16,

                maxFileSize: 50 * MB
            }
        },

        /* =================================
           LINK POST
           ================================= */

        link: {

            allowedKinds: [],

            minItems: 0,
            maxItems: 0
        }
    }
};
